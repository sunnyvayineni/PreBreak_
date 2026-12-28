'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { SoundButton } from '@/components/Sound';
import { ThemeButton } from '@/components/ThemeButton';
import { account } from '@/lib/api';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about#use', label: 'How to use' },
  { href: '/about', label: 'About' },
  { href: '/dashboard', label: 'Demo' },
];

/** The menu of the public pages. On a phone the links open below it. */
export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => setSignedIn(Boolean(account.current())), []);

  const links = LINKS.filter((l) => !(signedIn && l.label === 'Demo'));
  const current = (href: string) => (pathname === href ? 'page' : undefined);
  return (
    <header className="relative z-10 text-white" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-4 sm:px-8">
        <Link href="/" aria-label="PreBreak, home">
          <Logo onDark />
        </Link>
        <nav aria-label="Main" className="ml-8 hidden gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={current(l.href)}
              className={`rounded-lg px-3 py-2 text-[15px] font-medium hover:bg-white/10 ${current(l.href) ? 'bg-white/[0.14]' : ''}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="on-night ml-auto flex items-center gap-2">
          <span className="hidden gap-2 md:flex">
            <SoundButton />
            <ThemeButton />
          </span>
          {signedIn ? (
            <Link href="/dashboard" className="btn-main marker">
              Open my projects
            </Link>
          ) : (
            <>
              <Link href="/login" className="btn-quiet">
                Sign in
              </Link>
              <Link href="/signup" className="btn-main marker max-md:hidden">
                Create account
              </Link>
            </>
          )}
          <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="site-menu" className="btn-quiet !px-2.5 md:hidden">
            {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
            <span className="sr-only">Menu</span>
          </button>
        </div>
      </div>
      {open && (
        <nav id="site-menu" aria-label="Main" className="panel absolute inset-x-4 top-full p-2 text-ink md:hidden">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              aria-current={current(l.href)}
              className={`block rounded-lg px-4 py-3 text-base font-medium hover:bg-sunken ${current(l.href) ? 'bg-sunken' : ''}`}
            >
              {l.label}
            </Link>
          ))}
          <div className="mt-2 flex items-center gap-2 border-t border-line px-2 pb-1 pt-3">
            {!signedIn && (
              <Link href="/signup" className="btn-main flex-1">
                Create account
              </Link>
            )}
            <SoundButton />
            <ThemeButton />
          </div>
        </nav>
      )}
    </header>
  );
}
