import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SKP – Connect • Share • Grow',
  description: 'SKP social platform — connect, share and grow.',
  manifest: '/manifest.webmanifest',
  applicationName: 'SKP',
  appleWebApp: { capable: true, title: 'SKP', statusBarStyle: 'default' },
  icons: { icon: '/icon.svg', apple: '/icon.svg' },
};

export const viewport: Viewport = {
  themeColor: '#7C3AED',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#FDF2F8] text-[#1f1235] antialiased">
        <div className="relative mx-auto flex min-h-screen w-full max-w-[480px] flex-col bg-[#FDF2F8] shadow-xl">
          {children}
        </div>
      </body>
    </html>
  );
}
