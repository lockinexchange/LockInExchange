import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { ameItemToVideoBrief } from '../services/ame-adapter.mjs';
import { assertBrandSafe } from '../services/brand-guard.mjs';
import { buildSrt, buildVtt, generateWordCaptions } from '../services/caption-service.mjs';
import {
  extractContactSheet,
  generateAmbientBedWav,
  loadStudioConfig,
  muxAudio,
  verifyMp4,
} from '../services/media-service.mjs';
import { mixNarrationAndBed, synthesizeVoiceover } from '../services/tts-service.mjs';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const STUDIO_ROOT = path.resolve(__dirname, '..');

const TEMPLATE_DIR = path.join(STUDIO_ROOT, 'templates/babbal-reel');
const SHARED_VENDOR_DIR = path.join(STUDIO_ROOT, 'compositions/phase1-acceptance/vendor');
const HYPERFRAMES_BIN = path.join(STUDIO_ROOT, 'node_modules/.bin/hyperframes');

const ASPECT_TO_PROFILE = {
  '9:16': 'vertical_9_16',
  '16:9': 'landscape_16_9',
  '1:1': 'square_1_1',
};

export function normalizeAspectRatio(aspect) {
  const clean = String(aspect || '9:16').trim();
  if (clean === '9:16' || clean === '16:9' || clean === '1:1') return clean;
  if (clean === 'vertical_9_16') return '9:16';
  if (clean === 'landscape_16_9') return '16:9';
  if (clean === 'square_1_1') return '1:1';
  throw new Error(`Unsupported aspect ratio "${aspect}". Use 9:16, 16:9, or 1:1.`);
}

export async function resolveAspectProfile(aspectRatio) {
  const config = await loadStudioConfig();
  const normalized = normalizeAspectRatio(aspectRatio);
  const profileKey = ASPECT_TO_PROFILE[normalized];
  const profile = config.profiles?.[profileKey];
  if (!profile) {
    throw new Error(`Missing render profile "${profileKey}" in studio.config.json`);
  }
  return { aspectRatio: normalized, profileKey, ...profile };
}

async function copyDir(src, dest) {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) await copyDir(s, d);
    else await fs.copyFile(s, d);
  }
}

function distributeBeats(rawBeats, totalDuration) {
  const count = Math.max(1, rawBeats.length);
  const seg = totalDuration / count;
  return rawBeats.map((b, i) => ({
    ...b,
    start: b.start !== undefined ? b.start : Number((i * seg + (i === 0 ? 0.1 : -0.15)).toFixed(2)),
    end: b.end !== undefined ? b.end : Number(((i + 1) * seg).toFixed(2)),
    holdEnd: b.holdEnd ?? i === count - 1,
  }));
}

export function normalizeBriefInput(raw) {
  if (raw && !raw.script && (raw.caption || raw.title)) {
    return ameItemToVideoBrief(raw);
  }
  return raw;
}

