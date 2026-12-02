import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  metadataBase: new URL('https://lockinexchange.com'),
  title: {
    default: 'LOCK IN EXCHANGE — Have Something. Need Something. Lock In an Exchange.',
    template: '%s | LOCK IN EXCHANGE',
  },
  description:
    'A global, cashless barter-first exchange ecosystem. Exchange products, services, skills, equipment, and property without cash.',
  openGraph: {
    type: 'website',
    siteName: 'LOCK IN EXCHANGE',
    title: 'LOCK IN EXCHANGE — Global Barter & Exchange Ecosystem',
    description: 'Exchange value, not money. List something to exchange in seconds.',
    url: 'https://lockinexchange.com',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LOCK IN EXCHANGE',
    description: 'Have Something. Need Something. Lock In an Exchange.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'LOCK IN EXCHANGE',
    alternateName: 'EX',
    url: 'https://lockinexchange.com',
    slogan: 'Have Something. Need Something. Lock In an Exchange.',
  };

  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
