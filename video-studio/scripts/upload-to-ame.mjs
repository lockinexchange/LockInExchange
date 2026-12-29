import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(STUDIO_ROOT, '..');

async function loadEnvValue(key) {
  if (process.env[key]) return process.env[key].trim();
  for (const candidate of [path.join(STUDIO_ROOT, '.env'), path.join(REPO_ROOT, '.env.local')]) {
    try {
      const content = await fs.readFile(candidate, 'utf8');
      for (const line of content.split('\n')) {
        const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
        if (m && m[1] === key) {
          return m[2].trim().replace(/^['"]|['"]$/g, '');
        }
      }
    } catch {
      // ignore missing file
    }
  }
  return '';
}

function guessMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.mp4') return 'video/mp4';
  if (ext === '.mov') return 'video/quicktime';
  if (ext === '.webm') return 'video/webm';
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.wav') return 'audio/wav';
  if (ext === '.mp3') return 'audio/mpeg';
  if (ext === '.srt' || ext === '.vtt') return 'text/plain';
  return 'application/octet-stream';
}

function inferAspectFromName(filePath) {
  const name = path.basename(filePath).toLowerCase();
  if (name.includes('16x9')) return '16:9';
  if (name.includes('1x1')) return '1:1';
  if (name.includes('9x16')) return '9:16';
  return '';
}

function parseArgs(argv) {
  let targetDir = path.join(STUDIO_ROOT, 'output/babbal-launch-reel');
  let campaign = 'LAUNCHREEL';
  let platform = 'multi';
  let mirrorStorage = true;
  let dryRun = false;
  let apiBase = '';

  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--dir' && argv[i + 1]) {
      targetDir = path.isAbsolute(argv[i + 1]) ? argv[i + 1] : path.resolve(STUDIO_ROOT, argv[i + 1]);
      i += 1;
    } else if (a === '--campaign' && argv[i + 1]) {
      campaign = argv[i + 1];
      i += 1;
    } else if (a === '--platform' && argv[i + 1]) {
      platform = argv[i + 1];
      i += 1;
    } else if (a === '--no-storage') {
      mirrorStorage = false;
    } else if (a === '--dry-run') {
      dryRun = true;
    } else if (a === '--api-base' && argv[i + 1]) {
      apiBase = argv[i + 1].replace(/\/$/, '');
      i += 1;
    }
  }
  return { targetDir, campaign, platform, mirrorStorage, dryRun, apiBase };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const baseUrl = (opts.apiBase || (await loadEnvValue('AME_API_BASE')) || 'https://www.babbalexchange.com').replace(/\/$/, '');
  const cronSecret = await loadEnvValue('CRON_SECRET');
  const supabaseUrl = (await loadEnvValue('NEXT_PUBLIC_SUPABASE_URL')).replace(/\/$/, '');
  const supabaseKey = await loadEnvValue('SUPABASE_SERVICE_ROLE_KEY');

  const entries = await fs.readdir(opts.targetDir);
  const uploadable = entries
    .filter((name) => /\.(mp4|mov|webm|srt|vtt|png|jpg|jpeg|wav)$/i.test(name) && !name.includes('contact-sheet'))
    .sort()
    .map((name) => path.join(opts.targetDir, name));

  if (!uploadable.length) {
    throw new Error(`No uploadable creative files found in ${opts.targetDir}`);
  }

  console.log(`Found ${uploadable.length} asset(s) in ${opts.targetDir}`);
  if (opts.dryRun) {
    for (const f of uploadable) {
      const stat = await fs.stat(f);
      console.log(`  DRY-RUN  ${path.basename(f)} (${guessMimeType(f)}, ${(stat.size / 1024 / 1024).toFixed(2)} MB, aspect=${inferAspectFromName(f) || 'n/a'})`);
    }
    return;
  }

  if (!cronSecret) {
    throw new Error('CRON_SECRET missing. Set CRON_SECRET in .env.local or video-studio/.env.');
  }

  async function uploadToSupabaseStorage(objectName, buf, mimeType) {
    const safeName = objectName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const upRes = await fetch(`${supabaseUrl}/storage/v1/object/ame-creatives/${safeName}`, {
      method: 'POST',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        'Content-Type': mimeType,
        'x-upsert': 'true',
      },
      body: new Uint8Array(buf),
    });
    if (!upRes.ok) {
      throw new Error(`Supabase Storage upload failed (${upRes.status}): ${(await upRes.text()).slice(0, 180)}`);
    }
    return `${supabaseUrl}/storage/v1/object/public/ame-creatives/${safeName}`;
  }

  const results = [];
  for (const filePath of uploadable) {
    const buf = await fs.readFile(filePath);
    const mimeType = guessMimeType(filePath);
    const aspectRatio = inferAspectFromName(filePath);
    const baseName = path.basename(filePath);
    const format = aspectRatio ? `REEL_${aspectRatio.replace(':', 'X')}` : path.extname(filePath).slice(1).toUpperCase();

    let res;
    // Large files bypass Vercel's 4.5MB body limit by staging in Supabase Storage first
    if (buf.byteLength > 3 * 1024 * 1024 && supabaseUrl && supabaseKey) {
      const publicUrl = await uploadToSupabaseStorage(`studio-${baseName}`, buf, mimeType);
      res = await fetch(`${baseUrl}/api/admin/ame/drive/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cronSecret}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sourceUrl: publicUrl,
          mimeType,
          campaign: opts.campaign,
          platform: opts.platform,
          format,
          aspectRatio: aspectRatio || undefined,
          mirrorStorage: opts.mirrorStorage && mimeType.startsWith('video/'),
        }),
      });
    } else {
      const form = new FormData();
      form.append('file', new Blob([buf], { type: mimeType }), baseName);
      form.append('campaign', opts.campaign);
      form.append('platform', opts.platform);
      form.append('format', format);
      if (aspectRatio) form.append('aspectRatio', aspectRatio);
      form.append('mirrorStorage', String(opts.mirrorStorage && mimeType.startsWith('video/')));

      res = await fetch(`${baseUrl}/api/admin/ame/drive/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${cronSecret}` },
        body: form,
      });
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(`Upload failed for ${baseName} (${res.status}): ${data.error || 'Unknown error'}`);
    }
    console.log(`  UPLOADED  ${data.filename} → Drive: ${data.webViewLink}${data.publicStorageUrl ? ` | Storage: ${data.publicStorageUrl}` : ''}`);
    results.push(data);
  }

  const manifestPath = path.join(opts.targetDir, 'drive-upload-manifest.json');
  await fs.writeFile(manifestPath, JSON.stringify({ uploadedAt: new Date().toISOString(), results }, null, 2), 'utf8');
  console.log(`\nSaved upload manifest: ${manifestPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
