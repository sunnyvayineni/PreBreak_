import React from 'react';
import Link from 'next/link';
import { Logo } from '@/components/Logo';

/** The narrow column used by all sign-in pages */
export const AuthLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen">
    <header className="border-b border-line px-4 py-3.5 sm:px-8">
      <Link href="/" className="text-ink">
        <Logo />
      </Link>
    </header>
    <main className="mx-auto flex w-full max-w-sm flex-col gap-7 px-4 py-12 sm:py-20">{children}</main>
  </div>
);
