import { execFile } from 'child_process';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

async function resolveFfmpegPath(): Promise<string> {
  const candidates: string[] = [];
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const staticPath = require('ffmpeg-static') as string | null;
    if (staticPath && staticPath.trim()) candidates.push(staticPath);
  } catch {
    // ignore
  }
  candidates.push(path.join(process.cwd(), 'node_modules/ffmpeg-static/ffmpeg'));
  for (const c of candidates) {
    try {
      await fs.access(c);
      return c;
    } catch {
      // keep trying
    }
  }
  return 'ffmpeg';
}

/**
 * Generates a vertical 9:16 (1080x1920) H.264 + silent AAC stereo MP4 video
 * from a PNG/JPEG creative URL so Instagram Reels, Facebook Reels, YouTube Shorts,
 * and TikTok receive a valid standards-compliant MP4 video stream.
 */
export async function generateReelMp4FromImageUrl(params: {
  itemId: string;
  imageUrl: string;
  durationSeconds?: number;
}): Promise<Buffer> {
  const duration = Math.max(3, Math.min(15, params.durationSeconds ?? 5));
  const safeId = params.itemId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const tmpDir = os.tmpdir();
  const inPath = path.join(tmpDir, `ame-src-${safeId}-${Date.now()}.png`);
  const outPath = path.join(tmpDir, `ame-reel-${safeId}-${Date.now()}.mp4`);

  const imgRes = await fetch(params.imageUrl, { cache: 'no-store' });
  if (!imgRes.ok) {
    throw new Error(`Could not download source creative image (${imgRes.status}).`);
  }
  const imgBuf = Buffer.from(await imgRes.arrayBuffer());
  if (imgBuf.length < 100) {
    throw new Error('Downloaded source creative image is empty.');
  }

  await fs.writeFile(inPath, imgBuf);
  const ffmpegBin = await resolveFfmpegPath();

  try {
    const fadeOutStart = Math.max(0.5, duration - 0.5).toFixed(2);
    const vf = [
      'scale=1080:1920:force_original_aspect_ratio=decrease',
      'pad=1080:1920:(ow-iw)/2:(oh-ih)/2:#0B1120',
      'fade=t=in:st=0:d=0.45',
      `fade=t=out:st=${fadeOutStart}:d=0.45`,
    ].join(',');

    await execFileAsync(
      ffmpegBin,
      [
        '-y',
        '-loop', '1',
        '-t', String(duration),
        '-i', inPath,
        '-f', 'lavfi',
        '-t', String(duration),
        '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',
        '-vf', vf,
        '-c:v', 'libx264',
        '-preset', 'ultrafast',
        '-tune', 'stillimage',
        '-r', '24',
        '-g', '48',
        '-crf', '24',
        '-pix_fmt', 'yuv420p',
        '-c:a', 'aac',
        '-b:a', '96k',
        '-shortest',
        '-movflags', '+faststart',
        outPath,
      ],
      { timeout: 45_000 }
    );

    const videoBuffer = await fs.readFile(outPath);
    if (videoBuffer.length < 1024) {
      throw new Error('Generated MP4 output is unexpectedly small.');
    }
    return videoBuffer;
  } finally {
    await fs.unlink(inPath).catch(() => {});
    await fs.unlink(outPath).catch(() => {});
  }
}
