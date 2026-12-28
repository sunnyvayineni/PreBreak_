'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ErrorNote, Field, Page } from '@/components/ui';
import { account, engine } from '@/lib/api';
import { useProject } from '@/lib/project';
import { DEFAULT_MODELS, loadSettings, Provider, saveSettings, Settings } from '@/lib/settings';

const PROVIDERS: Record<Provider, string> = { gemini: 'Google Gemini', openai: 'OpenAI', anthropic: 'Anthropic Claude' };

function Preferences() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => setSettings(loadSettings()), []);
  if (!settings) return null;

  const change = (values: Partial<Settings>) => {
    setSettings({ ...settings, ...values });
    setSaved(false);
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        saveSettings({ ...settings, model: settings.model.trim(), apiKey: settings.apiKey.trim(), githubToken: settings.githubToken.trim() });
        setSaved(true);
      }}
      className="panel divide-y divide-line"
    >
      <div className="space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-bold">AI answers</h2>
          <p className="text-sm">
            Optional. With a key, your question and the matching results are sent to the provider you choose. Without one, nothing leaves
            BugBefore.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Provider" htmlFor="provider">
            <select id="provider" value={settings.provider} onChange={(e) => change({ provider: e.target.value as Provider, model: '', apiKey: '' })} className="input">
              {Object.entries(PROVIDERS).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Model" htmlFor="model">
            <input id="model" value={settings.model} onChange={(e) => change({ model: e.target.value })} placeholder={DEFAULT_MODELS[settings.provider]} className="input" />
          </Field>
        </div>
        <Field label="API key" htmlFor="apiKey">
          <input id="apiKey" type="password" autoComplete="off" value={settings.apiKey} onChange={(e) => change({ apiKey: e.target.value })} className="input" />
        </Field>
      </div>
      <div className="p-5 sm:p-6">
        <Field label="GitHub access token" htmlFor="githubToken" hint="Only for private repositories. A fine-grained token that can read Contents and Pull requests is enough.">
          <input id="githubToken" type="password" autoComplete="off" value={settings.githubToken} onChange={(e) => change({ githubToken: e.target.value })} className="input" />
        </Field>
      </div>
      <div className="p-5 sm:p-6">
        <Field label="Steps to follow from a change" htmlFor="maxDepth" hint="From 1 to 10. The default is 5.">
          <input id="maxDepth" type="number" min={1} max={10} required value={settings.maxDepth} onChange={(e) => change({ maxDepth: Number(e.target.value) })} className="input !w-24" />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-4 p-5 sm:p-6">
        <button type="submit" className="btn-main">
          Save settings
        </button>
        <span role="status" className="text-sm font-semibold text-safe">
          {saved && 'Saved'}
        </span>
        <span className="text-sm text-faint">Keys stay in this browser tab and are forgotten when you close it.</span>
      </div>
    </form>
  );
}

function Account() {
  const router = useRouter();
  const { user, projects } = useProject();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (!user) {
    return (
      <p className="panel p-5 sm:p-6">
        You are using the demo.{' '}
        <Link href="/login" className="link">
          Sign in
        </Link>{' '}
        to manage an account.
      </p>
    );
  }
  return (
    <section className="panel divide-y divide-line">
      <div className="p-5 sm:p-6">
        <h2 className="text-lg font-bold">Your account</h2>
        <p>
          {user.name}, {user.email.endsWith('@devpilot.local') ? user.phoneNumber : user.email}
        </p>
        {user.googleOnly && <p className="text-sm">You sign in with Google.</p>}
      </div>
      {!user.googleOnly && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            setMessage(null);
            try {
              await account.changePassword(current, next);
              setCurrent('');
              setNext('');
              setMessage('Password changed');
            } catch (err) {
              setError((err as Error).message);
            }
          }}
          className="space-y-4 p-5 sm:p-6"
        >
          <ErrorNote message={error} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Current password" htmlFor="current">
              <input id="current" type="password" required autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className="input" />
            </Field>
            <Field label="New password" htmlFor="new" hint="At least 8 characters">
              <input id="new" type="password" required minLength={8} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} className="input" />
            </Field>
          </div>
          <div className="flex items-center gap-4">
            <button type="submit" className="btn-quiet">
              Change password
            </button>
            <span role="status" className="text-sm font-semibold text-safe">
              {message}
            </span>
          </div>
        </form>
      )}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!window.confirm('Delete your account and every project you imported? This cannot be undone.')) return;
          setDeleteError(null);
          try {
            await account.delete(password);
            // The sign-in stays valid long enough to remove the imported code as well
            await Promise.allSettled(projects.map((p) => engine.remove(p.slug)));
            account.signOut();
            router.push('/');
          } catch (err) {
            setDeleteError((err as Error).message);
          }
        }}
        className="space-y-4 p-5 sm:p-6"
      >
        <div>
          <h3 className="font-bold">Delete account</h3>
          <p className="text-sm">Removes your account and all imported code for good.</p>
        </div>
        <ErrorNote message={deleteError} />
        <div className="flex flex-wrap items-end gap-3">
          {!user.googleOnly && (
            <div className="w-64 max-w-full">
              <Field label="Your password" htmlFor="delete-password">
                <input id="delete-password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="input" />
              </Field>
            </div>
          )}
          <button type="submit" className="btn border border-crack text-crack hover:bg-crack/10">
            Delete account
          </button>
        </div>
      </form>
    </section>
  );
}

export default function SettingsPage() {
  return (
    <Page title="Settings">
      <div className="max-w-2xl space-y-6">
        <Preferences />
        <Account />
      </div>
    </Page>
  );
}
