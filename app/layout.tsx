import type { Metadata } from 'next';
import { Fraunces, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
  weight: ['400', '500'],
});

export const metadata: Metadata = {
  title: "TEJ'S Premium Theater — Design System & Style Guide",
  description:
    "Foundational design system, CSS custom property tokens, typographic scale, button state specifications, seat-tier badges, and 3D architectural seat specimen for TEJ'S single-screen luxury cinema.",
  openGraph: {
    title: "TEJ'S Premium Theater — Design System & Style Guide",
    description:
      "Foundational design system, CSS custom property tokens, typographic scale, button state specifications, seat-tier badges, and 3D architectural seat specimen for TEJ'S single-screen luxury cinema.",
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "TEJ'S Premium Theater — Design System & Style Guide",
    description:
      "Foundational design system, CSS custom property tokens, typographic scale, button state specifications, seat-tier badges, and 3D architectural seat specimen for TEJ'S single-screen luxury cinema.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        {/* General Sans from Fontshare CDN to pair with Fraunces display serif */}
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600,700&display=swap"
        />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
