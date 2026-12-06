import { sbRest } from '@/lib/supabase/server-rest';

export interface HomepageCmsSettings {
  id: string;
  hero_badge: string;
  hero_title: string;
  hero_subtitle: string;
  primary_cta_label: string;
  primary_cta_href: string;
  secondary_cta_label: string;
  secondary_cta_href: string;
  updated_by?: string | null;
  updated_at?: string;
}

export interface CmsAnnouncement {
  id: string;
  title: string;
  body: string;
  cta_label: string | null;
  cta_href: string | null;
  placement: 'homepage_top' | 'homepage_section' | 'explore_top' | 'schools_banner';
  tone: 'teal' | 'coral' | 'navy' | 'amber';
  status: 'draft' | 'published' | 'archived';
  priority: number;
  starts_at: string | null;
  ends_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export const DEFAULT_HOMEPAGE_CMS: HomepageCmsSettings = {
  id: 'homepage',
  hero_badge: 'MAKE EVERY EXCHANGE BABBAL',
  hero_title: 'Have This. Need That. EXCHANGE it.',
  hero_subtitle:
    'Discover a better way to exchange useful things, share what you no longer need, and connect with people who have what you are looking for.',
  primary_cta_label: 'Offer What I Have',
  primary_cta_href: '/list',
  secondary_cta_label: 'Explore Exchanges',
  secondary_cta_href: '/explore',
};

export async function getPublicCmsState(): Promise<{
  homepage: HomepageCmsSettings;
  announcements: CmsAnnouncement[];
}> {
  const [settingsRes, annRes] = await Promise.all([
    sbRest('cms_site_settings?id=eq.homepage&select=*&limit=1'),
    sbRest('cms_announcements?status=eq.published&select=*&order=priority.desc,created_at.desc'),
  ]);

  let homepage = DEFAULT_HOMEPAGE_CMS;
  if (settingsRes && settingsRes.ok) {
    const rows = (await settingsRes.json()) as HomepageCmsSettings[];
    if (rows[0]) homepage = rows[0];
  }

  let announcements: CmsAnnouncement[] = [];
  if (annRes && annRes.ok) {
    const now = Date.now();
    const rows = (await annRes.json()) as CmsAnnouncement[];
    announcements = rows.filter((a) => {
      if (a.starts_at && new Date(a.starts_at).getTime() > now) return false;
      if (a.ends_at && new Date(a.ends_at).getTime() < now) return false;
      return true;
    });
  }

  return { homepage, announcements };
}
