'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { Badge, Busy, codeLink, ComponentList, ErrorNote, HowItWorks, Marked, Page, Severity, Tone } from '@/components/ui';
import { engine, ReviewResult } from '@/lib/api';
import { DEMO, useProject } from '@/lib/project';

const VERDICTS: Record<ReviewResult['verdict'], { tone: string; title: string }> = {
  BLOCK: { tone: 'border-crack bg-crack/10', title: 'Do not merge this yet' },
  REVIEW: { tone: 'border-warn bg-warn/10', title: 'Look closer before you merge' },
  PASS: { tone: 'border-safe bg-safe/10', title: 'Nothing found that would break' },
};

const STATUS: Record<string, Tone> = { REMOVED: 'crack', BREAKING: 'crack', CHANGED: 'warn', ADDED: 'safe' };

const EXAMPLE = `diff --git a/src/main/java/com/shopsphere/service/OrderService.java b/src/main/java/com/shopsphere/service/OrderService.java
--- a/src/main/java/com/shopsphere/service/OrderService.java
+++ b/src/main/java/com/shopsphere/service/OrderService.java
@@ -62,3 +62,3 @@
-    public Order getOrderById(Long orderId) {
+    public Order getOrderById(Long orderId, Long userId) {
         return orderRepository.findById(orderId).orElse(null);
     }
`;

const isLink = (text: string) => /^\s*https?:\/\/\S+\s*$/.test(text);

export default function ReviewPage() {
  const { project } = useProject();
  const [input, setInput] = useState('');
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const report = useRef<HTMLDivElement>(null);

  const review = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setResult(null);
    setCopied(false);
    try {
      setResult(await engine.review(project.slug, isLink(input) ? { pull_request_url: input.trim() } : { diff: input }));
      requestAnimationFrame(() => report.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result!.markdown);
      setCopied(true);
    } catch {
      setError('The browser did not allow copying.');
    }
  };

  return (
    <Page title="Is this change safe to merge?" lead="Paste a diff or a GitHub pull request link. It is compared with the version of the project you imported.">
      <form onSubmit={review} className="space-y-3">
        <textarea
          required
          rows={input.includes('\n') ? 10 : 5}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          aria-label="Diff or pull request link"
          placeholder={'https://github.com/org/repo/pull/12\n\nor the output of: git diff main'}
          spellCheck={false}
          className="input font-mono !text-[13px] leading-relaxed"
        />
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy} className="btn-main">
            <Busy on={busy} label="Reviewing">
              Review change
            </Busy>
          </button>
          {project.slug === DEMO.slug && (
            <button type="button" onClick={() => setInput(EXAMPLE)} className="btn-quiet">
              Use an example
            </button>
          )}
        </div>
      </form>
      <ErrorNote message={error} />

      {result && (
        <div ref={report} className="scroll-mt-20 space-y-6">
          <section className={`rounded-xl border-l-4 p-5 sm:p-6 ${VERDICTS[result.verdict].tone}`}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-xl font-bold">{VERDICTS[result.verdict].title}</h2>
                {result.title && <p className="font-semibold text-ink">{result.title}</p>}
                <p className="mt-1">
                  {result.reasons.join('. ').replace(/^./, (c) => c.toUpperCase())}. Impact risk {result.risk_score} of 100.
                </p>
              </div>
              <button onClick={copy} className="btn-quiet">
                <span aria-live="polite">{copied ? 'Copied' : 'Copy as comment'}</span>
              </button>
            </div>
          </section>

          {result.breaking_changes.length > 0 && (
            <section className="panel p-5 sm:p-6">
              <h3 className="text-lg font-bold">What breaks</h3>
              <ul className="mt-3 space-y-2">
                {result.breaking_changes.map((b) => (
                  <li key={b} className="break-words rounded-lg bg-crack/10 px-3 py-2.5 text-sm text-ink">
                    <Marked>{b}</Marked>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {result.contract_changes.length > 0 && (
            <section className="panel p-5 sm:p-6">
              <h3 className="text-lg font-bold">Endpoint changes</h3>
              <ul className="mt-3 divide-y divide-line">
                {result.contract_changes.map((c) => (
                  <li key={`${c.method} ${c.path}`} className="py-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={STATUS[c.status]}>{c.status[0] + c.status.slice(1).toLowerCase()}</Badge>
                      <strong className="break-all text-ink">
                        {c.method} {c.path}
                      </strong>
                    </div>
                    {c.changes.map((x) => (
                      <p key={x.message} className="mt-1">
                        <Marked>{x.message}</Marked>
                      </p>
                    ))}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {result.new_findings.length > 0 && (
            <section className="panel p-5 sm:p-6">
              <h3 className="text-lg font-bold">New problems this change adds</h3>
              <ul className="mt-3 divide-y divide-line">
                {result.new_findings.map((f) => (
                  <li key={f.id} className="flex gap-3 py-3 text-sm">
                    <span className="w-16 shrink-0">
                      <Severity level={f.severity} />
                    </span>
                    <span className="min-w-0">
                      <strong className="block text-ink">{f.title.replace(/`/g, '')}</strong>
                      <span className="block break-all text-faint">
                        {f.file_path}, line {f.line_number}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <ComponentList title="Endpoints affected" nodes={result.affected_apis} empty="No endpoint depends on it." />
            <ComponentList title="Screens affected" nodes={result.affected_frontend_components} empty="No screen depends on it." />
            <ComponentList title="Tests to run" nodes={result.affected_tests} empty="No test reaches the changed code." />
            <ComponentList title="Components changed" nodes={result.changed_components} empty="No known component was changed." />
          </div>

          <section className="panel p-5 text-sm sm:p-6">
            <h3 className="text-lg font-bold">Files in this change</h3>
            <ul className="mt-2 space-y-1">
              {result.changed_files.map((f) => (
                <li key={f.path} className="flex flex-wrap gap-x-3">
                  {f.status === 'added' ? (
                    <span className="break-all">{f.path}</span>
                  ) : (
                    <Link href={codeLink(f.path)} className="break-all text-ink hover:text-accent hover:underline">
                      {f.path}
                    </Link>
                  )}
                  <span className="text-faint">
                    {f.status}, {f.additions} added, {f.deletions} removed
                  </span>
                </li>
              ))}
            </ul>
            {result.skipped_files.length > 0 && (
              <p className="mt-3 text-warn">
                Not fully compared, because they differ from the imported version: {result.skipped_files.join(', ')}. Import the latest
                code for a complete review.
              </p>
            )}
          </section>
        </div>
      )}

      <HowItWorks>
        <p>
          FixBefore applies the change to a copy of your project and compares both versions. It looks for removed or renamed endpoints,
          fields that clients rely on, calls that no longer fit a new signature, and problems that were not there before.
        </p>
        <p>
          For private repositories, add a GitHub access token in <Link href="/dashboard/settings" className="link">Settings</Link>. To check
          every pull request automatically, use the GitHub Action described in the README.
        </p>
      </HowItWorks>
    </Page>
  );
}
