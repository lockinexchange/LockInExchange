import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { AnalyticsScripts } from '@/components/AnalyticsScripts';
import { RegionProvider } from '@/components/RegionContext';
import { RegionSelectorModal } from '@/components/RegionSelectorModal';
import { AuthProvider } from '@/components/AuthContext';
import { AuthModal } from '@/components/AuthModal';
import { OnboardingModal } from '@/components/OnboardingModal';
import { FirstVisitWelcomeBanner } from '@/components/FirstVisitWelcomeBanner';
import { BRAND } from '@/lib/brand/config';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.url),
  title: {
    default: `${BRAND.name} — ${BRAND.tagline}`,
    template: `%s | ${BRAND.name}`,
  },
  description: BRAND.description,
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
  openGraph: {
    type: 'website',
    siteName: BRAND.name,
    title: `${BRAND.name} — Make Every Exchange Babbal.`,
    description: BRAND.tagline,
    url: BRAND.url,
  },
  twitter: {
    card: 'summary_large_image',
    title: BRAND.name,
    description: BRAND.tagline,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: BRAND.name,
    url: BRAND.url,
    logo: `${BRAND.url}/icon.svg`,
    slogan: BRAND.tagline,
    email: BRAND.supportEmail,
    contactPoint: {
      '@type': 'ContactPoint',
      email: BRAND.supportEmail,
      contactType: 'customer support',
    },
  };

  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: BRAND.name,
    url: BRAND.url,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${BRAND.url}/explore?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <html lang="en" className={`${inter.variable} ${plusJakarta.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#F8F7F4] text-[#0B1120] font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify([orgJsonLd, websiteJsonLd]) }}
        />
        <AnalyticsScripts />
        <AuthProvider>
          <RegionProvider>
            <Navbar />
            <FirstVisitWelcomeBanner />
            <main className="flex-1">{children}</main>
            <Footer />
            <RegionSelectorModal />
            <AuthModal />
            <OnboardingModal />
          </RegionProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
