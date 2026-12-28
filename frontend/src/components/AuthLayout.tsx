import React from 'react';
import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { ReviewExample } from '@/components/ReviewExample';

/** Sign-in pages: the form, and on wide screens an example of what PreBreak does. */
export const AuthLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-7 px-4 py-12">
      <Link href="/" className="w-fit text-ink">
        <Logo />
      </Link>
      {children}
    </main>
    <aside aria-label="Example" className="hidden flex-col justify-center gap-8 scene relative px-10 py-12 lg:flex xl:px-16">
      <p className="max-w-md font-display [text-wrap:balance] text-3xl font-bold leading-tight tracking-tight text-white">
        One edit here, one broken line there. See it before your users do.
      </p>
      <ReviewExample />
    </aside>
  </div>
);
