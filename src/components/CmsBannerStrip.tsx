'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CmsAnnouncement } from '@/lib/cms/store';

export function CmsBannerList({ banners }: { banners: CmsAnnouncement[] }) {
  if (!banners || banners.length === 0) return null;
  return (
    <div className="space-y-2">
      {banners.map((b) => (
        <div
          key={b.id}
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs ${
            b.tone === 'coral'
              ? 'bg-[#FF5733] text-white'
              : b.tone === 'amber'
                ? 'bg-amber-400 text-slate-950'
                : b.tone === 'navy'
                  ? 'bg-[#0B1120] text-white ring-1 ring-white/15'
                  : 'bg-[#0D9488] text-white'
          }`}
        >
          <div>
            <span className="font-extrabold">{b.title}</span>{' '}
            <span className="opacity-95">{b.body}</span>
          </div>
          {b.cta_label && b.cta_href && (
            <Link
              href={b.cta_href}
              className="shrink-0 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-extrabold text-[#0B1120] hover:bg-white"
            >
              {b.cta_label} →
            </Link>
          )}
        </div>
      ))}
    </div>
  );
}

/**
 * Client-side loader for pages like /explore and /ex-changeable so Admin CMS
 * banners for `explore_top` and `schools_banner` propagate immediately.
 */
export function ClientCmsBannerStrip({
  placement,
}: {
  placement: CmsAnnouncement['placement'];
}) {
  const [banners, setBanners] = useState<CmsAnnouncement[]>([]);

  useEffect(() => {
    let active = true;
    fetch('/api/cms', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d?.announcements) return;
        const matched = (d.announcements as CmsAnnouncement[]).filter(
          (a) => a.placement === placement
        );
        setBanners(matched);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [placement]);

  if (banners.length === 0) return null;
  return <CmsBannerList banners={banners} />;
}
