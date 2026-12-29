import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { describe, it } from 'node:test';
import {
  checkEnvironment,
  generateAmbientBedWav,
  muxAudio,
  probeMedia,
  verifyMp4,
  getMediaBinaries,
  extractFrame,
} from './media-service.mjs';

const execFileAsync = promisify(execFile);

describe('media-service', () => {
  it('resolves system ffmpeg, ffprobe, and Chrome', async () => {
    const env = await checkEnvironment();
    assert.ok(env.ffmpegPath, 'ffmpegPath must be resolved');
    assert.ok(env.ffprobePath, 'ffprobePath must be resolved');
    assert.match(env.ffmpegVersion, /ffmpeg version/i);
    assert.match(env.ffprobeVersion, /ffprobe version/i);
    assert.ok(env.chromePath, 'Google Chrome should be detected on macOS');
  });

  it('generates ambient wav, muxes with synthetic video, probes and verifies MP4', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'babbal-media-test-'));
    try {
      const { ffmpeg } = await getMediaBinaries();
      const rawVideo = path.join(dir, 'raw.mp4');
      const audioWav = path.join(dir, 'bed.wav');
      const muxedMp4 = path.join(dir, 'muxed.mp4');
      const framePng = path.join(dir, 'frame.png');

      await execFileAsync(ffmpeg, [
        '-y',
        '-f', 'lavfi',
        '-i', 'color=c=#0B1120:s=1080x1920:r=30:d=2',
        '-c:v', 'libx264',
        '-pix_fmt', 'yuv420p',
        rawVideo,
      ]);

      await generateAmbientBedWav(audioWav, 2);
      await muxAudio(rawVideo, audioWav, muxedMp4);

      const probe = await probeMedia(muxedMp4);
      assert.equal(probe.width, 1080);
      assert.equal(probe.height, 1920);
      assert.equal(probe.hasAudio, true);
      assert.equal(probe.videoCodec, 'h264');

      const result = await verifyMp4(muxedMp4, {
        width: 1080,
        height: 1920,
        fps: 30,
        durationSec: 2,
        requireAudio: true,
      });
      assert.equal(result.ok, true, `Verification failed: ${result.errors.join('; ')}`);

      await extractFrame(muxedMp4, 1, framePng);
      const stat = await fs.stat(framePng);
      assert.ok(stat.size > 1000, 'Extracted frame should be non-empty');
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });
});
