import React from 'react';
import Link from 'next/link';
import { Database, GitPullRequest, PlugZap, Zap } from 'lucide-react';
import { HeroMap } from '@/components/HeroMap';
import { Logo } from '@/components/Logo';
import { ReviewExample } from '@/components/ReviewExample';
import { SoundButton } from '@/components/Sound';
import { ThemeButton } from '@/components/ThemeButton';

const CHECKS = [
  {
    icon: Zap,
    question: 'What uses this function?',
    answer: 'Pick a class, function or endpoint. You see everything that leads to it, up to the button a customer clicks.',
    href: '/dashboard/impact',
    action: 'Check a component',
  },
  {
    icon: GitPullRequest,
    question: 'Can I merge this pull request?',
    answer: 'Paste the diff or its GitHub link. You see the lines that no longer fit and the tests worth running.',
    href: '/dashboard/review',
    action: 'Review a change',
  },
  {
    icon: PlugZap,
    question: 'Will our apps survive the new API?',
    answer: 'Compare two versions field by field: what was removed, renamed or made required, and who calls it.',
    href: '/dashboard/api',
    action: 'Compare versions',
  },
  {
    icon: Database,
    question: 'Is this migration safe to run?',
    answer: 'Find deleted data, locked tables and columns your code still reads, before the SQL reaches a database.',
    href: '/dashboard/database',
    action: 'Check some SQL',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* The petrol band ends halfway down the example, which stands on the edge of it */}
      <div className="bg-night text-[#C4D6D9]">
        <header className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-4 sm:px-8">
          <Logo className="text-white" />
          <nav aria-label="Main" className="ml-4 hidden gap-6 text-[15px] text-white sm:flex">
            <Link href="/dashboard" className="hover:underline hover:underline-offset-4">
              Demo
            </Link>
            <Link href="/about" className="hover:underline hover:underline-offset-4">
              About
            </Link>
          </nav>
          <div className="on-night ml-auto flex items-center gap-2">
            <SoundButton />
            <ThemeButton />
            <Link href="/login" className="btn-quiet">
              Sign in
            </Link>
          </div>
        </header>
      </div>

      <main>
        <section className="relative">
          <div aria-hidden className="absolute inset-x-0 top-0 h-[calc(100%-9rem)] bg-night lg:h-[calc(100%-5rem)]" />
          <div className="relative mx-auto grid max-w-6xl items-end gap-x-14 gap-y-10 px-4 pb-4 pt-12 sm:px-8 sm:pt-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="text-[#C4D6D9] lg:pb-20">
              <h1 className="text-[clamp(2.6rem,5.4vw,4rem)] font-bold leading-[1.03] !text-white">Know what breaks before you push</h1>
              <p className="mt-5 max-w-md text-lg leading-relaxed">
                You edit one function, and something three folders away stops working. PreBreak reads your code and shows you that line
                first.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/dashboard" className="btn-main marker !px-5 !py-3 !text-base hover:!bg-[#FFE36B]">
                  Try the demo
                </Link>
                <span className="on-night">
                  <Link href="/signup" className="btn-quiet !px-5 !py-3 !text-base">
                    Use your own code
                  </Link>
                </span>
              </div>
              <p className="mt-4 text-sm">The demo needs no account.</p>
            </div>
            <ReviewExample />
          </div>
        </section>

        <section>
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-8 sm:py-20">
            <h2 className="text-3xl font-bold">Follow a change through a whole shop</h2>
            <p className="mt-3 max-w-xl">
              This is the demo project. The highlighted part is the one you change, and everything it touches is to the right of it. Select
              another one.
            </p>
            <HeroMap />
          </div>
        </section>

        <section className="border-y border-line bg-sheet">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-8 sm:py-20">
            <h2 className="text-3xl font-bold">Before a change, people ask</h2>
            <ul className="mt-9 grid gap-x-14 gap-y-10 md:grid-cols-2">
              {CHECKS.map(({ icon: Icon, ...c }) => (
                <li key={c.question} className="flex gap-4">
                  <Icon className="mt-0.5 h-6 w-6 shrink-0 text-accent" strokeWidth={1.75} aria-hidden />
                  <div>
                    <h3 className="text-xl font-bold leading-snug">{c.question}</h3>
                    <p className="mt-1.5 max-w-md">{c.answer}</p>
                    <Link href={c.href} className="link mt-2 inline-block">
                      {c.action}
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section>
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
            <div className="max-w-md space-y-4">
              <h2 className="text-3xl font-bold">It also runs without the website</h2>
              <p>
                Run the same check in your terminal, or on every pull request with GitHub Actions. When a change breaks something, the build
                fails and tells you the line.
              </p>
              <p>
                It reads Java with Spring, TypeScript and JavaScript with React, Next.js and Express, and Python with FastAPI and Flask.
              </p>
            </div>
            <pre
              tabIndex={0}
              aria-label="Example report in the terminal"
              className="overflow-x-auto rounded-xl bg-night p-6 font-mono text-[13px] leading-relaxed text-[#E4E5E7]"
            >
              <span className="text-[#A3A7AE]">$ python cli.py --base origin/main</span>
              {`

Breaking changes
Impact risk 85/100

`}
              <span className="text-[#FF8F86]">{'OrderController.java:33 uses getOrderById,\nwhich does not match its new signature'}</span>
              {`

Endpoints affected  GET  /api/v1/orders/{orderId}
                    POST /api/v1/orders/checkout
Screens affected    CheckoutButton
Tests to run        OrderServiceTest`}
            </pre>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-8 sm:py-20">
            <h2 className="text-3xl font-bold">Where it can be wrong</h2>
            <p className="mt-3 max-w-2xl">
              PreBreak reads code and never runs it. It cannot see calls made through reflection, dynamic imports or another repository. If
              it finds nothing, that is a good sign and not a promise, so keep your tests.{' '}
              <Link href="/about" className="link">
                How it works
              </Link>
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm sm:px-8">
          <span className="text-faint">PreBreak, open source under the MIT license</span>
          <Link href="/about" className="link">
            About and how to use
          </Link>
        </div>
      </footer>
    </div>
  );
}
