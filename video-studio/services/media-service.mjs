import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ROOT = path.resolve(__dirname, '..');

async function fileExists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

function parseFrameRate(rateStr) {
  if (!rateStr || typeof rateStr !== 'string') return 0;
  const [num, den] = rateStr.split('/').map(Number);
  if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return 0;
  return Number((num / den).toFixed(3));
}

export async function loadStudioConfig() {
  const raw = await fs.readFile(path.join(STUDIO_ROOT, 'config/studio.config.json'), 'utf8');
  const config = JSON.parse(raw);
  if (config.cacheDir?.startsWith('~/')) {
    config.cacheDir = path.join(os.homedir(), config.cacheDir.slice(2));
  }
  return config;
}

export async function resolveBinary(name, fallbackRelPath) {
  const envKey = `${name.toUpperCase()}_PATH`;
  if (process.env[envKey] && (await fileExists(process.env[envKey]))) {
    return process.env[envKey];
  }

  try {
    const { stdout } = await execFileAsync('which', [name], { timeout: 5_000 });
    const found = stdout.trim().split('\n')[0];
    if (found && (await fileExists(found))) return found;
  } catch {
    // try fallback
  }

  if (fallbackRelPath) {
    const abs = path.isAbsolute(fallbackRelPath)
      ? fallbackRelPath
      : path.resolve(STUDIO_ROOT, fallbackRelPath);
    if (await fileExists(abs)) return abs;
  }

  throw new Error(`Could not locate required binary: ${name}`);
}

export async function getMediaBinaries() {
  const config = await loadStudioConfig();
  const [ffmpeg, ffprobe] = await Promise.all([
    resolveBinary('ffmpeg', config.ffmpegFallback),
    resolveBinary('ffprobe'),
  ]);
  return { ffmpeg, ffprobe };
}

export async function checkEnvironment() {
  const config = await loadStudioConfig();
  const { ffmpeg, ffprobe } = await getMediaBinaries();

  const [{ stdout: ffmpegOut }, { stdout: ffprobeOut }] = await Promise.all([
    execFileAsync(ffmpeg, ['-version'], { timeout: 5_000 }),
    execFileAsync(ffprobe, ['-version'], { timeout: 5_000 }),
  ]);

  const chromeExists = await fileExists(config.chromeExecutablePath);

  return {
    nodeVersion: process.version,
    ffmpegPath: ffmpeg,
    ffmpegVersion: ffmpegOut.split('\n')[0],
    ffprobePath: ffprobe,
    ffprobeVersion: ffprobeOut.split('\n')[0],
    chromePath: chromeExists ? config.chromeExecutablePath : null,
    cacheDir: config.cacheDir,
    studioRoot: STUDIO_ROOT,
  };
}

export async function probeMedia(filePath) {
  const { ffprobe } = await getMediaBinaries();
  const { stdout } = await execFileAsync(
    ffprobe,
    [
      '-v', 'error',
      '-print_format', 'json',
      '-show_format',
      '-show_streams',
      filePath,
    ],
    { timeout: 15_000 }
  );

  const raw = JSON.parse(stdout);
  const streams = Array.isArray(raw.streams) ? raw.streams : [];
  const videoStream = streams.find((s) => s.codec_type === 'video') ?? null;
  const audioStream = streams.find((s) => s.codec_type === 'audio') ?? null;
  const durationSec = Number(raw.format?.duration ?? videoStream?.duration ?? 0);
  const sizeBytes = Number(raw.format?.size ?? 0);

  return {
    filePath,
    formatName: raw.format?.format_name ?? '',
    durationSec: Number(durationSec.toFixed(3)),
    sizeBytes,
    hasVideo: Boolean(videoStream),
    hasAudio: Boolean(audioStream),
    videoCodec: videoStream?.codec_name ?? null,
    pixFmt: videoStream?.pix_fmt ?? null,
    width: videoStream?.width ?? null,
    height: videoStream?.height ?? null,
    fps: parseFrameRate(videoStream?.avg_frame_rate || videoStream?.r_frame_rate),
    nbFrames: videoStream?.nb_frames ? Number(videoStream.nb_frames) : null,
    audioCodec: audioStream?.codec_name ?? null,
    sampleRate: audioStream?.sample_rate ? Number(audioStream.sample_rate) : null,
    channels: audioStream?.channels ?? null,
    raw,
  };
}

