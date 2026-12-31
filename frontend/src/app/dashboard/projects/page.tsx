'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Trash2, UploadCloud } from 'lucide-react';
import { Busy, ErrorNote, Field, Page } from '@/components/ui';
import { engine } from '@/lib/api';
import { DEMO, useProject } from '@/lib/project';

const MAX_MB = process.env.ONLINE ? 4 : 100; // Vercel accepts no larger uploads
const ARCHIVE = /\.(zip|tar\.gz|tgz|tar)$/i;

function Import() {
  const router = useRouter();
  const { open, refreshProjects, projects } = useProject();
  const [source, setSource] = useState<'file' | 'github'>('file');
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  const suggested = source === 'file' ? file?.name.replace(ARCHIVE, '') ?? '' : url.replace(/\/+$|\.git$/g, '').split('/').slice(4, 5).join('');
  const finalName = name.trim() || suggested;
  const replaces = projects.some((p) => p.name.toLowerCase() === finalName.toLowerCase() && finalName);

  const choose = (f?: File) => {
    if (!f) return;
    if (!ARCHIVE.test(f.name)) return setError('Choose a .zip, .tar or .tar.gz file.');
    if (f.size > MAX_MB * 1024 * 1024) {
      return setError(`That file is over ${MAX_MB} MB. Leave out node_modules, build output and .git${process.env.ONLINE ? ', or import the code from GitHub' : ''}.`);
    }
    setError(null);
    setFile(f);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (source === 'file' && !file) return setError('Choose a file first.');
    setBusy(true);
    setError(null);
    try {
      const result = source === 'file' ? await engine.upload(file!, finalName, '') : await engine.importGithub(url.trim(), finalName, '');
      await refreshProjects();
      open(result.project_id);
      router.push('/dashboard');
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="panel max-w-2xl space-y-5 p-5 sm:p-6">
      <h2 className="text-lg font-bold">Add a project</h2>
      <div className="grid grid-cols-2 rounded-lg bg-sunken p-0.5 text-sm font-semibold">
        {(['file', 'github'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setSource(s);
              setError(null);
            }}
            aria-pressed={source === s}
            className={`rounded-md py-2 ${source === s ? 'bg-sheet text-ink' : 'text-body'}`}
          >
            {s === 'file' ? 'From this computer' : 'From GitHub'}
          </button>
        ))}
      </div>
      <ErrorNote message={error} />

      {source === 'file' ? (
        <button
          type="button"
          onClick={() => picker.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            choose(e.dataTransfer.files[0]);
          }}
          className={`w-full rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors ${dragging ? 'border-accent bg-accent/10' : 'border-line hover:border-accent'}`}
        >
          <UploadCloud className="mx-auto h-7 w-7 text-accent" aria-hidden />
          <span className="mt-2 block font-semibold text-ink">{file ? file.name : 'Choose a ZIP of your code, or drop it here'}</span>
          <span className="block text-sm text-faint">{file ? `${(file.size / 1048576).toFixed(1)} MB. Click to choose another.` : `Up to ${MAX_MB} MB. node_modules and build folders are ignored.`}</span>
        </button>
      ) : (
        <Field
          label="Repository address"
          htmlFor="url"
          hint={
            <>
              For a private repository, first add an access token in{' '}
              <Link href="/dashboard/settings" className="link">
                Settings
              </Link>
              .
            </>
          }
        >
          <input id="url" type="url" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://github.com/org/repo" className="input" />
        </Field>
      )}
      <input ref={picker} type="file" accept=".zip,.tar.gz,.tgz,.tar" aria-label="Code archive" tabIndex={-1} className="hidden" onChange={(e) => choose(e.target.files?.[0])} />

      <Field label="Name" htmlFor="project-name" hint={replaces ? 'You already have a project with this name. Its code will be replaced.' : undefined}>
        <input id="project-name" required={!suggested} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder={suggested} className="input" />
      </Field>
      <button type="submit" disabled={busy} className="btn-main">
        <Busy on={busy} label="Reading your code">
          Import and scan
        </Busy>
      </button>
    </form>
  );
}

export default function ProjectsPage() {
  const router = useRouter();
  const { user, project, projects, open, refreshProjects } = useProject();
  const [error, setError] = useState<string | null>(null);

  const remove = async (slug: string, name: string) => {
    if (!window.confirm(`Delete ${name} from PreBreak? Your own copy of the code is not touched.`)) return;
    setError(null);
    try {
      await engine.remove(slug);
      await refreshProjects();
      if (project.slug === slug) open(DEMO.slug);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Page title="Projects" lead="Import code once, then check as many changes against it as you like. Import it again under the same name to update it.">
      <ErrorNote message={error} />
      <ul className="panel max-w-2xl divide-y divide-line">
        {[...projects, DEMO].map((p) => (
          <li key={p.slug} className="flex items-center gap-3 px-5 py-4">
            <div className="min-w-0 flex-1">
              <div className="font-bold text-ink">{p.name}</div>
              <div className="truncate text-sm text-faint">{p.description}</div>
            </div>
            <button
              onClick={() => {
                open(p.slug);
                router.push('/dashboard');
              }}
              className="btn-quiet"
              aria-label={`Open now: ${p.name}`}
            >
              {p.slug === project.slug ? 'Open now' : 'Open'}
            </button>
            {p.slug !== DEMO.slug && (
              <button onClick={() => remove(p.slug, p.name)} aria-label={`Delete ${p.name}`} className="rounded-lg p-2 text-faint hover:bg-crack/10 hover:text-crack">
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            )}
          </li>
        ))}
      </ul>
      {user ? (
        <Import />
      ) : (
        <div className="panel max-w-2xl p-5 sm:p-6">
          <h2 className="text-lg font-bold">Check your own code</h2>
          <p className="mt-1">Create a free account to import a project. Only you can see it.</p>
          <div className="mt-4 flex gap-2">
            <Link href="/signup" className="btn-main">
              Create account
            </Link>
            <Link href="/login" className="btn-quiet">
              Sign in
            </Link>
          </div>
        </div>
      )}
    </Page>
  );
}
