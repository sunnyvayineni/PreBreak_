'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BookOpen, LogOut, Menu, RefreshCw, Settings, X } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { NAV } from '@/components/nav';
import { Search } from '@/components/Search';
import { SoundButton } from '@/components/Sound';
import { ThemeButton } from '@/components/ThemeButton';
import { account } from '@/lib/api';
import { DEMO, useProject } from '@/lib/project';

const NavLinks: React.FC = () => {
  const pathname = usePathname();
  const item = (href: string) =>
    `flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] ${
      pathname === href ? 'marker font-semibold' : 'text-[#C4D6D9] hover:bg-white/10 hover:text-white'
    }`;
  return (
    <nav aria-label="Main" className="flex flex-1 flex-col gap-6 overflow-y-auto">
      {NAV.map((group) => (
        <div key={group.title ?? 'home'}>
          {group.title && <div className="mb-1 px-3 text-sm text-[#9DB7BC]">{group.title}</div>}
          <ul className="space-y-0.5">
            {group.items.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link href={href} aria-current={pathname === href ? 'page' : undefined} className={item(href)}>
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="mt-auto space-y-0.5">
        <Link href="/about" className={item('/about')}>
          <BookOpen className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden />
          About and how to use
        </Link>
        <Link
          href="/dashboard/settings"
          aria-current={pathname === '/dashboard/settings' ? 'page' : undefined}
          className={item('/dashboard/settings')}
        >
          <Settings className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden />
          Settings
        </Link>
      </div>
    </nav>
  );
};

const ProjectPicker: React.FC = () => {
  const { project, projects, open } = useProject();
  const router = useRouter();
  return (
    <select
      aria-label="Open project"
      value={project.slug}
      onChange={(e) => (e.target.value === '+' ? router.push('/dashboard/projects') : open(e.target.value))}
      className="input min-w-0 max-w-[15rem] flex-1 !py-2 font-semibold sm:flex-none"
    >
      {projects.map((p) => (
        <option key={p.slug} value={p.slug}>
          {p.name}
        </option>
      ))}
      {!projects.some((p) => p.slug === project.slug) && project.slug !== DEMO.slug && <option value={project.slug}>{project.name}</option>}
      <option value={DEMO.slug}>{DEMO.name}</option>
      <option value="+">Add or manage projects…</option>
    </select>
  );
};

export function Shell({ children }: { children: React.ReactNode }) {
  const { user, rescan, loading } = useProject();
  const pathname = usePathname();
  const router = useRouter();
  const drawer = useRef<HTMLDialogElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  useEffect(() => drawer.current?.close(), [pathname]);

  return (
    <div className="min-h-screen lg:flex">
      <a href="#content" className="btn-main sr-only z-50 focus:not-sr-only focus:fixed focus:left-4 focus:top-3">
        Skip to content
      </a>
      <aside aria-label="Sidebar" className="no-print sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-7 bg-night p-3 lg:flex">
        <Link href="/" className="px-3 pt-2 text-white">
          <Logo />
        </Link>
        <NavLinks />
      </aside>

      <dialog
        ref={drawer}
        aria-label="Menu"
        onClick={(e) => e.target === drawer.current && drawer.current.close()}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-night p-0 text-white"
      >
        <div className="flex h-full flex-col gap-7 p-4">
          <div className="flex items-center justify-between px-2 pt-1">
            <Logo />
            <button onClick={() => drawer.current?.close()} aria-label="Close menu" className="rounded-lg p-2 hover:bg-white/10">
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          <NavLinks />
          <div className="on-night flex gap-2 px-2 pb-2 sm:hidden">
            <SoundButton />
            <ThemeButton />
          </div>
        </div>
      </dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-sheet px-4 py-2.5 sm:px-8">
          <button onClick={() => drawer.current?.showModal()} aria-label="Open menu" className="btn-quiet !px-2.5 lg:hidden">
            <Menu className="h-4 w-4" aria-hidden />
          </button>
          <ProjectPicker />
          <button
            onClick={rescan}
            disabled={loading}
            title="Scan this project again"
            aria-label="Scan this project again"
            className="btn-quiet hidden !px-2.5 sm:inline-flex"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden />
          </button>
          <div className="ml-auto flex items-center gap-2">
            <Search />
            <span className="hidden gap-2 sm:flex">
              <SoundButton />
              <ThemeButton />
            </span>
            {mounted &&
              (user ? (
                <button
                  onClick={() => {
                    account.signOut();
                    router.push('/login');
                  }}
                  title={`Signed in as ${user.name}`}
                  className="btn-quiet !px-2.5"
                >
                  <LogOut className="h-4 w-4" aria-hidden />
                  <span className="sr-only sm:not-sr-only">Sign out</span>
                </button>
              ) : (
                <Link href="/login" className="btn-main">
                  Sign in
                </Link>
              ))}
          </div>
        </header>
        <main id="content" className="flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
