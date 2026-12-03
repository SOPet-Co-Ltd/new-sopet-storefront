import type { Metadata, Viewport } from 'next';
import { Google_Sans } from 'next/font/google';
import { ConsentGatedAnalytics } from '@/components/analytics/ConsentGatedAnalytics';
import { AnalyticsProvider } from '@/components/analytics/AnalyticsProvider';
import { CookieConsentBanner } from '@/components/organisms/CookieConsentBanner';
import { ChatWithAdminFloatingButton } from '@/components/molecules/ChatWithAdminFloatingButton/ChatWithAdminFloatingButton';
import { AppProviders } from '@/lib/providers';
import { DEFAULT_SITE_DESCRIPTION, DEFAULT_SITE_NAME } from '@/lib/seo/constants';
import { getSiteConfig } from '@/lib/seo/metadata';
import './globals.css';

const googleSans = Google_Sans({
  variable: '--font-google-sans',
  subsets: ['latin', 'thai'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  preload: true,
  adjustFontFallback: false,
  fallback: ['ui-sans-serif', 'system-ui', 'sans-serif'],
});

export function buildRootMetadata(): Metadata {
  const { baseUrl, siteName } = getSiteConfig();
  const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;

  return {
    metadataBase: new URL(baseUrl),
    title: {
      template: `${siteName} | %s`,
      default: DEFAULT_SITE_NAME,
    },
    description: DEFAULT_SITE_DESCRIPTION,
    openGraph: {
      siteName,
      type: 'website',
      locale: 'th_TH',
    },
    ...(googleVerification ? { verification: { google: googleVerification } } : {}),
  };
}

export const metadata: Metadata = buildRootMetadata();

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={`${googleSans.variable} ${googleSans.className} h-full antialiased`}>
      <head>
        <link rel="dns-prefetch" href="https://pub-2bf64eff3b144315b312782329635c26.r2.dev" />
      </head>
      <body className="flex min-h-dvh flex-col bg-sop-primary-100">
        <ConsentGatedAnalytics />
        <AppProviders>
          <AnalyticsProvider>{children}</AnalyticsProvider>
          <ChatWithAdminFloatingButton />
          <CookieConsentBanner />
        </AppProviders>
      </body>
    </html>
  );
}
