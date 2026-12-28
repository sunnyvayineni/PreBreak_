'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ErrorNote, Loading, Page } from '@/components/ui';
import { WithAnalysis } from '@/components/WithAnalysis';
import { engine, ProjectAnalysis } from '@/lib/api';
import { mostUsed, nameOf } from '@/lib/graph';
import { DEFAULT_MODELS, loadSettings } from '@/lib/settings';

interface Answer {
  question: string;
  text?: string;
  evidence?: string[];
  error?: string;
}

function Ask({ analysis, slug }: { analysis: ProjectAnalysis; slug: string }) {
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const last = useRef<HTMLLIElement>(null);

  const example = mostUsed(analysis.nodes, analysis.edges, 1)[0] ?? analysis.nodes[0];
  const suggestions = [
    ...(example ? [`What breaks if I change ${nameOf(example)}?`] : []),
    'Are there any security problems?',
    'Which code has no tests?',
    'Where could it be slow?',
  ];

  const ask = async (question: string) => {
    if (!question.trim() || busy) return;
    setInput('');
    setBusy(true);
    setAnswers((a) => [...a, { question }]);
    let result: Partial<Answer>;
    try {
      const { response, grounded_evidence } = await engine.ask(slug, question);
      result = { text: response, evidence: grounded_evidence };
    } catch (e) {
      result = { error: (e as Error).message };
    }
    setAnswers((a) => [...a.slice(0, -1), { question, ...result }]);
    setBusy(false);
  };

  useEffect(() => {
    if (answers.length) last.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [answers.length]);

  return (
    <div className="max-w-3xl space-y-6">
      <ol className="space-y-8" aria-live="polite">
        {answers.map((a, i) => (
          <li key={i} ref={i === answers.length - 1 ? last : undefined} className="scroll-mt-20">
            <h2 className="text-lg font-bold">{a.question}</h2>
            <div className="panel mt-3 p-5 sm:p-6">
              {a.error && <ErrorNote message={a.error} />}
              {!a.text && !a.error && <Loading>Looking through your code…</Loading>}
              {a.text && (
                <div className="space-y-3 break-words [&_a]:text-accent [&_h3]:text-base [&_h3]:font-bold [&_li]:ml-5 [&_ol]:list-decimal [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-sunken [&_pre]:p-3 [&_strong]:text-ink [&_ul]:list-disc [&_code]:text-ink">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{a.text}</ReactMarkdown>
                </div>
              )}
              {a.evidence && a.evidence.length > 0 && (
                <details className="mt-4 text-sm">
                  <summary className="link w-fit cursor-pointer">Where this comes from</summary>
                  <ul className="mt-2 list-disc space-y-1 break-words pl-5">
                    {a.evidence.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </li>
        ))}
      </ol>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="space-y-3"
      >
        <div className="flex gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)} aria-label="Your question" placeholder="Name a class, function or endpoint in your question" className="input !py-3 !text-base" />
          <button type="submit" disabled={busy || !input.trim()} className="btn-main !px-6">
            Ask
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button key={s} type="button" disabled={busy} onClick={() => ask(s)} className="rounded-lg bg-sunken px-3 py-1.5 text-left text-sm font-semibold text-ink hover:bg-line disabled:opacity-50">
              {s}
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}

export default function AskPage() {
  const [model, setModel] = useState<string | null>(null);
  useEffect(() => {
    const s = loadSettings();
    setModel(s.apiKey ? s.model || DEFAULT_MODELS[s.provider] : null);
  }, []);
  return (
    <Page
      title="Ask about your code"
      lead={
        <>
          Answers come from the links and problems found in your project.{' '}
          {model ? `${model} writes them out.` : 'Add an AI key to get them in a more natural style.'}{' '}
          <Link href="/dashboard/settings" className="link">
            {model ? 'Change' : 'Open settings'}
          </Link>
        </>
      }
    >
      <WithAnalysis>{(analysis, project) => <Ask analysis={analysis} slug={project.slug} />}</WithAnalysis>
    </Page>
  );
}
