import crypto from 'crypto';
import { BRAND } from '@/lib/brand/config';
import { getDecryptedSocialToken } from '@/lib/social/connections-store';

export const AME_DRIVE_ROOT_FOLDER_ID =
  process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID?.trim() || '1IYGHg9BSmcifjBVgp5XlurCHdVruFbTT';

export const AME_DRIVE_FOLDERS = [
  '01_BRAND_ASSETS',
  '02_CAMPAIGNS',
  '03_IMAGE_LIBRARY',
  '04_VIDEO_LIBRARY',
  '05_AUDIO_LIBRARY',
  '06_EVENTS',
  '07_COMMUNITY_STORIES',
  '08_WEBSITE_MEDIA',
  '09_REPORTS_AND_ANALYTICS',
  '10_ARCHIVE',
] as const;

export function getGoogleDriveOAuthConfig() {
  const clientId = (
    process.env.GOOGLE_DRIVE_CLIENT_ID || process.env.YOUTUBE_CLIENT_ID || ''
  ).trim();
  const clientSecret = (
    process.env.GOOGLE_DRIVE_CLIENT_SECRET || process.env.YOUTUBE_CLIENT_SECRET || ''
  ).trim();
  const redirectUri = `${BRAND.url}/api/admin/ame/drive/callback`;
  return {
    clientId,
    clientSecret,
    redirectUri,
    rootFolderId: AME_DRIVE_ROOT_FOLDER_ID,
    rootFolderUrl: `https://drive.google.com/drive/folders/${AME_DRIVE_ROOT_FOLDER_ID}`,
    isConfigured: Boolean(clientId && clientSecret),
  };
}

/**
 * Generates standardized asset filenames:
 * BABBAL_<CAMPAIGN>_<PLATFORM>_<FORMAT>_V01_<YYYYMMDD>_<STATUS>.<ext>
 */
export function buildAssetFilename(params: {
  campaign: string;
  platform: string;
  format: string;
  version?: number;
  status?: string;
  ext?: string;
}): string {
  const clean = (s: string) =>
    s
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '')
      .slice(0, 18) || 'GENERAL';
  const ver = `V${String(params.version ?? 1).padStart(2, '0')}`;
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const status = clean(params.status || 'DRAFT');
  const ext = (params.ext || 'svg').replace(/^\./, '').toLowerCase();
  return `BABBAL_${clean(params.campaign)}_${clean(params.platform)}_${clean(params.format)}_${ver}_${dateStr}_${status}.${ext}`;
}

/**
 * Retrieves and auto-refreshes the encrypted Google Drive OAuth access token.
 */
export async function getActiveGoogleDriveToken(): Promise<string | null> {
  const stored = await getDecryptedSocialToken('google_drive');
  if (!stored) return null;

  let accessToken = stored.accessToken;
  let refreshToken: string | null = null;
  try {
    const parsed = JSON.parse(stored.accessToken) as {
      access_token?: string;
      refresh_token?: string | null;
    };
    if (parsed.access_token) accessToken = parsed.access_token;
    refreshToken = parsed.refresh_token || null;
  } catch {
    // plain token
  }

  const cfg = getGoogleDriveOAuthConfig();
  if (refreshToken && cfg.isConfigured) {
    const refRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    });
    const refData = await refRes.json().catch(() => ({}));
    if (refRes.ok && refData.access_token) {
      accessToken = refData.access_token;
    }
  }

  return accessToken;
}

export async function ensureDriveFolder(
  accessToken: string,
  parentId: string,
  folderName: string
): Promise<{ id: string; name: string }> {
  const q = `mimeType='application/vnd.google-apps.folder' and name='${folderName.replace(/'/g, "\\'")}' and '${parentId}' in parents and trashed=false`;
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)&supportsAllDrives=true&includeItemsFromAllDrives=true`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const searchData = await searchRes.json();
  if (searchRes.ok && Array.isArray(searchData.files) && searchData.files[0]?.id) {
    return { id: searchData.files[0].id, name: searchData.files[0].name };
  }

  const createRes = await fetch(
    'https://www.googleapis.com/drive/v3/files?fields=id,name&supportsAllDrives=true',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: folderName,
        mimeType: 'application/vnd.google-apps.folder',
        parents: [parentId],
      }),
    }
  );
  const created = await createRes.json();
  if (!createRes.ok || !created.id) {
    throw new Error(created?.error?.message || `Failed to create Drive folder ${folderName}`);
  }
  return { id: created.id, name: created.name };
}

export async function bootstrapAmeDriveLibrary(accessToken: string): Promise<{
  rootFolderId: string;
  folders: Array<{ id: string; name: string }>;
}> {
  const folders: Array<{ id: string; name: string }> = [];
  for (const name of AME_DRIVE_FOLDERS) {
    const f = await ensureDriveFolder(accessToken, AME_DRIVE_ROOT_FOLDER_ID, name);
    folders.push(f);
  }
  return { rootFolderId: AME_DRIVE_ROOT_FOLDER_ID, folders };
}

export async function uploadAssetToDrive(params: {
  accessToken: string;
  folderId: string;
  filename: string;
  mimeType: string;
  content: Buffer | string;
}): Promise<{
  driveFileId: string;
  driveFolderId: string;
  filename: string;
  webViewLink: string;
  fileSizeBytes: number;
  checksumSha256: string;
}> {
  const buf = typeof params.content === 'string' ? Buffer.from(params.content, 'utf8') : params.content;
  const checksumSha256 = crypto.createHash('sha256').update(buf).digest('hex');
  const boundary = `babbal_ame_${Date.now()}`;

  const metadataPart = JSON.stringify({
    name: params.filename,
    parents: [params.folderId],
  });

  const multipartBody = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadataPart}\r\n--${boundary}\r\nContent-Type: ${params.mimeType}\r\n\r\n`
    ),
    buf,
    Buffer.from(`\r\n--${boundary}--`),
  ]);

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,size&supportsAllDrives=true',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  );
  const data = await res.json();
  if (!res.ok || !data.id) {
    throw new Error(data?.error?.message || `Google Drive upload failed (${res.status})`);
  }

  return {
    driveFileId: data.id,
    driveFolderId: params.folderId,
    filename: data.name || params.filename,
    webViewLink: data.webViewLink || `https://drive.google.com/file/d/${data.id}/view`,
    fileSizeBytes: Number(data.size || buf.byteLength),
    checksumSha256,
  };
}

/**
 * Extracts a Google Drive file ID from common Drive view/share/download URLs.
 */
export function extractGoogleDriveFileId(url?: string | null): string | null {
  if (!url || !url.trim()) return null;
  const trimmed = url.trim();
  const pathMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (pathMatch?.[1]) return pathMatch[1];
  const idMatch = trimmed.match(/drive\.google\.com\/.*[?&]id=([a-zA-Z0-9_-]+)/i);
  if (idMatch?.[1]) return idMatch[1];
  return null;
}

/**
 * Downloads raw media bytes for a file stored in the connected Google Drive.
 */
export async function downloadFileFromDrive(
  accessToken: string,
  driveFileId: string
): Promise<{ buffer: Buffer; mimeType: string }> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveFileId)}?alt=media&supportsAllDrives=true`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    }
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Google Drive download failed (${res.status}): ${errText.slice(0, 180)}`);
  }
  const arrayBuf = await res.arrayBuffer();
  const mimeType = res.headers.get('content-type') || 'application/octet-stream';
  return { buffer: Buffer.from(arrayBuf), mimeType };
}
