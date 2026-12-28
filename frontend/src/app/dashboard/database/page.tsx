'use client';

import React, { useEffect, useState } from 'react';
import { Busy, ErrorNote, HowItWorks, Marked, Page, Severity } from '@/components/ui';
import { WithAnalysis } from '@/components/WithAnalysis';
import { engine, MigrationStatement } from '@/lib/api';
import { DEMO } from '@/lib/project';

const EXAMPLE = `ALTER TABLE orders ADD COLUMN discount_code VARCHAR(50) NOT NULL;
CREATE INDEX idx_orders_user ON orders(user_id);
ALTER TABLE orders DROP COLUMN total_amount;`;

function Migration({ slug }: { slug: string }) {
  const [files, setFiles] = useState<string[]>([]);
  const [sql, setSql] = useState('');
  const [results, setResults] = useState<MigrationStatement[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    engine.migrations(slug).then(setFiles).catch((e) => setError(e.message));
  }, [slug]);

  const run = async (read: () => Promise<string>) => {
    setBusy(true);
    setError(null);
    try {
      setResults(await engine.checkMigration(slug, await read()));
    } catch (e) {
      setResults(null);
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const risky = results?.filter((r) => r.risk !== 'LOW') ?? [];
  const safe = (results?.length ?? 0) - risky.length;

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => sql);
        }}
        className="space-y-3"
      >
        <textarea
          required
          rows={7}
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          aria-label="SQL"
          placeholder="ALTER TABLE orders DROP COLUMN status;"
          spellCheck={false}
          className="input font-mono !text-[13px] leading-relaxed"
        />
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy} className="btn-main">
            <Busy on={busy} label="Checking">
              Check migration
            </Busy>
          </button>
          {slug === DEMO.slug && (
            <button type="button" onClick={() => setSql(EXAMPLE)} className="btn-quiet">
              Use an example
            </button>
          )}
          {files.length > 0 && (
            <select
              value=""
              aria-label="Open a SQL file from the project"
              onChange={(e) => {
                const path = e.target.value;
                run(async () => {
                  const { source } = await engine.file(slug, path);
                  setSql(source);
                  return source;
                });
              }}
              className="input !w-auto max-w-full"
            >
              <option value="" disabled>
                Open a SQL file from the project
              </option>
              {files.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          )}
        </div>
      </form>
      <ErrorNote message={error} />

      {results && (
        <section className="space-y-4" aria-live="polite">
          <h2 className="text-lg font-bold">
            {results.length === 0
              ? 'There is no SQL statement in this text'
              : risky.length === 0
              ? 'No known danger in this migration'
              : `${risky.length} thing${risky.length === 1 ? '' : 's'} to fix before you run it`}
          </h2>
          {risky.map((r, i) => (
            <article key={i} className="panel space-y-3 p-5 text-sm sm:p-6">
              <div className="flex flex-wrap items-center gap-3">
                <Severity level={r.risk} />
                <h3 className="text-base font-bold">{r.title}</h3>
                <span className="text-faint sm:ml-auto">Line {r.line}</span>
              </div>
              <pre className="whitespace-pre-wrap break-words rounded-lg bg-sunken px-3 py-2.5 font-mono text-[13px] text-ink">{r.sql}</pre>
              <p>{r.explanation}</p>
              {r.code_references.length > 0 && (
                <div>
                  <strong className="text-ink">Your code uses it here</strong>
                  <ul className="mt-1 list-disc space-y-0.5 break-words pl-5">
                    {r.code_references.map((c) => (
                      <li key={c}>
                        <Marked>{c}</Marked>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {r.affected_apis.length > 0 && (
                <p>
                  <strong className="text-ink">Endpoints that use this table: </strong>
                  {r.affected_apis.map((a) => a.label).join(', ')}
                </p>
              )}
              <p className="rounded-lg bg-safe/10 px-3 py-2.5 text-ink">
                <strong>Safer way: </strong>
                {r.remediation}
              </p>
            </article>
          ))}
          {risky.length > 0 && safe > 0 && (
            <p className="text-sm text-faint">
              {safe} other statement{safe === 1 ? ' has' : 's have'} no known danger.
            </p>
          )}
        </section>
      )}
    </div>
  );
}

export default function DatabasePage() {
  return (
    <Page title="Is this migration safe to run?" lead="Paste the SQL. It is only read, never run, and compared with the code that uses your tables.">
      <WithAnalysis>{(_, project) => <Migration slug={project.slug} />}</WithAnalysis>
      <HowItWorks>
        <p>
          Each statement is checked against known dangers: lost data, tables that stay locked, and changes that fail when rows already
          exist. FixBefore then looks for the table and column in your entities and SQL strings.
        </p>
        <p>Advice about locks assumes PostgreSQL. Other databases can behave differently.</p>
      </HowItWorks>
    </Page>
  );
}
