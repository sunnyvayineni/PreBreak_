import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/red-hat-display/index.css';
import '@fontsource-variable/red-hat-text/index.css';
import '@fontsource-variable/jetbrains-mono/index.css';
import '@xyflow/react/dist/style.css';
import './globals.css';
import { ClickSound } from '@/components/Sound';

export const metadata: Metadata = {
  title: { default: 'PreBreak: know what breaks before you push', template: '%s | PreBreak' },
  description:
    'See every screen, endpoint and test that depends on the code you are about to change. For Java, TypeScript and Python.',
  icons: { icon: '/icon.svg' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

// Runs before the first paint so the page never flashes in the wrong theme
const THEME = `try{var t=localStorage.getItem('prebreak_theme');document.documentElement.dataset.theme=t==='light'?'light':'dark'}catch(e){document.documentElement.dataset.theme='dark'}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME }} />
      </head>
      <body>
        <ClickSound />
        {children}
      </body>
    </html>
  );
}
