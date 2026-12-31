import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { getMediaBinaries, loadStudioConfig, probeMedia, resolveBinary } from './media-service.mjs';

const execFileAsync = promisify(execFile);
const STUDIO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const BRAND_AUDIO_CLIPS = {
  male: path.join(STUDIO_ROOT, 'assets', 'audio', 'babbal-pronunciation-male.wav'),
  female: path.join(STUDIO_ROOT, 'assets', 'audio', 'babbal-pronunciation-female.wav'),
};

const DEFAULT_PRONUNCIATION_OVERRIDES = [
  [/\b(?:www\.)?babbalexchange\.com\b/gi, 'bu-baal exchange dot com'],
  [/\bbabbal\s+exchange\b/gi, 'Bu-baal Exchange'],
  [/\bbabbal\b/gi, 'Bu-baal'],
];

/**
 * Applies phonetic respellings strictly for TTS synthesis so edge-tts
 * pronounces "Babbal" like the recorded reference ("buh-BAAL") without
 * altering on-screen captions or source scripts.
 */
export function applyPronunciationHints(text) {
  let out = String(text ?? '');
  for (const [pattern, replacement] of DEFAULT_PRONUNCIATION_OVERRIDES) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

/**
 * Generates normalized narration audio (48kHz stereo WAV, -16 LUFS) plus a
 * subtitle file using edge-tts.
 */
export async function synthesizeVoiceover({
  text,
  outputWav,
  outputSrt = null,
  voice = null,
  rate = null,
  pitch = null,
  applyPronunciation = true,
}) {
  if (!text || !text.trim()) {
    throw new Error('Voiceover text cannot be empty.');
  }

  const config = await loadStudioConfig();
  const edgeTtsBin = await resolveBinary('edge-tts');
  const { ffmpeg } = await getMediaBinaries();

  const resolvedVoice = voice || config.tts?.defaultVoice || 'en-US-AndrewMultilingualNeural';
  const resolvedRate = rate || config.tts?.rate || '+0%';
  const resolvedPitch = pitch || config.tts?.pitch || '+0Hz';
  const ttsText = applyPronunciation ? applyPronunciationHints(text.trim()) : text.trim();

  await fs.mkdir(path.dirname(outputWav), { recursive: true });
  const rawMp3 = outputWav.replace(/\.wav$/i, '') + '.raw.mp3';
  const srtPath = outputSrt || outputWav.replace(/\.wav$/i, '') + '.edge.srt';
  await fs.mkdir(path.dirname(srtPath), { recursive: true });

  await execFileAsync(
    edgeTtsBin,
    [
      '--text', ttsText,
      '--voice', resolvedVoice,
      '--rate', resolvedRate,
      '--pitch', resolvedPitch,
      '--write-media', rawMp3,
      '--write-subtitles', srtPath,
      '--no-progress',
    ],
    { timeout: 60_000 }
  );

  // Normalize narration loudness for social reels (-16 LUFS, 48kHz stereo PCM)
  await execFileAsync(
    ffmpeg,
    [
      '-y',
      '-i', rawMp3,
      '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11',
      '-ar', '48000',
      '-ac', '2',
      '-c:a', 'pcm_s16le',
      outputWav,
    ],
    { timeout: 30_000 }
  );

  await fs.unlink(rawMp3).catch(() => {});
  const probe = await probeMedia(outputWav);

  return {
    audioPath: outputWav,
    subtitlePath: srtPath,
    voice: resolvedVoice,
    durationSec: probe.durationSec,
  };
}

/**
 * Mixes voiceover narration with a subtle ducked ambient bed and adds clean
 * head/tail padding so captions and end cards breathe naturally.
 */
export async function mixNarrationAndBed({
  narrationWav,
  bedWav,
  outputWav,
  targetDurationSec,
  leadInSec = 0.25,
  bedVolume = 0.28,
}) {
  const { ffmpeg } = await getMediaBinaries();
  await fs.mkdir(path.dirname(outputWav), { recursive: true });

  const leadMs = Math.round(leadInSec * 1000);
  const fadeOutStart = Math.max(0.5, targetDurationSec - 1.1).toFixed(2);

  const filter = [
    `[0:a]adelay=${leadMs}|${leadMs},apad=whole_dur=${targetDurationSec}[vo]`,
    `[1:a]volume=${bedVolume},afade=t=in:st=0:d=0.5,afade=t=out:st=${fadeOutStart}:d=1.1[bed]`,
    `[vo][bed]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.92[out]`,
  ].join(';');

  await execFileAsync(
    ffmpeg,
    [
      '-y',
      '-i', narrationWav,
      '-i', bedWav,
      '-filter_complex', filter,
      '-map', '[out]',
      '-t', String(targetDurationSec),
      '-ar', '48000',
      '-ac', '2',
      '-c:a', 'pcm_s16le',
      outputWav,
    ],
    { timeout: 30_000 }
  );

  const probe = await probeMedia(outputWav);
  return {
    audioPath: outputWav,
    durationSec: probe.durationSec,
  };
}

/**
 * Appends the recorded brand pronunciation clip ("male" or "female") to the
 * end of a narration WAV with a short breathing gap (default 200ms).
 */
export async function spliceBrandTag({
  narrationWav,
  outputWav,
  voice = 'male',
  gapSec = 0.2,
}) {
  const tagWav = BRAND_AUDIO_CLIPS[voice];
  if (!tagWav) {
    throw new Error(`Unknown brand audio clip voice "${voice}". Expected "male" or "female".`);
  }
  await fs.access(tagWav);

  const { ffmpeg } = await getMediaBinaries();
  await fs.mkdir(path.dirname(outputWav), { recursive: true });

  const filter = [
    `[0:a]aresample=48000,aformat=sample_fmts=s16:channel_layouts=stereo[a0]`,
    `anullsrc=r=48000:cl=stereo:d=${gapSec}[gap]`,
    `[1:a]aresample=48000,aformat=sample_fmts=s16:channel_layouts=stereo[a1]`,
    `[a0][gap][a1]concat=n=3:v=0:a=1[out]`,
  ].join(';');

  await execFileAsync(
    ffmpeg,
    [
      '-y',
      '-i', narrationWav,
      '-i', tagWav,
      '-filter_complex', filter,
      '-map', '[out]',
      '-ar', '48000',
      '-ac', '2',
      '-c:a', 'pcm_s16le',
      outputWav,
    ],
    { timeout: 30_000 }
  );

  const probe = await probeMedia(outputWav);
  return {
    audioPath: outputWav,
    tagClip: tagWav,
    voice,
    durationSec: probe.durationSec,
  };
}
