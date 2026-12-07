import React from 'react';
import { ScrollViewStyleReset } from 'expo-router/html';

/**
 * Web-only HTML root shell for Lifeguard Finance PWA.
 * Completely ignored by Android and iOS native builds.
 */
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
        />
        <title>Lifeguard Finance — Protect Your Future.</title>
        <meta
          name="description"
          content="Offline-first, local-first personal financial protection and resilience app."
        />
        <meta name="theme-color" content="#101827" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Lifeguard" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" type="image/png" sizes="64x64" href="/favicon.png?v=2" />
        <link rel="apple-touch-icon" href="/icon.png" />
        <ScrollViewStyleReset />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function () {
                  navigator.serviceWorker.register('/sw.js').catch(function () {});
                });
              }
            `,
          }}
        />
      </head>
      <body style={{ backgroundColor: '#101827' }}>{children}</body>
    </html>
  );
}