export async function prepareBriefAudio(brief, { workDir, outDir, slug, quiet = false }) {
  const log = quiet ? () => {} : console.log;
  await Promise.all([
    fs.mkdir(workDir, { recursive: true }),
    fs.mkdir(outDir, { recursive: true }),
  ]);

  log(`[1/4] Running brand-safety check for "${slug}"...`);
  const textsToCheck = [
    brief.script,
    brief.tag,
    ...(brief.beats || []).flatMap((b) => [b.eyebrow, b.badge, b.headlineHtml?.replace(/<[^>]+>/g, ' '), b.subcopy]),
  ];
  await assertBrandSafe(textsToCheck);
  log('      Brand-safety check PASSED.');

  log('[2/4] Synthesizing narration via edge-tts + FFmpeg loudnorm...');
  const narrationWav = path.join(workDir, 'narration.wav');
  const edgeSrt = path.join(workDir, 'narration.edge.srt');
  const vo = await synthesizeVoiceover({
    text: brief.script,
    outputWav: narrationWav,
    outputSrt: edgeSrt,
    voice: brief.voice,
    rate: brief.rate,
  });
  const leadInSec = 0.25;
  const tailOutSec = 1.05;
  const totalDurationSec = Number((vo.durationSec + leadInSec + tailOutSec).toFixed(2));
  log(`      Voiceover: ${vo.durationSec.toFixed(2)}s (${vo.voice}) → Video target: ${totalDurationSec.toFixed(2)}s`);

  log('[3/4] Extracting word-level captions (Whisper + SRT fallback)...');
  const captions = await generateWordCaptions({
    audioPath: narrationWav,
    fallbackSubtitlePath: edgeSrt,
    timeOffsetSec: leadInSec,
    preferWhisper: true,
    maxWords: 4,
  });
  log(`      Source: ${captions.source} · ${captions.words.length} words · ${captions.cues.length} cues`);

  const srtOut = path.join(outDir, `${slug}.srt`);
  const vttOut = path.join(outDir, `${slug}.vtt`);
  const jsonOut = path.join(outDir, `${slug}.captions.json`);
  await Promise.all([
    fs.writeFile(srtOut, buildSrt(captions.cues), 'utf8'),
    fs.writeFile(vttOut, buildVtt(captions.cues), 'utf8'),
    fs.writeFile(jsonOut, JSON.stringify(captions, null, 2), 'utf8'),
  ]);

  log('[4/4] Generating ducked ambient bed and mixing master audio...');
  const bedWav = path.join(workDir, 'bed.wav');
  const masterWav = path.join(workDir, 'master.wav');
  await generateAmbientBedWav(bedWav, totalDurationSec);
  await mixNarrationAndBed({
    narrationWav,
    bedWav,
    outputWav: masterWav,
    targetDurationSec: totalDurationSec,
    leadInSec,
    bedVolume: 0.26,
  });

  return {
    totalDurationSec,
    captions,
    masterWav,
    srtOut,
    vttOut,
    jsonOut,
  };
}

export async function renderAspectVariant({ brief, slug, aspectRatio, audioPrep, workDir, outDir, suffix = '', quiet = false }) {
  const log = quiet ? () => {} : console.log;
  const profile = await resolveAspectProfile(aspectRatio);
  const variantTag = suffix || profile.aspectRatio.replace(':', 'x');
  const compDir = path.join(workDir, `composition-${variantTag}`);
  await fs.rm(compDir, { recursive: true, force: true });
  await copyDir(TEMPLATE_DIR, compDir);
  await copyDir(SHARED_VENDOR_DIR, path.join(compDir, 'vendor'));

  // Patch static dimensions and duration in copied HTML so HyperFrames captures exact target
  const htmlPath = path.join(compDir, 'index.html');
  let html = await fs.readFile(htmlPath, 'utf8');
  html = html
    .replaceAll('data-duration="15"', `data-duration="${audioPrep.totalDurationSec}"`)
    .replaceAll('data-width="1080"', `data-width="${profile.width}"`)
    .replaceAll('data-height="1920"', `data-height="${profile.height}"`)
    .replace(
      'content="width=1080, height=1920, initial-scale=1.0"',
      `content="width=${profile.width}, height=${profile.height}, initial-scale=1.0"`
    );
  await fs.writeFile(htmlPath, html, 'utf8');

  const reelData = {
    aspectRatio: profile.aspectRatio,
    width: profile.width,
    height: profile.height,
    durationSec: audioPrep.totalDurationSec,
    tag: brief.tag || 'Cashless Exchange',
    domain: brief.domain || 'www.babbalexchange.com',
    beats: distributeBeats(brief.beats || [], audioPrep.totalDurationSec),
    cues: audioPrep.captions.cues,
  };
  await fs.writeFile(
    path.join(compDir, 'reel-data.js'),
    `window.__REEL_DATA__ = ${JSON.stringify(reelData, null, 2)};\n`,
    'utf8'
  );

  const fileBase = suffix === 'default' ? slug : `${slug}-${variantTag}`;
  const rawVideo = path.join(workDir, `video-${variantTag}.mp4`);
  const finalMp4 = path.join(outDir, `${fileBase}.mp4`);
  const contactSheet = path.join(outDir, `${fileBase}-contact-sheet.png`);

  log(`      Rendering ${profile.aspectRatio} (${profile.width}×${profile.height} @ ${profile.fps}fps)...`);
  const startRender = Date.now();
  await execFileAsync(
    HYPERFRAMES_BIN,
    [
      'render',
      compDir,
      '--fps', String(profile.fps),
      '--quality', 'standard',
      '--workers', '1',
      '--no-browser-gpu',
      '--output', rawVideo,
    ],
    {
      cwd: STUDIO_ROOT,
      timeout: 300_000,
      maxBuffer: 10 * 1024 * 1024,
    }
  );
  const renderSec = Number(((Date.now() - startRender) / 1000).toFixed(1));
  log(`      Rendered ${profile.aspectRatio} in ${renderSec}s`);

  await muxAudio(rawVideo, audioPrep.masterWav, finalMp4, {
    audioBitrate: profile.audioBitrate || '192k',
    sampleRate: profile.sampleRate || 48000,
    shortest: true,
  });

  const verification = await verifyMp4(finalMp4, {
    width: profile.width,
    height: profile.height,
    fps: profile.fps,
    durationSec: audioPrep.totalDurationSec,
    durationToleranceSec: 0.45,
    fpsTolerance: 0.5,
    videoCodec: 'h264',
    pixFmt: 'yuv420p',
    requireAudio: true,
    minBytes: 100_000,
  });

  await extractContactSheet(finalMp4, contactSheet, {
    count: 5,
    tileWidth: profile.width >= profile.height ? 480 : 320,
  });

  return {
    aspectRatio: profile.aspectRatio,
    width: profile.width,
    height: profile.height,
    fps: profile.fps,
    durationSec: verification.probe.durationSec,
    sizeBytes: verification.probe.sizeBytes,
    renderSec,
    mp4Path: finalMp4,
    contactSheetPath: contactSheet,
    srtPath: audioPrep.srtOut,
    vttPath: audioPrep.vttOut,
    captionsJsonPath: audioPrep.jsonOut,
    captionSource: audioPrep.captions.source,
    ok: verification.ok,
    checks: verification.checks,
    errors: verification.errors,
  };
}

