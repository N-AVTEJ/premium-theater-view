import type { Metadata } from 'next';
import './globals.css';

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
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400..700&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600,700&display=swap"
        />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
