import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { SoundButton } from '@/components/Sound';
import { ThemeButton } from '@/components/ThemeButton';

export const metadata: Metadata = {
  title: 'About',
  description: 'What PreBreak is for, how to use it step by step, and how it finds what a change will break.',
};

const SECTIONS = [
  { id: 'purpose', title: 'What it is for' },
  { id: 'use', title: 'How to use it' },
  { id: 'pages', title: 'Which page to open' },
  { id: 'how', title: 'How it works' },
  { id: 'words', title: 'Words you will see' },
  { id: 'limits', title: 'What it cannot see' },
  { id: 'privacy', title: 'Your code and privacy' },
];

const STEPS = [
  {
    title: 'Look around the demo',
    text: 'A small online shop called ShopSphere is already loaded. You do not need an account to try every page on it.',
    href: '/dashboard',
    action: 'Open the demo',
  },
  {
    title: 'Import your own code',
    text: 'Sign in, then upload a ZIP or paste the address of a GitHub repository. PreBreak scans it and opens the overview.',
    href: '/dashboard/projects',
    action: 'Add a project',
  },
  {
    title: 'Say what you want to change',
    text: 'Pick a function or class, paste a pull request or some SQL, or upload a new API version.',
    href: '/dashboard/impact',
    action: 'Pick a component',
  },
  {
    title: 'Read what can break',
    text: 'You get a risk from 0 to 100, then the screens, the endpoints and the code that depend on it. Select a file to open it on the right line.',
  },
  {
    title: 'Fix it, then run the listed tests',
    text: 'Under “Tests to run” you see which of your tests reach the changed code. Run those first, then push.',
  },
];

const PAGES = [
  { want: 'I want to change one function or class', name: 'One component', href: '/dashboard/impact' },
  { want: 'I have a pull request or a diff', name: 'Pull request or diff', href: '/dashboard/review' },
  { want: 'I am releasing a new version of an API', name: 'New API version', href: '/dashboard/api' },
  { want: 'I am about to run SQL that changes the database', name: 'Database migration', href: '/dashboard/database' },
  { want: 'I am new to this code and want to see how it fits together', name: 'Map', href: '/dashboard/map' },
  { want: 'I want to find leaked keys, slow queries and untested code', name: 'Code and problems', href: '/dashboard/code' },
  { want: 'I want to ask in my own words', name: 'Ask a question', href: '/dashboard/ask' },
];

// A real path through the demo shop
const CHAIN = [
  { name: 'Order', role: 'The data. You change this.' },
  { name: 'OrderService', role: 'The rules for orders' },
  { name: 'OrderController', role: 'Receives the requests' },
  { name: 'POST /orders/checkout', role: 'The address the website calls' },
  { name: 'CheckoutButton', role: 'What the customer clicks' },
];

const STAGES = [
  {
    title: 'It reads',
    text: 'PreBreak goes through every file and notes the classes, functions, endpoints, screens and tests in it. The code is never run.',
  },
  { title: 'It connects', text: 'It works out which part uses which, and stores that as a map of your whole project.' },
  {
    title: 'It follows',
    text: 'You choose what to change. PreBreak walks the map backwards from there, to everything that depends on it.',
  },
  { title: 'It reports', text: 'It rates the risk and lists what can break, and which tests cover it.' },
];

const WORDS = [
  { word: 'Component', meaning: 'Any named part of the code, such as a class, a function, a screen or an endpoint.' },
  { word: 'Endpoint', meaning: 'An address on a server that a website or app calls, for example to place an order.' },
  { word: 'Depends on', meaning: 'If A uses B, then A depends on B. Changing B can break A.' },
  { word: 'Diff', meaning: 'The list of lines that were added and removed in a change.' },
  { word: 'Pull request', meaning: 'A change someone proposes on GitHub, before it becomes part of the project.' },
  { word: 'Migration', meaning: 'SQL that changes the structure of a database, such as removing a column.' },
];

const Section: React.FC<{ index: number; children: React.ReactNode }> = ({ index, children }) => (
  <section id={SECTIONS[index].id} aria-labelledby={`${SECTIONS[index].id}-title`} className="scroll-mt-8">
    <h2 id={`${SECTIONS[index].id}-title`} className="text-2xl font-bold sm:text-3xl">
      {SECTIONS[index].title}
    </h2>
    {children}
  </section>
);

