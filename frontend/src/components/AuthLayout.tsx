import React from 'react';
import Link from 'next/link';
import { Logo } from '@/components/Logo';

/** Sign-in pages: the form, and on wide screens the emblem beside it. */
export const AuthLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen lg:grid lg:grid-cols-2">
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-7 px-4 py-12">
      <Link href="/" className="w-fit text-ink">
        <Logo />
      </Link>
      {children}
    </main>
    <aside aria-label="About PreBreak" className="hidden flex-col items-center justify-center gap-8 bg-[#18243a] p-12 text-center lg:flex">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/emblem.webp" alt="" width={400} height={400} className="emblem" />
      <p className="max-w-xs font-display [text-wrap:balance] text-2xl font-bold leading-snug text-white">Know what breaks before you push</p>
    </aside>
  </div>
);
