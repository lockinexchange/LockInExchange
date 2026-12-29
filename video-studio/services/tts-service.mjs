import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { getMediaBinaries, loadStudioConfig, probeMedia, resolveBinary } from './media-service.mjs';

const execFileAsync = promisify(execFile);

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

  await fs.mkdir(path.dirname(outputWav), { recursive: true });
  const rawMp3 = outputWav.replace(/\.wav$/i, '') + '.raw.mp3';
  const srtPath = outputSrt || outputWav.replace(/\.wav$/i, '') + '.edge.srt';
  await fs.mkdir(path.dirname(srtPath), { recursive: true });

  await execFileAsync(
    edgeTtsBin,
    [
      '--text', text.trim(),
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
