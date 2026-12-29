import { NextRequest, NextResponse } from 'next/server';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { uploadCreativePngToStorage } from '@/lib/ame/creative-pipeline';
import {
  buildAssetFilename,
  ensureDriveFolder,
  getActiveGoogleDriveToken,
  getGoogleDriveOAuthConfig,
  uploadAssetToDrive,
} from '@/lib/ame/google-drive';
import { logAmeAgent, recordDriveAsset } from '@/lib/ame/store';

export const maxDuration = 60;

const ALLOWED_FOLDERS = new Set([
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
]);

function inferFolder(mimeType: string, requested?: string): string {
  if (requested && ALLOWED_FOLDERS.has(requested)) return requested;
  if (mimeType.startsWith('video/')) return '04_VIDEO_LIBRARY';
  if (mimeType.startsWith('audio/')) return '05_AUDIO_LIBRARY';
  if (mimeType.startsWith('image/')) return '03_IMAGE_LIBRARY';
  return '02_CAMPAIGNS';
}

function inferAssetType(mimeType: string): 'static_image' | 'video' | 'audio' | 'brief_doc' {
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  if (mimeType.startsWith('image/')) return 'static_image';
  return 'brief_doc';
}

/**
 * Automated upload endpoint for local video-studio & AME Command Center:
 * Accepts multipart/form-data (`file`, optional `platform`, `campaign`, `format`,
 * `aspectRatio`, `folder`, `mirrorStorage`), archives the asset in the connected
 * Google Drive library, records it in `ame_drive_assets`, and optionally mirrors
 * a public HTTPS URL to Supabase Storage (`ame-creatives`) for social publishing.
 */
export async function POST(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get('authorization');
  const authorizedByCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);
  const adminSession = authorizedByCron ? null : await getServerAdminSession();

  if (!authorizedByCron && !adminSession) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const contentType = req.headers.get('content-type') || '';
    const token = await getActiveGoogleDriveToken();
    if (!token) {
      return NextResponse.json(
        { error: 'Google Drive is not connected yet. Connect Google Drive in Admin → AME.' },
        { status: 409 }
      );
    }

    let buffer: Buffer;
    let mimeType = 'application/octet-stream';
    let originalName = 'asset.bin';
    let platform = 'multi';
    let campaign = 'VIDEO_STUDIO';
    let format = '';
    let aspectRatio: string | undefined;
    let mirrorStorage = false;
    let requestedFolder: string | undefined;
    let customFilename = '';
    let existingStorageUrl: string | null = null;

    if (contentType.includes('application/json')) {
      const body = (await req.json()) as {
        sourceUrl?: string;
        filename?: string;
        mimeType?: string;
        platform?: string;
        campaign?: string;
        format?: string;
        aspectRatio?: string;
        folder?: string;
        mirrorStorage?: boolean;
      };
      if (!body.sourceUrl || !/^https:\/\//i.test(body.sourceUrl)) {
        return NextResponse.json({ error: 'Valid HTTPS "sourceUrl" is required.' }, { status: 400 });
      }
      const srcRes = await fetch(body.sourceUrl, { cache: 'no-store' });
      if (!srcRes.ok) {
        return NextResponse.json(
          { error: `Failed to fetch sourceUrl (${srcRes.status}).` },
          { status: 400 }
        );
      }
      buffer = Buffer.from(await srcRes.arrayBuffer());
      if (buffer.length === 0) {
        return NextResponse.json({ error: 'Fetched source file is empty.' }, { status: 400 });
      }
      if (buffer.length > 45 * 1024 * 1024) {
        return NextResponse.json({ error: 'File exceeds 45 MB upload limit.' }, { status: 413 });
      }
      mimeType = body.mimeType || srcRes.headers.get('content-type') || 'application/octet-stream';
      originalName = body.filename || body.sourceUrl.split('/').pop()?.split('?')[0] || 'asset.bin';
      platform = String(body.platform || 'multi').toLowerCase();
      campaign = String(body.campaign || 'VIDEO_STUDIO');
      format = String(body.format || inferAssetType(mimeType));
      aspectRatio = body.aspectRatio || undefined;
      requestedFolder = body.folder || undefined;
      customFilename = body.filename ? String(body.filename).trim() : '';
      mirrorStorage = Boolean(body.mirrorStorage);
      existingStorageUrl = body.sourceUrl;
    } else {
      const form = await req.formData();
      const file = form.get('file');
      if (!(file instanceof File) || file.size === 0) {
        return NextResponse.json({ error: 'Missing non-empty "file" field.' }, { status: 400 });
      }
      if (file.size > 45 * 1024 * 1024) {
        return NextResponse.json({ error: 'File exceeds 45 MB upload limit.' }, { status: 413 });
      }
      buffer = Buffer.from(await file.arrayBuffer());
      mimeType = file.type || 'application/octet-stream';
      originalName = file.name;
      platform = String(form.get('platform') || 'multi').toLowerCase();
      campaign = String(form.get('campaign') || 'VIDEO_STUDIO');
      format = String(form.get('format') || inferAssetType(mimeType));
      aspectRatio = form.get('aspectRatio') ? String(form.get('aspectRatio')) : undefined;
      mirrorStorage = String(form.get('mirrorStorage') || 'false') === 'true';
      requestedFolder = form.get('folder') ? String(form.get('folder')) : undefined;
      customFilename = form.get('filename') ? String(form.get('filename')).trim() : '';
    }

    const folderName = inferFolder(mimeType, requestedFolder);
    const extFromName = originalName.includes('.') ? originalName.split('.').pop() || 'bin' : 'bin';

    const filename =
      customFilename ||
      buildAssetFilename({
        campaign,
        platform,
        format,
        version: 1,
        status: 'APPROVED',
        ext: extFromName,
      });

    const folder = await ensureDriveFolder(
      token,
      getGoogleDriveOAuthConfig().rootFolderId,
      folderName
    );
    const uploaded = await uploadAssetToDrive({
      accessToken: token,
      folderId: folder.id,
      filename,
      mimeType,
      content: buffer,
    });

    const record = await recordDriveAsset({
      driveFileId: uploaded.driveFileId,
      driveFolderId: uploaded.driveFolderId,
      webViewLink: uploaded.webViewLink,
      filename: uploaded.filename,
      mimeType,
      fileSizeBytes: uploaded.fileSizeBytes,
      aspectRatio,
      assetType: inferAssetType(mimeType),
      platform,
      provider: 'babbal_video_studio',
      model: 'hyperframes-threejs-v1',
      checksumSha256: uploaded.checksumSha256,
      estimatedCostUsd: 0,
      createdBy: adminSession?.email || 'video_studio_automation',
    });

    let publicStorageUrl: string | null = existingStorageUrl;
    if (!publicStorageUrl && mirrorStorage && (mimeType.startsWith('video/') || mimeType.startsWith('image/'))) {
      publicStorageUrl = await uploadCreativePngToStorage(filename, buffer, mimeType);
    }

    await logAmeAgent('CreativeStudioAgent', 'automated_drive_upload', 'ok', {
      driveFileId: uploaded.driveFileId,
      folder: folderName,
      filename: uploaded.filename,
      bytes: uploaded.fileSizeBytes,
      mirroredToStorage: Boolean(publicStorageUrl),
    });

    return NextResponse.json({
      ok: true,
      folder: folderName,
      driveFileId: uploaded.driveFileId,
      webViewLink: uploaded.webViewLink,
      filename: uploaded.filename,
      publicStorageUrl,
      asset: record,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Automated Google Drive upload failed.' },
      { status: 500 }
    );
  }
}
