import React from 'react';
import Link from 'next/link';
import { Database, GitPullRequest, PlugZap, Zap } from 'lucide-react';
import { HeroMap } from '@/components/HeroMap';
import { Logo } from '@/components/Logo';
import { SoundButton } from '@/components/Sound';
import { ThemeButton } from '@/components/ThemeButton';

const CHECKS = [
  {
    icon: Zap,
    question: 'What uses this function?',
    answer: 'Pick any class, function or endpoint and follow every path that leads to it, up to the button a customer clicks.',
    href: '/dashboard/impact',
    action: 'Check one component',
  },
  {
    icon: GitPullRequest,
    question: 'Is this pull request safe to merge?',
    answer: 'Paste a diff or a GitHub link. You get the lines that no longer fit, the clients that would fail and the tests to run.',
    href: '/dashboard/review',
    action: 'Review a change',
  },
  {
    icon: PlugZap,
    question: 'Will this new version break our apps?',
    answer: 'Compare two versions of an API, field by field: what was removed, renamed or made required, and who calls it.',
    href: '/dashboard/api',
    action: 'Compare an API',
  },
  {
    icon: Database,
    question: 'Can I run this migration?',
    answer: 'Find deleted data, locked tables and columns your code still reads, before the SQL reaches a database.',
    href: '/dashboard/database',
    action: 'Check some SQL',
  },
];

/** The crack from the emblem, running down behind the headline into the map. */
const Strike = () => (
  <svg aria-hidden viewBox="0 0 300 480" className="pointer-events-none absolute right-0 top-0 hidden h-[32rem] xl:block">
    <defs>
      <linearGradient id="strike" x1="0.8" y1="0" x2="0.3" y2="1">
        <stop stopColor="rgb(var(--spark))" />
        <stop offset="1" stopColor="rgb(var(--accent))" />
      </linearGradient>
    </defs>
    <path pathLength={1} className="crack-line" stroke="url(#strike)" strokeWidth={7} strokeLinejoin="miter" d="M236 0 168 128 214 140 120 262 170 274 96 480" />
    <path pathLength={1} className="crack-line" stroke="url(#strike)" strokeWidth={2.5} style={{ animationDelay: '280ms' }} d="M214 140 262 176 246 214 288 250M120 262 78 284 86 312M170 274 214 316 200 352" />
  </svg>
);

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <Logo className="text-ink" />
        <div className="flex items-center gap-2">
          <Link href="/about" className="link hidden px-2 text-sm sm:inline">
            About
          </Link>
          <SoundButton />
          <ThemeButton />
          <Link href="/login" className="btn-quiet">
            Sign in
          </Link>
          <Link href="/signup" className="btn-main hidden sm:inline-flex">
            Create account
          </Link>
        </div>
      </header>

      <main>
        <section className="relative mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-8 sm:pt-16">
          <Strike />
          <h1 className="relative max-w-5xl text-[clamp(2.7rem,7.2vw,6.2rem)] font-extrabold leading-[0.98] !tracking-[-0.035em]">
            Know what breaks before you push
          </h1>
          <div className="relative mt-7 flex flex-wrap items-end gap-x-12 gap-y-6">
            <p className="max-w-xl text-lg">
              Change one function and something far away stops working. PreBreak reads your code and shows every screen, endpoint and
              test that depends on the part you are about to touch.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/dashboard" className="btn-main !px-5 !py-3 !text-base">
                Try it on the demo
              </Link>
              <Link href="/signup" className="btn-quiet !px-5 !py-3 !text-base">
                Use your own code
              </Link>
            </div>
          </div>
          <HeroMap />
        </section>

        <section className="border-y border-line bg-sheet">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-20">
            <h2 className="max-w-xl text-3xl font-bold sm:text-4xl">Four questions to ask before a change</h2>
            <ul className="mt-10 grid gap-4 md:grid-cols-2">
              {CHECKS.map(({ icon: Icon, ...c }) => (
                <li key={c.question} className="flex gap-5 rounded-2xl border border-line bg-page p-6">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-accent/[0.12] text-accent">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-xl font-bold">{c.question}</h3>
                    <div className="mt-2">
                      {c.answer}
                      <Link href={c.href} className="link mt-3 block w-fit">
                        {c.action}
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-8 sm:py-20 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="text-3xl font-bold sm:text-4xl">Let every pull request check itself</h2>
            <p className="mt-4 max-w-md">
              The same review runs from your terminal and in GitHub Actions. It fails the build when a change breaks something,
              and says exactly where.
            </p>
            <p className="mt-4 max-w-md">
              Works with Java and Spring, TypeScript and JavaScript with React, Next.js and Express, and Python with FastAPI and
              Flask.
            </p>
          </div>
          <pre tabIndex={0} aria-label="Example report in the terminal" className="overflow-x-auto rounded-2xl border border-line bg-night p-6 font-mono text-[13px] leading-relaxed text-slate-200">
            <span className="text-slate-400">$ python cli.py --base origin/main</span>
            {`

Breaking changes
Impact risk 85/100

`}
            <span className="text-[#FF7C8E]">OrderController.java:33 uses getOrderById,
which does not match its new signature</span>
            {`

Endpoints affected  GET  /api/v1/orders/{orderId}
                    POST /api/v1/orders/checkout
Screens affected    CheckoutButton
Tests to run        OrderServiceTest`}
          </pre>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-8">
            <h2 className="text-3xl font-bold sm:text-4xl">What it can and cannot see</h2>
            <div className="mt-6 grid gap-8 md:grid-cols-2 md:gap-16">
              <p className="max-w-md">
                Your code is read, never run. Results come from the code itself and not from a language model, so the same change
                always gives the same answer. Only your account can open the projects you import.
              </p>
              <p className="max-w-md">
                Calls made through reflection, dynamic imports or other repositories stay invisible. “Nothing found” is a strong
                hint and not a promise, so keep running your tests.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line px-4 py-8 text-sm text-faint sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <span>PreBreak, open source under the MIT license</span>
          <span className="flex gap-5">
            <Link href="/about" className="link">
              About and how to use
            </Link>
            <Link href="/dashboard" className="link">
              Open the demo
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