function parseCliArgs(argv) {
  let briefArg = 'examples/babbal-launch-brief.json';
  let aspectArg = null;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--aspect' && argv[i + 1]) {
      aspectArg = argv[i + 1];
      i += 1;
    } else if (argv[i] === '--brief' && argv[i + 1]) {
      briefArg = argv[i + 1];
      i += 1;
    } else if (!argv[i].startsWith('--')) {
      briefArg = argv[i];
    }
  }
  return { briefArg, aspectArg };
}

async function main() {
  const { briefArg, aspectArg } = parseCliArgs(process.argv.slice(2));
  const briefPath = path.isAbsolute(briefArg) ? briefArg : path.resolve(STUDIO_ROOT, briefArg);
  const rawBrief = JSON.parse(await fs.readFile(briefPath, 'utf8'));
  const brief = normalizeBriefInput(rawBrief);
  const slug = (brief.slug || 'babbal-reel').replace(/[^a-z0-9-_]/gi, '-').toLowerCase();
  const aspectRatio = normalizeAspectRatio(aspectArg || brief.aspectRatio || '9:16');

  const workDir = path.join(STUDIO_ROOT, 'tmp', slug);
  const outDir = path.join(STUDIO_ROOT, 'output', slug);

  const audioPrep = await prepareBriefAudio(brief, { workDir, outDir, slug });
  const result = await renderAspectVariant({
    brief,
    slug,
    aspectRatio,
    audioPrep,
    workDir,
    outDir,
    suffix: aspectArg ? undefined : 'default',
  });

  console.log('\n=== REEL PRODUCTION SUMMARY ===');
  for (const c of result.checks) {
    console.log(`  ${c.passed ? 'PASS' : 'FAIL'}  ${c.name}: ${c.detail}`);
  }
  console.log(`  Aspect:        ${result.aspectRatio} (${result.width}×${result.height})`);
  console.log(`  Caption src:   ${result.captionSource}`);
  console.log(`  Video MP4:     ${result.mp4Path} (${(result.sizeBytes / 1024 / 1024).toFixed(2)} MB)`);
  console.log(`  SRT / VTT:     ${result.srtPath}`);
  console.log(`  Contact sheet: ${result.contactSheetPath}`);

  if (!result.ok) {
    throw new Error(`Reel verification failed: ${result.errors.join('; ')}`);
  }
  console.log('\nReel production PASSED.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