export async function verifyMp4(filePath, expected = {}) {
  const probe = await probeMedia(filePath);
  const {
    width,
    height,
    fps,
    durationSec,
    durationToleranceSec = 0.25,
    fpsTolerance = 0.5,
    videoCodec = 'h264',
    pixFmt = 'yuv420p',
    requireAudio = true,
    minBytes = 10_000,
  } = expected;

  const checks = [];
  const assertCheck = (name, passed, detail) => {
    checks.push({ name, passed, detail });
  };

  assertCheck('hasVideo', probe.hasVideo, `hasVideo=${probe.hasVideo}`);
  assertCheck('minBytes', probe.sizeBytes >= minBytes, `${probe.sizeBytes} >= ${minBytes}`);
  if (videoCodec) {
    assertCheck('videoCodec', probe.videoCodec === videoCodec, `${probe.videoCodec} === ${videoCodec}`);
  }
  if (pixFmt) {
    assertCheck('pixFmt', probe.pixFmt === pixFmt, `${probe.pixFmt} === ${pixFmt}`);
  }
  if (width) {
    assertCheck('width', probe.width === width, `${probe.width} === ${width}`);
  }
  if (height) {
    assertCheck('height', probe.height === height, `${probe.height} === ${height}`);
  }
  if (fps) {
    const ok = Math.abs(probe.fps - fps) <= fpsTolerance;
    assertCheck('fps', ok, `${probe.fps} (expected ${fps} ± ${fpsTolerance})`);
  }
  if (durationSec) {
    const ok = Math.abs(probe.durationSec - durationSec) <= durationToleranceSec;
    assertCheck('durationSec', ok, `${probe.durationSec}s (expected ${durationSec}s ± ${durationToleranceSec}s)`);
  }
  if (requireAudio) {
    assertCheck('hasAudio', probe.hasAudio, `hasAudio=${probe.hasAudio}`);
    assertCheck('audioCodec', probe.audioCodec === 'aac', `${probe.audioCodec} === aac`);
  }

  const errors = checks.filter((c) => !c.passed).map((c) => `${c.name}: ${c.detail}`);
  return { ok: errors.length === 0, checks, errors, probe };
}

export async function generateAmbientBedWav(outputPath, durationSec = 10) {
  const { ffmpeg } = await getMediaBinaries();
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  const fadeOutStart = Math.max(0, durationSec - 1.2).toFixed(2);
  // Subtle warm Babbal chord pad (C3 + G3 + E4 + gentle shimmer)
  const expr = [
    '0.08*sin(2*PI*130.81*t)',
    '0.05*sin(2*PI*196.00*t)',
    '0.03*sin(2*PI*329.63*t)',
    '0.025*sin(2*PI*392.00*t)*(0.5+0.5*sin(2*PI*0.5*t))',
  ].join('+');

  await execFileAsync(
    ffmpeg,
    [
      '-y',
      '-f', 'lavfi',
      '-i', `aevalsrc='${expr}|${expr}':s=48000:d=${durationSec}`,
      '-af', `afade=t=in:st=0:d=0.6,afade=t=out:st=${fadeOutStart}:d=1.2,alimiter=limit=0.85`,
      '-c:a', 'pcm_s16le',
      outputPath,
    ],
    { timeout: 30_000 }
  );

  return outputPath;
}

export async function muxAudio(videoPath, audioPath, outputPath, opts = {}) {
  const { ffmpeg } = await getMediaBinaries();
  const { audioBitrate = '192k', sampleRate = 48000, shortest = true } = opts;
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  const args = [
    '-y',
    '-i', videoPath,
    '-i', audioPath,
    '-map', '0:v:0',
    '-map', '1:a:0',
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', audioBitrate,
    '-ar', String(sampleRate),
    '-ac', '2',
  ];
  if (shortest) args.push('-shortest');
  args.push('-movflags', '+faststart', outputPath);

  await execFileAsync(ffmpeg, args, { timeout: 60_000 });
  return outputPath;
}

export async function normalizeVideo(inputPath, outputPath, profileName = 'vertical_9_16') {
  const config = await loadStudioConfig();
  const profile = config.profiles[profileName];
  if (!profile) {
    throw new Error(`Unknown studio profile: ${profileName}`);
  }
  const { ffmpeg } = await getMediaBinaries();
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  const vf = [
    `scale=${profile.width}:${profile.height}:force_original_aspect_ratio=decrease`,
    `pad=${profile.width}:${profile.height}:(ow-iw)/2:(oh-ih)/2:#0B1120`,
    `fps=${profile.fps}`,
    'setsar=1',
  ].join(',');

  await execFileAsync(
    ffmpeg,
    [
      '-y',
      '-i', inputPath,
      '-vf', vf,
      '-c:v', profile.videoCodec,
      '-preset', 'medium',
      '-crf', String(profile.crf),
      '-pix_fmt', profile.pixFmt,
      '-c:a', profile.audioCodec,
      '-b:a', profile.audioBitrate,
      '-ar', String(profile.sampleRate),
      '-ac', String(profile.channels),
      '-movflags', '+faststart',
      outputPath,
    ],
    { timeout: 120_000 }
  );
  return outputPath;
}

export async function extractFrame(videoPath, timestampSec, outputPath) {
  const { ffmpeg } = await getMediaBinaries();
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  await execFileAsync(
    ffmpeg,
    [
      '-y',
      '-ss', String(timestampSec),
      '-i', videoPath,
      '-frames:v', '1',
      '-q:v', '2',
      outputPath,
    ],
    { timeout: 30_000 }
  );
  return outputPath;
}

export async function extractContactSheet(videoPath, outputPath, opts = {}) {
  const { ffmpeg } = await getMediaBinaries();
  const { count = 5, tileWidth = 360 } = opts;
  const probe = await probeMedia(videoPath);
  const fps = Math.max(0.1, count / Math.max(1, probe.durationSec));
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  await execFileAsync(
    ffmpeg,
    [
      '-y',
      '-i', videoPath,
      '-vf', `fps=${fps.toFixed(4)},scale=${tileWidth}:-1,tile=${count}x1`,
      '-frames:v', '1',
      outputPath,
    ],
    { timeout: 30_000 }
  );
  return outputPath;
}
