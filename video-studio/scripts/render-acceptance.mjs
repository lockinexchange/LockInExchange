import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import {
  extractContactSheet,
  generateAmbientBedWav,
  muxAudio,
  verifyMp4,
} from '../services/media-service.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ROOT = path.resolve(__dirname, '..');

const COMPOSITION_DIR = path.join(STUDIO_ROOT, 'compositions/phase1-acceptance');
const OUTPUT_DIR = path.join(STUDIO_ROOT, 'output');
const TMP_DIR = path.join(STUDIO_ROOT, 'tmp');
const HYPERFRAMES_BIN = path.join(STUDIO_ROOT, 'node_modules/.bin/hyperframes');

const RAW_VIDEO = path.join(TMP_DIR, 'phase1-acceptance-video.mp4');
const AUDIO_BED = path.join(TMP_DIR, 'phase1-acceptance-bed.wav');
const FINAL_MP4 = path.join(OUTPUT_DIR, 'babbal-phase1-acceptance-10s.mp4');
const CONTACT_SHEET = path.join(OUTPUT_DIR, 'babbal-phase1-contact-sheet.png');

const DURATION_SEC = 10;
const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;

async function main() {
  await Promise.all([
    fs.mkdir(OUTPUT_DIR, { recursive: true }),
    fs.mkdir(TMP_DIR, { recursive: true }),
  ]);

  console.log('[1/4] Rendering 10s HyperFrames + Three.js composition...');
  const startedAt = Date.now();
  const { stdout, stderr } = await execFileAsync(
    HYPERFRAMES_BIN,
    [
      'render',
      COMPOSITION_DIR,
      '--fps', String(FPS),
      '--quality', 'standard',
      '--workers', '1',
      '--no-browser-gpu',
      '--output', RAW_VIDEO,
    ],
    {
      cwd: STUDIO_ROOT,
      timeout: 300_000,
      maxBuffer: 10 * 1024 * 1024,
    }
  );
  if (stdout.trim()) console.log(stdout.trim());
  if (stderr.trim()) console.error(stderr.trim());
  console.log(`      Rendered in ${((Date.now() - startedAt) / 1000).toFixed(1)}s`);

  console.log('[2/4] Generating 10s ambient stereo audio bed via FFmpeg...');
  await generateAmbientBedWav(AUDIO_BED, DURATION_SEC);

  console.log('[3/4] Muxing video + audio into final H.264/AAC MP4...');
  await muxAudio(RAW_VIDEO, AUDIO_BED, FINAL_MP4, {
    audioBitrate: '192k',
    sampleRate: 48000,
    shortest: true,
  });

  console.log('[4/4] Verifying final MP4 with FFprobe and generating contact sheet...');
  const verification = await verifyMp4(FINAL_MP4, {
    width: WIDTH,
    height: HEIGHT,
    fps: FPS,
    durationSec: DURATION_SEC,
    durationToleranceSec: 0.35,
    fpsTolerance: 0.5,
    videoCodec: 'h264',
    pixFmt: 'yuv420p',
    requireAudio: true,
    minBytes: 50_000,
  });

  await extractContactSheet(FINAL_MP4, CONTACT_SHEET, { count: 5, tileWidth: 320 });

  console.log('\n=== ACCEPTANCE TEST SUMMARY ===');
  for (const c of verification.checks) {
    console.log(`  ${c.passed ? 'PASS' : 'FAIL'}  ${c.name}: ${c.detail}`);
  }
  console.log(`  Output:        ${FINAL_MP4}`);
  console.log(`  Size:          ${(verification.probe.sizeBytes / 1024 / 1024).toFixed(2)} MB`);
  console.log(`  Contact sheet: ${CONTACT_SHEET}`);

  if (!verification.ok) {
    throw new Error(`Phase 1 acceptance test failed: ${verification.errors.join('; ')}`);
  }
  console.log('\nPhase 1 acceptance test PASSED.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
