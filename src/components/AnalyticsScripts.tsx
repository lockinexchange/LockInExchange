'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';

const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || 'GTM-KQKG2C3T';
const GA4_ID = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID || 'G-MN8QWGRQ43';

const PRIVATE_PREFIXES = ['/admin', '/guest/manage'];

export function AnalyticsScripts() {
  const pathname = usePathname();
  const isPrivateRoute = PRIVATE_PREFIXES.some((prefix) => pathname?.startsWith(prefix));

  // Never load marketing/analytics tags on admin or private guest-token management pages
  if (isPrivateRoute) {
    return null;
  }

  return (
    <>
      {/* Google Tag Manager (GTM-KQKG2C3T) */}
      {GTM_ID && (
        <>
          <Script
            id="gtm-script"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
                new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
                j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
                'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
                })(window,document,'script','dataLayer','${GTM_ID}');
              `,
            }}
          />
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
            />
          </noscript>
        </>
      )}

      {/* Google Analytics 4 (G-MN8QWGRQ43) — Scrubbed page_location (no query tokens/PII) */}
      {GA4_ID && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`}
            strategy="afterInteractive"
          />
          <Script
            id="ga4-config"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                window.gtag = gtag;
                gtag('js', new Date());
                gtag('config', '${GA4_ID}', {
                  page_location: window.location.origin + window.location.pathname,
                  anonymize_ip: true
                });
              `,
            }}
          />
        </>
      )}
    </>
  );
}
