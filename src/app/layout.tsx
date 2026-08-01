import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';

import { THEME_INIT_SCRIPT } from '@/components/app-shell';

import './globals.css';

/**
 * One typeface, loaded self-hosted by `next/font`, exposed to Tailwind as
 * `--font-inter` (consumed by `--font-sans` in `globals.css`).
 */
const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
  // Tabular numerals are switched on in CSS via `font-variant-numeric`, so we
  // do not need a separate numeric face.
});

export const metadata: Metadata = {
  metadataBase: new URL('https://handover.vercel.app'),
  title: {
    default: 'Handover — know what your business is worth to a buyer',
    template: '%s · Handover',
  },
  description:
    'Handover interviews you about your business, scores how ready it is to sell, and writes the documents a buyer will ask for.',
  applicationName: 'Handover',
  openGraph: {
    type: 'website',
    siteName: 'Handover',
    title: 'Handover — know what your business is worth to a buyer',
    description:
      'An exit-readiness assessment and buyer-ready operating playbook for owners of established small businesses.',
  },
  robots: {
    index: true,
    follow: true,
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f5f1' },
    { media: '(prefers-color-scheme: dark)', color: '#14120f' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        {/*
          Applies a pinned light/dark choice before first paint so a dark-mode
          user never sees a flash of the light palette. It only reads
          localStorage and sets one attribute.
        */}
        <script
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body className="min-h-dvh bg-canvas font-sans text-ink antialiased">
        {/*
          APP SHELL SLOT.
          The root layout stays deliberately thin: it owns the document, the
          font, and the theme, and nothing else. Route-group layouts wrap their
          own children in `AppShell` (authenticated) or `PublicShell` (public,
          demo, share, print) from `@/components/app-shell`, because only they
          know the organization, the membership, and the disclosure context.
        */}
        {children}
      </body>
    </html>
  );
}