export default function AboutPage() {
  return (
    <div className="min-h-screen">
      <div className="bg-night text-[#C4D6D9]">
        <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <Link href="/" className="text-white">
            <Logo />
          </Link>
          <div className="on-night flex items-center gap-2">
            <SoundButton />
            <ThemeButton />
            <Link href="/dashboard" className="btn-quiet max-sm:hidden">
              Open the demo
            </Link>
          </div>
        </header>
      </div>

      <main>
        <div className="bg-night text-[#C4D6D9]">
          <div className="mx-auto max-w-6xl px-4 pb-14 pt-10 sm:px-8 sm:pb-20 sm:pt-16">
            <h1 className="max-w-3xl text-[clamp(2.3rem,4.8vw,3.5rem)] font-bold leading-[1.05] !text-white">
              See what a change will break before you make it
            </h1>
            <p className="mt-5 max-w-2xl text-lg">
              PreBreak reads the code of a project and shows what depends on what. This page explains why that helps, how to use it and what
              happens behind the screen.
            </p>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-8">
          <div className="mt-12 gap-16 lg:grid lg:grid-cols-[12rem_minmax(0,1fr)]">
            <nav aria-label="On this page" className="mb-12 lg:sticky lg:top-8 lg:mb-0 lg:self-start">
              <ul className="flex flex-wrap gap-x-5 gap-y-2 lg:flex-col">
                {SECTIONS.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} className="link text-sm">
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="space-y-16 sm:space-y-20">
              <Section index={0}>
                <div className="mt-4 max-w-2xl space-y-4 text-base">
                  <p>
                    In a software project, the parts lean on each other. You rename one field, and a checkout button in another folder stops
                    working. Often nobody notices until a customer does.
                  </p>
                  <p>
                    PreBreak answers one question before that happens:{' '}
                    <strong className="text-ink">if I change this, what else can break?</strong>
                  </p>
                  <p>
                    It is made for developers who change code they did not write, for reviewers who have to approve a pull request, and for
                    students who want to understand how a large project fits together.
                  </p>
                </div>
              </Section>

              <Section index={1}>
                <ol className="mt-6 max-w-2xl">
                  {STEPS.map((s, i) => (
                    <li key={s.title} className="relative flex gap-5 pb-8 last:pb-0">
                      <span aria-hidden className="z-10 marker flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-bold">
                        {i + 1}
                      </span>
                      <div className="pt-1">
                        <h3 className="text-lg font-bold">{s.title}</h3>
                        <p className="mt-1">
                          {s.text}{' '}
                          {s.href && (
                            <Link href={s.href} className="link whitespace-nowrap">
                              {s.action}
                            </Link>
                          )}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </Section>

              <Section index={2}>
                <ul className="mt-6 divide-y divide-line border-y border-line">
                  {PAGES.map((p) => (
                    <li key={p.href} className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 py-3.5">
                      <span>{p.want}</span>
                      <Link href={p.href} className="link">
                        {p.name}
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-sm">Press Ctrl+K, or Cmd+K on a Mac, on any of these pages to jump to a component, file or page.</p>
              </Section>

              <Section index={3}>
                <ol className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2">
                  {STAGES.map((s, i) => (
                    <li key={s.title}>
                      <h3 className="text-lg font-bold">
                        {i + 1}. {s.title}
                      </h3>
                      <p className="mt-1">{s.text}</p>
                    </li>
                  ))}
                </ol>

                <figure className="panel mt-8 p-5 sm:p-7">
                  <figcaption>
                    <h3 className="text-lg font-bold">An example from the demo shop</h3>
                    <p className="mt-1 max-w-2xl">
                      Someone changes how an order is stored. Each part below uses the one before it, so the change can travel all the way
                      to the customer.
                    </p>
                  </figcaption>
                  <ol className="mt-6 lg:grid lg:grid-cols-5">
                    {CHAIN.map((c, i) => (
                      <li key={c.name} className="relative pb-6 pl-8 last:pb-0 lg:pb-0 lg:pl-0 lg:pr-4 lg:pt-8">
                        {i < CHAIN.length - 1 && (
                          <span
                            aria-hidden
                            className="absolute bottom-[-6px] left-[7px] top-3 w-0.5 bg-crack lg:bottom-auto lg:left-2 lg:right-[-8px] lg:top-[7px] lg:h-0.5 lg:w-auto"
                          />
                        )}
                        <span
                          aria-hidden
                          className={`absolute left-0 top-1.5 h-4 w-4 rounded-full border-2 border-crack lg:top-0 ${i === 0 ? 'bg-marker !border-on-marker' : 'bg-sheet'}`}
                        />
                        <strong className="block break-words text-ink">{c.name}</strong>
                        <span className="block text-sm">{c.role}</span>
                      </li>
                    ))}
                  </ol>
                  <Link href="/dashboard/impact" className="btn-quiet mt-7">
                    Follow a change yourself
                  </Link>
                </figure>

                <p className="mt-6 max-w-2xl">
                  The results come from rules and not from an AI model, so the same code always gives the same answer. It understands Java
                  with Spring, TypeScript and JavaScript with React, Next.js and Express, and Python with FastAPI and Flask.
                </p>
              </Section>

              <Section index={4}>
                <dl className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2">
                  {WORDS.map((w) => (
                    <div key={w.word}>
                      <dt className="font-bold text-ink">{w.word}</dt>
                      <dd>{w.meaning}</dd>
                    </div>
                  ))}
                </dl>
              </Section>

              <Section index={5}>
                <div className="mt-4 max-w-2xl space-y-4">
                  <p>
                    PreBreak only knows what is written in the code you import. It misses calls that are put together while the program
                    runs, and apps kept in other repositories.
                  </p>
                  <p>So “nothing found” is a strong hint and not a promise. Keep running your tests.</p>
                </div>
              </Section>

              <Section index={6}>
                <div className="mt-4 max-w-2xl space-y-4">
                  <p>
                    Only your account can open the projects you import. You can delete a project, or your whole account with all its code,
                    at any time.
                  </p>
                  <p>
                    “Ask a question” works without AI. If you add your own AI key in Settings, your question and the matching results are
                    sent to the provider you chose.
                  </p>
                </div>
              </Section>

              <div className="flex flex-wrap items-center gap-3 border-t border-line pt-8">
                <Link href="/dashboard" className="btn-main !px-5 !py-3 !text-base">
                  Try it on the demo
                </Link>
                <Link href="/signup" className="btn-quiet !px-5 !py-3 !text-base">
                  Use your own code
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
