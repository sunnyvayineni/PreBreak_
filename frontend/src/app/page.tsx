import React from 'react';
import Link from 'next/link';
import { HeroMap } from '@/components/HeroMap';
import { Logo } from '@/components/Logo';
import { SoundButton } from '@/components/Sound';
import { ThemeButton } from '@/components/ThemeButton';

const CHECKS = [
  {
    question: 'What uses this function?',
    answer: 'Pick a class, function or endpoint. You see everything that leads to it, up to the button a customer clicks.',
    href: '/dashboard/impact',
    action: 'Check a component',
  },
  {
    question: 'Can I merge this pull request?',
    answer: 'Paste the diff or its GitHub link. You see the lines that no longer fit and the tests worth running.',
    href: '/dashboard/review',
    action: 'Review a change',
  },
  {
    question: 'Will our apps survive the new API?',
    answer: 'Compare two versions field by field: what was removed, renamed or made required, and who calls it.',
    href: '/dashboard/api',
    action: 'Compare versions',
  },
  {
    question: 'Is this migration safe to run?',
    answer: 'Find deleted data, locked tables and columns your code still reads, before the SQL reaches a database.',
    href: '/dashboard/database',
    action: 'Check some SQL',
  },
];

const Line: React.FC<{ n: number; children: React.ReactNode; kind?: 'old' | 'new' | 'bad' }> = ({ n, children, kind }) => (
  <span className={`flex ${kind === 'old' ? 'text-body' : ''} ${kind === 'bad' ? 'bg-crack/[0.07]' : ''}`}>
    <span aria-hidden className="w-11 shrink-0 select-none pr-4 text-right text-faint">
      {n}
    </span>
    <span aria-hidden className="w-4 shrink-0 select-none text-faint">
      {kind === 'old' ? '-' : kind === 'new' ? '+' : ''}
    </span>
    <span className="whitespace-pre pr-5">{children}</span>
  </span>
);

/** A real review of the demo shop: the edit in one file, and the line it breaks in another. */
const Marked = () => (
  <figure className="min-w-0 border border-line bg-sheet">
    <div role="region" tabIndex={0} aria-label="Example: a change and the line it breaks" className="overflow-x-auto py-4 font-mono text-[13px] leading-7 text-ink">
      <p className="px-5 pb-1 font-sans text-sm text-faint">You change OrderService.java</p>
      <Line n={62} kind="old">
        public Order getOrderById(Long orderId) {'{'}
      </Line>
      <Line n={62} kind="new">
        public Order getOrderById(Long orderId<mark className="marker px-0.5">, Long userId</mark>) {'{'}
      </Line>
      <Line n={63}>{'    return orderRepository.findById(orderId).orElse(null);'}</Line>
      <p className="mt-4 border-t border-line px-5 pb-1 pt-4 font-sans text-sm text-faint">This breaks in OrderController.java</p>
      <Line n={32}>public ResponseEntity&lt;Order&gt; getOrder(@PathVariable Long orderId) {'{'}</Line>
      <Line n={33} kind="bad">
        {'    Order order = '}
        <span className="squiggle">orderService.getOrderById(orderId)</span>;
      </Line>
    </div>
    <figcaption className="border-t border-line px-5 py-3.5 text-sm">
      Line 33 still passes one value where two are needed now. Two endpoints and the checkout button are affected, and{' '}
      <span className="whitespace-nowrap">OrderServiceTest</span> covers the change.
    </figcaption>
  </figure>
);

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3 sm:px-8">
          <Logo className="text-ink" />
          <nav aria-label="Main" className="ml-4 hidden gap-6 text-sm sm:flex">
            <Link href="/dashboard" className="text-ink hover:underline">
              Demo
            </Link>
            <Link href="/about" className="text-ink hover:underline">
              About
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <SoundButton />
            <ThemeButton />
            <Link href="/login" className="btn-quiet ml-2">
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-x-14 gap-y-10 px-4 py-12 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <h1 className="text-[clamp(2.5rem,5.2vw,3.75rem)] font-bold leading-[1.04]">Know what breaks before you push</h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed">
              You edit one function, and something three folders away stops working. PreBreak reads your code and shows you that line
              first.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/dashboard" className="btn-main !px-5 !py-3 !text-base">
                Try the demo
              </Link>
              <Link href="/signup" className="link">
                Use your own code
              </Link>
            </div>
            <p className="mt-4 text-sm text-faint">The demo needs no account.</p>
          </div>
          <Marked />
        </section>

        <section className="border-t border-line">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-8 sm:py-20">
            <h2 className="text-3xl font-bold">Follow a change through a whole shop</h2>
            <p className="mt-3 max-w-xl">
              This is the demo project. The highlighted part is the one you change, and everything it touches is to the right of it. Select
              another one.
            </p>
            <HeroMap />
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-8 sm:py-20">
            <h2 className="text-3xl font-bold">Before a change, people ask</h2>
            <ul className="mt-8 border-t border-ink">
              {CHECKS.map((c) => (
                <li key={c.question} className="grid gap-x-10 gap-y-1.5 border-b border-line py-5 md:grid-cols-[17rem_1fr_9rem]">
                  <h3 className="text-lg font-bold leading-snug">{c.question}</h3>
                  <p className="max-w-xl">{c.answer}</p>
                  <Link href={c.href} className="link w-fit self-start md:justify-self-end">
                    {c.action}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
            <div className="max-w-md space-y-4">
              <h2 className="text-3xl font-bold">It also runs without the website</h2>
              <p>
                Run the same check in your terminal, or on every pull request with GitHub Actions. When a change breaks something, the
                build fails and tells you the line.
              </p>
              <p>It reads Java with Spring, TypeScript and JavaScript with React, Next.js and Express, and Python with FastAPI and Flask.</p>
            </div>
            <pre tabIndex={0} aria-label="Example report in the terminal" className="overflow-x-auto bg-night p-6 font-mono text-[13px] leading-relaxed text-[#E4E5E7]">
              <span className="text-[#A3A7AE]">$ python cli.py --base origin/main</span>
              {`

Breaking changes
Impact risk 85/100

`}
              <span className="text-[#FF8F86]">OrderController.java:33 uses getOrderById,
which does not match its new signature</span>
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
              PreBreak reads code and never runs it. It cannot see calls made through reflection, dynamic imports or another repository. If it
              finds nothing, that is a good sign and not a promise, so keep your tests.{' '}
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
