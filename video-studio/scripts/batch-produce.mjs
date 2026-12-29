import fs from 'node:fs/promises';
import path from 'node:path';
import {
  STUDIO_ROOT,
  normalizeAspectRatio,
  normalizeBriefInput,
  prepareBriefAudio,
  renderAspectVariant,
} from './produce-reel.mjs';

function parseArgs(argv) {
  const briefs = [];
  let aspects = ['9:16', '16:9', '1:1'];
  let jsonOutput = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--brief' && argv[i + 1]) {
      briefs.push(argv[i + 1]);
      i += 1;
    } else if (arg === '--briefs-dir' && argv[i + 1]) {
      briefs.push(`dir:${argv[i + 1]}`);
      i += 1;
    } else if (arg === '--aspects' && argv[i + 1]) {
      const raw = argv[i + 1].trim().toLowerCase();
      aspects = raw === 'all'
        ? ['9:16', '16:9', '1:1']
        : raw.split(',').map((s) => normalizeAspectRatio(s.trim()));
      i += 1;
    } else if (arg === '--json') {
      jsonOutput = true;
    } else if (!arg.startsWith('--')) {
      briefs.push(arg);
    }
  }

  if (!briefs.length) {
    briefs.push('examples/babbal-launch-brief.json');
  }

  return { briefs, aspects, jsonOutput };
}

async function expandBriefPaths(entries) {
  const resolved = [];
  for (const entry of entries) {
    if (entry.startsWith('dir:')) {
      const dirArg = entry.slice(4);
      const absDir = path.isAbsolute(dirArg) ? dirArg : path.resolve(STUDIO_ROOT, dirArg);
      const files = (await fs.readdir(absDir)).filter((f) => f.endsWith('.json')).sort();
      for (const f of files) resolved.push(path.join(absDir, f));
    } else {
      resolved.push(path.isAbsolute(entry) ? entry : path.resolve(STUDIO_ROOT, entry));
    }
  }
  return resolved;
}

async function main() {
  const { briefs, aspects, jsonOutput } = parseArgs(process.argv.slice(2));
  const briefPaths = await expandBriefPaths(briefs);
  const log = jsonOutput ? () => {} : console.log;

  const manifest = {
    generatedAt: new Date().toISOString(),
    aspects,
    items: [],
  };

  for (const briefPath of briefPaths) {
    const raw = JSON.parse(await fs.readFile(briefPath, 'utf8'));
    const brief = normalizeBriefInput(raw);
    const slug = (brief.slug || path.basename(briefPath, '.json')).replace(/[^a-z0-9-_]/gi, '-').toLowerCase();
    const workDir = path.join(STUDIO_ROOT, 'tmp', slug);
    const outDir = path.join(STUDIO_ROOT, 'output', slug);

    log(`\n=== Batch: "${slug}" (${aspects.join(', ')}) ===`);
    const audioPrep = await prepareBriefAudio(brief, { workDir, outDir, slug, quiet: jsonOutput });

    const variants = [];
    for (const aspect of aspects) {
      const res = await renderAspectVariant({
        brief,
        slug,
        aspectRatio: aspect,
        audioPrep,
        workDir,
        outDir,
        quiet: jsonOutput,
      });
      variants.push(res);
      log(`  ${res.ok ? 'PASS' : 'FAIL'}  ${res.aspectRatio} → ${res.mp4Path} (${(res.sizeBytes / 1024 / 1024).toFixed(2)} MB, ${res.renderSec}s)`);
    }

    const manifestPath = path.join(outDir, 'batch-manifest.json');
    const itemRecord = {
      slug,
      briefPath,
      sourceAmeId: brief.sourceAmeId || null,
      durationSec: audioPrep.totalDurationSec,
      captionSource: audioPrep.captions.source,
      ok: variants.every((v) => v.ok),
      variants,
    };
    await fs.writeFile(manifestPath, JSON.stringify(itemRecord, null, 2), 'utf8');
    manifest.items.push(itemRecord);
  }

  const allOk = manifest.items.every((item) => item.ok);
  if (jsonOutput) {
    console.log(JSON.stringify({ ok: allOk, ...manifest }));
  } else {
    console.log(`\nBatch complete: ${manifest.items.length} brief(s) × ${aspects.length} aspect(s) — ${allOk ? 'ALL PASSED' : 'FAILURES DETECTED'}.`);
  }

  if (!allOk) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
