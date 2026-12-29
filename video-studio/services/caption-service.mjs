import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { loadStudioConfig } from './media-service.mjs';

const execFileAsync = promisify(execFile);

function expandHome(p) {
  if (!p) return p;
  return p.startsWith('~/') ? path.join(os.homedir(), p.slice(2)) : p;
}

function parseTimestamp(ts) {
  const clean = ts.trim().replace(',', '.');
  const parts = clean.split(':').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return 0;
  return Number((parts[0] * 3600 + parts[1] * 60 + parts[2]).toFixed(3));
}

function formatSrtTime(sec) {
  const totalMs = Math.max(0, Math.round(sec * 1000));
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  const s = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const m = totalMin % 60;
  const h = Math.floor(totalMin / 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

function formatVttTime(sec) {
  return formatSrtTime(sec).replace(',', '.');
}

/**
 * Parses SRT or VTT cues and derives word-level timestamps by distributing
 * each cue's span proportionally across word length (used as fast fallback).
 */
export function parseSubtitleFileToWords(content, timeOffsetSec = 0) {
  const normalized = content.replace(/^WEBVTT\s*/i, '').replace(/\r\n/g, '\n').trim();
  if (!normalized) return { words: [], cues: [] };

  const blocks = normalized.split(/\n{2,}/);
  const cues = [];
  const words = [];

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const arrowIdx = lines.findIndex((l) => l.includes('-->'));
    if (arrowIdx === -1) continue;

    const [startRaw, endRaw] = lines[arrowIdx].split('-->').map((s) => s.trim().split(' ')[0]);
    const start = Number((parseTimestamp(startRaw) + timeOffsetSec).toFixed(3));
    const end = Number((parseTimestamp(endRaw) + timeOffsetSec).toFixed(3));
    const text = lines.slice(arrowIdx + 1).join(' ').replace(/<[^>]+>/g, '').trim();
    if (!text || end <= start) continue;

    cues.push({ text, start, end });

    const tokens = text.split(/\s+/).filter(Boolean);
    const totalWeight = tokens.reduce((acc, w) => acc + Math.max(2, w.length), 0);
    let cursor = start;
    const span = end - start;

    for (const token of tokens) {
      const weight = Math.max(2, token.length) / totalWeight;
      const wEnd = Number((cursor + span * weight).toFixed(3));
      words.push({ word: token, start: Number(cursor.toFixed(3)), end: Math.max(Number(cursor.toFixed(3)) + 0.04, wEnd) });
      cursor = wEnd;
    }
  }

  return { words, cues };
}

/**
 * Groups word-level timestamps into short, punchy 9:16 social caption cues.
 */
export function groupWordsIntoCues(words, opts = {}) {
  const { maxWords = 4, maxGapSec = 0.45, maxChars = 28 } = opts;
  const cues = [];
  let bucket = [];

  const flush = () => {
    if (!bucket.length) return;
    cues.push({
      start: bucket[0].start,
      end: bucket[bucket.length - 1].end,
      text: bucket.map((w) => w.word).join(' '),
      words: bucket,
    });
    bucket = [];
  };

  for (const w of words) {
    const prev = bucket[bucket.length - 1];
    const nextChars = bucket.map((x) => x.word).join(' ').length + (bucket.length ? 1 : 0) + w.word.length;
    const gap = prev ? w.start - prev.end : 0;

    if (bucket.length && (bucket.length >= maxWords || gap > maxGapSec || nextChars > maxChars)) {
      flush();
    }
    bucket.push(w);
    if (/[.!?]$/.test(w.word) && bucket.length >= 2) {
      flush();
    }
  }
  flush();
  return cues;
}

export function buildSrt(cues) {
  return cues
    .map((cue, idx) => `${idx + 1}\n${formatSrtTime(cue.start)} --> ${formatSrtTime(cue.end)}\n${cue.text}\n`)
    .join('\n');
}

export function buildVtt(cues) {
  const body = cues
    .map((cue) => `${formatVttTime(cue.start)} --> ${formatVttTime(cue.end)}\n${cue.text}\n`)
    .join('\n');
  return `WEBVTT\n\n${body}`;
}

const BRAND_INITIAL_PROMPT =
  'Babbal Exchange, babbalexchange.com, ExP, Exchange Points, non-monetary, Give Away.';

/**
 * Normalizes common Whisper brand-spelling errors without shifting timestamps.
 */
export function normalizeBrandSpelling(words) {
  if (!Array.isArray(words) || !words.length) return [];
  const out = [];

  for (let i = 0; i < words.length; i += 1) {
    const curr = { ...words[i] };
    const next = words[i + 1];

    // Merge split domain tokens such as "babbalexchange" + ".com" or "BabbleExchange" + ".com,"
    if (next && /^(?:www\.)?bab+[ae]l?\s*exchange$/i.test(curr.word) && /^\.com[.,!?]*$/i.test(next.word)) {
      const punct = next.word.match(/[.,!?]+$/)?.[0] || '';
      const prefix = /^www\./i.test(curr.word) ? 'www.' : '';
      out.push({
        word: `${prefix}babbalexchange.com${punct}`,
        start: curr.start,
        end: next.end,
      });
      i += 1;
      continue;
    }

    // Merge split hyphenated prefix such as "non" + "-monetary"
    if (next && /^non$/i.test(curr.word) && /^-[a-z]/i.test(next.word)) {
      out.push({
        word: `${curr.word}${next.word}`,
        start: curr.start,
        end: next.end,
      });
      i += 1;
      continue;
    }

    // "Babble" -> "Babbal" when referring to Babbal Exchange
    if (/^babble([.,!?]*)$/i.test(curr.word) && next && /^exchange/i.test(next.word)) {
      curr.word = curr.word.replace(/^babble/i, 'Babbal');
    } else {
      curr.word = curr.word
        .replace(/\b(www\.)?babble\s*exchange\.com\b/gi, (_, www = '') => `${www}babbalexchange.com`)
        .replace(/\bbabble\s*exchange\b/gi, 'Babbal Exchange')
        .replace(/\bbabbleexchange\b/gi, 'babbalexchange')
        .replace(/\b(?:xp|e\.?x\.?p\.?)\b/gi, (match) => {
          const upper = match.toUpperCase();
          return upper === 'XP' || upper === 'EXP' || upper === 'E.X.P.' ? 'ExP' : match;
        });
    }

    out.push(curr);
  }

  return out;
}

/**
 * Runs local faster-whisper (inside the python3.12 venv on /) to extract
 * accurate word-level timestamps. Falls back cleanly to edge-tts SRT if needed.
 */
export async function transcribeWithWhisper(audioPath, opts = {}) {
  const config = await loadStudioConfig();
  const pythonBin = expandHome(config.pythonVenv);
  const hfCacheDir = expandHome(config.hfCacheDir || '~/.cache/babbal-video-studio/huggingface');
  const model = opts.model || config.whisper?.model || 'base.en';
  const computeType = opts.computeType || config.whisper?.computeType || 'int8';
  const timeOffsetSec = Number(opts.timeOffsetSec || 0);
  const initialPrompt = opts.initialPrompt || BRAND_INITIAL_PROMPT;

  const pyScript = [
    'import json, sys, subprocess, numpy as np',
    'from faster_whisper import WhisperModel',
    'audio_path, model_name, compute_type, offset_s, prompt = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4]), sys.argv[5]',
    'raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", audio_path, "-f", "s16le", "-ac", "1", "-ar", "16000", "-"])',
    'audio = np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0',
    'model = WhisperModel(model_name, device="cpu", compute_type=compute_type)',
    'segments, info = model.transcribe(audio, word_timestamps=True, vad_filter=True, initial_prompt=prompt)',
    'words = []',
    'for seg in segments:',
    '    for w in (seg.words or []):',
    '        txt = w.word.strip()',
    '        if not txt:',
    '            continue',
    '        words.append({"word": txt, "start": round(float(w.start) + offset_s, 3), "end": round(float(w.end) + offset_s, 3)})',
    'print(json.dumps({"durationSec": round(float(info.duration), 3), "language": info.language, "words": words}))',
  ].join('\n');

  const { stdout } = await execFileAsync(
    pythonBin,
    ['-c', pyScript, audioPath, model, computeType, String(timeOffsetSec), initialPrompt],
    {
      timeout: 180_000,
      maxBuffer: 10 * 1024 * 1024,
      env: {
        ...process.env,
        HF_HOME: hfCacheDir,
        TOKENIZERS_PARALLELISM: 'false',
      },
    }
  );

  const parsed = JSON.parse(stdout.trim());
  const normalizedWords = normalizeBrandSpelling(parsed.words);
  const cues = groupWordsIntoCues(normalizedWords, opts);
  return {
    source: `faster-whisper:${model}`,
    durationSec: parsed.durationSec,
    language: parsed.language,
    words: normalizedWords,
    cues,
  };
}

export async function generateWordCaptions({
  audioPath,
  fallbackSubtitlePath = null,
  timeOffsetSec = 0,
  preferWhisper = true,
  maxWords = 4,
}) {
  if (preferWhisper) {
    try {
      return await transcribeWithWhisper(audioPath, { timeOffsetSec, maxWords });
    } catch (err) {
      if (!fallbackSubtitlePath) throw err;
      console.warn(`[caption-service] Whisper unavailable (${err.message}); falling back to subtitle file.`);
    }
  }

  if (!fallbackSubtitlePath) {
    throw new Error('No fallback subtitle file provided for caption generation.');
  }
  const content = await fs.readFile(fallbackSubtitlePath, 'utf8');
  const { words } = parseSubtitleFileToWords(content, timeOffsetSec);
  const cues = groupWordsIntoCues(words, { maxWords });
  return {
    source: 'edge-tts-srt',
    words,
    cues,
  };
}
