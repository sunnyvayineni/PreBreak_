import React from 'react';
import Link from 'next/link';
import { HeroMap } from '@/components/HeroMap';
import { Logo } from '@/components/Logo';
import { ThemeButton } from '@/components/ThemeButton';

const CHECKS = [
  {
    question: 'What uses this function?',
    answer: 'Pick any class, function or endpoint and follow every path that leads to it, up to the button a customer clicks.',
    href: '/dashboard/impact',
    action: 'Check one component',
  },
  {
    question: 'Is this pull request safe to merge?',
    answer: 'Paste a diff or a GitHub link. You get the lines that no longer fit, the clients that would fail and the tests to run.',
    href: '/dashboard/review',
    action: 'Review a change',
  },
  {
    question: 'Will this new version break our apps?',
    answer: 'Compare two versions of an API, field by field: what was removed, renamed or made required, and who calls it.',
    href: '/dashboard/api',
    action: 'Compare an API',
  },
  {
    question: 'Can I run this migration?',
    answer: 'Find deleted data, locked tables and columns your code still reads, before the SQL reaches a database.',
    href: '/dashboard/database',
    action: 'Check some SQL',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <Logo className="text-ink" />
        <div className="flex items-center gap-2">
          <Link href="/about" className="link hidden px-2 text-sm sm:inline">
            About
          </Link>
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
        <section className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-8 sm:pt-16">
          <h1 className="text-[clamp(2.6rem,8.2vw,7rem)] font-extrabold leading-[0.95] tracking-[-0.03em] [font-stretch:122%]">
            Know what breaks before you push
          </h1>
          <div className="mt-7 flex flex-wrap items-end justify-between gap-x-16 gap-y-6">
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
            <h2 className="max-w-xl text-3xl font-bold">Four questions to ask before a change</h2>
            <dl className="mt-10 grid gap-x-16 gap-y-10 md:grid-cols-2">
              {CHECKS.map((c) => (
                <div key={c.question} className="max-w-md">
                  <dt className="text-lg font-bold text-ink">{c.question}</dt>
                  <dd className="mt-1.5">
                    {c.answer}{' '}
                    <Link href={c.href} className="link whitespace-nowrap">
                      {c.action}
                    </Link>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-8 sm:py-20 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="text-3xl font-bold">Let every pull request check itself</h2>
            <p className="mt-4 max-w-md">
              The same review runs from your terminal and in GitHub Actions. It fails the build when a change breaks something,
              and says exactly where.
            </p>
            <p className="mt-4 max-w-md">
              Works with Java and Spring, TypeScript and JavaScript with React, Next.js and Express, and Python with FastAPI and
              Flask.
            </p>
          </div>
          <pre tabIndex={0} aria-label="Example report in the terminal" className="overflow-x-auto rounded-xl bg-night p-5 font-mono text-[13px] leading-relaxed text-slate-200">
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
            <h2 className="text-3xl font-bold">What it can and cannot see</h2>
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
