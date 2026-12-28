'use client';

import React, { useState } from 'react';
import { GitPullRequest } from 'lucide-react';
import { Header } from '@/components/Header';
import { Badge, ErrorNote, NodeList, severityTone } from '@/components/NodeList';
import { ProjectState } from '@/components/ProjectState';
import { engine, ReviewResult } from '@/lib/api';
import { DEMO_ID, useProject } from '@/lib/useProject';

const VERDICTS = {
  BLOCK: { tone: 'danger', label: 'Breaking changes' },
  REVIEW: { tone: 'warning', label: 'Needs review' },
  PASS: { tone: 'success', label: 'Looks safe' },
};

const EXAMPLE_DIFF = `diff --git a/src/main/java/com/shopsphere/service/OrderService.java b/src/main/java/com/shopsphere/service/OrderService.java
--- a/src/main/java/com/shopsphere/service/OrderService.java
+++ b/src/main/java/com/shopsphere/service/OrderService.java
@@ -62,3 +62,3 @@
-    public Order getOrderById(Long orderId) {
+    public Order getOrderById(Long orderId, Long userId) {
         return orderRepository.findById(orderId).orElse(null);
     }
`;

export default function PRInspectorPage() {
  const { project, analysis, error, reanalyze } = useProject();
  const [mode, setMode] = useState<'diff' | 'url'>('diff');
  const [diff, setDiff] = useState('');
  const [url, setUrl] = useState('');
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const review = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;
    setBusy(true);
    setReviewError(null);
    setResult(null);
    try {
      setResult(await engine.review(project.slug, mode === 'diff' ? { diff } : { pull_request_url: url }));
    } catch (err) {
      setReviewError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex-1 pb-16">
      <Header title="Pull Request Inspector" subtitle="See what a change breaks before you merge it" />
      {!analysis || error ? (
        <ProjectState error={error} onRetry={reanalyze} />
      ) : (
        <div className="p-8 max-w-7xl mx-auto space-y-6">
          <form onSubmit={review} className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-primaryText flex items-center gap-2">
                <GitPullRequest className="w-4 h-4 text-accent" />
                Review a change to {project?.name}
              </h2>
              <div className="flex rounded-lg bg-secondary p-1 border border-border text-xs font-semibold">
                {(['diff', 'url'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`px-3 py-1 rounded-md ${mode === m ? 'bg-card text-primaryText shadow-sm' : 'text-mutedText'}`}
                  >
                    {m === 'diff' ? 'Paste a diff' : 'GitHub pull request'}
                  </button>
                ))}
              </div>
            </div>

            {mode === 'diff' ? (
              <textarea
                required
                rows={8}
                value={diff}
                onChange={(e) => setDiff(e.target.value)}
                aria-label="Diff"
                placeholder="Paste the output of: git diff main"
                className="w-full p-3 rounded-xl font-mono bg-secondary border border-border focus:border-accent text-xs text-primaryText placeholder-mutedText outline-none"
              />
            ) : (
              <input
                required
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                aria-label="Pull request URL"
                placeholder="https://github.com/org/repo/pull/12"
                className="w-full px-3 py-2 rounded-lg bg-secondary border border-border focus:border-accent text-xs text-primaryText placeholder-mutedText outline-none"
              />
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={busy} className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold disabled:opacity-50 transition-colors">
                {busy ? 'Reviewing…' : 'Review change'}
              </button>
              {mode === 'diff' && project?.slug === DEMO_ID && (
                <button type="button" onClick={() => setDiff(EXAMPLE_DIFF)} className="text-xs font-semibold text-accent hover:underline">
                  Use an example
                </button>
              )}
              <p className="text-[11px] text-mutedText">The change is compared with the version of the project you imported.</p>
            </div>
          </form>

          <ErrorNote message={reviewError} />

          {result && (
            <>
              <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <Badge tone={VERDICTS[result.verdict].tone}>{VERDICTS[result.verdict].label}</Badge>
                  <h3 className="text-base font-bold text-primaryText">
                    {result.title ?? `${result.changed_files.length} changed file${result.changed_files.length === 1 ? '' : 's'}`}
                  </h3>
                  <span className="ml-auto text-sm font-mono font-bold text-primaryText">Impact risk {result.risk_score}/100</span>
                </div>
                <ul className="list-disc list-inside text-xs text-secondaryText space-y-1">
                  {[...result.reasons, ...result.risk_evidence].map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2 pt-1">
                  {result.changed_files.map((f) => (
                    <span key={f.path} className="px-2 py-1 rounded bg-secondary border border-border text-[11px] font-mono text-secondaryText">
                      {f.path} <span className="text-success">+{f.additions}</span> <span className="text-danger">−{f.deletions}</span>
                    </span>
                  ))}
                </div>
                {result.skipped_files.length > 0 && (
                  <p className="text-xs text-warning">
                    Made against a different version, so not fully compared: {result.skipped_files.join(', ')}. Import the latest code for a complete review.
                  </p>
                )}
              </div>

              <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-primaryText">Breaking changes ({result.breaking_changes.length})</h3>
                {result.breaking_changes.length === 0 && <p className="text-xs text-mutedText">None found.</p>}
                {result.breaking_changes.map((b) => (
                  <div key={b} className="p-3 rounded-xl bg-danger/5 border border-danger/20 text-xs text-primaryText break-words">
                    {b}
                  </div>
                ))}
              </div>

              {result.new_findings.length > 0 && (
                <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-3">
                  <h3 className="text-sm font-bold text-primaryText">New findings in this change ({result.new_findings.length})</h3>
                  {result.new_findings.map((f) => (
                    <div key={f.id} className="p-3 rounded-xl bg-secondary border border-border text-xs space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge tone={severityTone(f.severity)}>{f.severity}</Badge>
                        <span className="font-bold text-primaryText">{f.title}</span>
                      </div>
                      <div className="font-mono text-mutedText">{f.file_path}:{f.line_number}</div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <NodeList title="Changed components" nodes={result.changed_components} empty="No known component was changed." />
                <NodeList title="Endpoints affected" nodes={result.affected_apis} empty="No endpoint depends on this change." />
                <NodeList title="Screens affected" nodes={result.affected_frontend_components} empty="No screen depends on this change." />
                <NodeList title="Tests to run" nodes={result.affected_tests} empty="No test reaches the changed code." />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
