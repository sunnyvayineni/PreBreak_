'use client';

import React, { useEffect, useState } from 'react';
import { Database } from 'lucide-react';
import { Header } from '@/components/Header';
import { Badge, ErrorNote, severityTone } from '@/components/NodeList';
import { ProjectState } from '@/components/ProjectState';
import { engine, MigrationStatement } from '@/lib/api';
import { DEMO_ID, useProject } from '@/lib/useProject';

const EXAMPLE_SQL = `ALTER TABLE orders ADD COLUMN discount_code VARCHAR(50) NOT NULL;
CREATE INDEX idx_orders_user ON orders(user_id);
ALTER TABLE orders DROP COLUMN total_amount;`;

export default function DBMigrationPage() {
  const { project, analysis, error, reanalyze } = useProject();
  const [files, setFiles] = useState<string[]>([]);
  const [sql, setSql] = useState('');
  const [results, setResults] = useState<MigrationStatement[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (project && analysis) engine.migrations(project.slug).then(setFiles).catch((e) => setMessage(e.message));
  }, [project, analysis]);

  const check = async (text: string) => {
    if (!project) return;
    setBusy(true);
    setMessage(null);
    try {
      setResults(await engine.checkMigration(project.slug, text));
    } catch (e) {
      setResults(null);
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const open = async (path: string) => {
    if (!project || !path) return;
    try {
      const { source } = await engine.file(project.slug, path);
      setSql(source);
      await check(source);
    } catch (e) {
      setMessage((e as Error).message);
    }
  };

  const risky = results?.filter((r) => r.risk !== 'LOW').length ?? 0;

  return (
    <div className="flex-1 pb-16">
      <Header title="Database Migration Check" subtitle="Find data loss, long locks and code that still uses what a migration removes" />
      {!analysis || error ? (
        <ProjectState error={error} onRetry={reanalyze} />
      ) : (
        <div className="p-8 max-w-5xl mx-auto space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              check(sql);
            }}
            className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-primaryText flex items-center gap-2">
                <Database className="w-4 h-4 text-accent" />
                Check a migration for {project?.name}
              </h2>
              {files.length > 0 && (
                <select defaultValue="" onChange={(e) => open(e.target.value)} aria-label="SQL file" className="max-w-xs px-3 py-1.5 rounded-lg bg-secondary border border-border focus:border-accent text-xs text-primaryText placeholder-mutedText outline-none">
                  <option value="" disabled>
                    Open a SQL file ({files.length})
                  </option>
                  {files.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              )}
            </div>
            <textarea
              required
              rows={8}
              value={sql}
              onChange={(e) => setSql(e.target.value)}
              aria-label="SQL"
              placeholder="ALTER TABLE orders DROP COLUMN status;"
              className="w-full p-3 rounded-xl font-mono bg-secondary border border-border focus:border-accent text-xs text-primaryText placeholder-mutedText outline-none"
            />
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={busy} className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold disabled:opacity-50 transition-colors">
                {busy ? 'Checking…' : 'Check migration'}
              </button>
              {project?.slug === DEMO_ID && (
                <button type="button" onClick={() => setSql(EXAMPLE_SQL)} className="text-xs font-semibold text-accent hover:underline">
                  Use an example
                </button>
              )}
              <p className="text-[11px] text-mutedText">Nothing is run against a database. Lock advice assumes PostgreSQL.</p>
            </div>
          </form>

          <ErrorNote message={message} />

          {results && (
            <h3 className="text-sm font-bold text-primaryText">
              {results.length === 0 ? 'No SQL statements found.' : risky === 0 ? 'No known hazards found' : `${risky} hazard${risky === 1 ? '' : 's'} found`}
            </h3>
          )}
          {results?.map((r, i) => (
            <div key={i} className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={severityTone(r.risk)}>{r.risk}</Badge>
                <h4 className="text-sm font-bold text-primaryText">{r.title}</h4>
                <span className="ml-auto text-mutedText font-mono">line {r.line}</span>
              </div>
              <pre className="p-3 rounded-xl bg-tertiary border border-border font-mono text-primaryText whitespace-pre-wrap break-words">{r.sql}</pre>
              <p className="text-secondaryText leading-relaxed">{r.explanation}</p>
              {r.code_references.length > 0 && (
                <div>
                  <div className="font-bold text-primaryText mb-1">Used in your code</div>
                  <ul className="list-disc list-inside text-secondaryText space-y-0.5 break-words">
                    {r.code_references.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
              {r.affected_apis.length > 0 && (
                <p className="text-secondaryText">
                  <strong className="text-primaryText">Endpoints that use this table: </strong>
                  {r.affected_apis.map((a) => a.label).join(', ')}
                </p>
              )}
              {r.remediation && (
                <div className="p-3 rounded-xl bg-accent/5 border border-accent/20 text-secondaryText">
                  <strong className="text-primaryText">Safer way: </strong>
                  {r.remediation}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
