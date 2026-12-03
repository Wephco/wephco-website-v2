import type { Metadata, Viewport } from 'next';
import { Manrope, Outfit } from 'next/font/google';
import Script from 'next/script';
import './globals.css';

// Variable fonts, self-hosted by Next.js. This replaces a render-blocking Google Fonts
// @import in globals.css that downloaded four families (two of them unused).
const outfit = Outfit({
  variable: '--font-outfit-loaded',
  subsets: ['latin'],
  display: 'swap',
});

const manrope = Manrope({
  variable: '--font-manrope-loaded',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Wephco - Buy, Sell Luxury Homes',
  description: 'Your Gateway to Prime Global Real Estate',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Colours the browser toolbar on phones to match the site
  themeColor: '#011a11',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${outfit.variable} ${manrope.variable}`}>
      <head>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=AW-18517341176"
          strategy="beforeInteractive"
        />
        <Script id="google-ads-gtag" strategy="beforeInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'AW-18517341176');
          `}
        </Script>
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
