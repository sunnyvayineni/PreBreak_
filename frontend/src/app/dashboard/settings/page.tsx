'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { DEFAULT_MODELS, loadSettings, Provider, saveSettings, Settings } from '@/lib/settings';

const PROVIDERS: Record<Provider, string> = { gemini: 'Google Gemini', openai: 'OpenAI', anthropic: 'Anthropic Claude' };
const LABEL = 'block text-xs font-semibold text-primaryText mb-1.5';
const FIELD = 'w-full px-3 py-2 rounded-lg bg-secondary border border-border focus:border-accent text-xs text-primaryText placeholder-mutedText outline-none';
const HINT = 'text-[11px] text-mutedText mt-1';

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [user, setUser] = useState<{ name?: string; email?: string; phoneNumber?: string; plan?: string } | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSettings(loadSettings());
    if (localStorage.getItem('devpilot_token')) {
      try {
        setUser(JSON.parse(localStorage.getItem('devpilot_user') || 'null'));
      } catch {
        setUser(null);
      }
    }
  }, []);

  if (!settings) return <Header title="Settings" />;

  const change = (values: Partial<Settings>) => {
    setSettings({ ...settings, ...values });
    setSaved(false);
  };

  return (
    <div className="flex-1 pb-16">
      <Header title="Settings" subtitle="AI provider, GitHub access and analysis preferences" />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveSettings({ ...settings, apiKey: settings.apiKey.trim(), githubToken: settings.githubToken.trim() });
          setSaved(true);
        }}
        className="p-8 max-w-3xl mx-auto space-y-6"
      >
        <section className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-2 text-xs text-secondaryText">
          <h2 className="text-sm font-bold text-primaryText">Account</h2>
          {user ? (
            <p>
              Signed in as <strong className="text-primaryText">{user.name}</strong> ({user.phoneNumber || user.email}), {user.plan} plan.
            </p>
          ) : (
            <p>
              You are using the demo.{' '}
              <Link href="/login" className="text-accent font-semibold hover:underline">
                Sign in
              </Link>{' '}
              to import your own projects.
            </p>
          )}
        </section>

        <section className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
          <div>
            <h2 className="text-sm font-bold text-primaryText">AI Co-Pilot</h2>
            <p className={HINT}>
              Optional. Without a key, answers come straight from static analysis. With one, your question and the matching
              analysis results are sent to the provider you choose.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="provider" className={LABEL}>Provider</label>
              <select
                id="provider"
                value={settings.provider}
                onChange={(e) => change({ provider: e.target.value as Provider, model: '', apiKey: '' })}
                className={FIELD}
              >
                {Object.entries(PROVIDERS).map(([id, name]) => (
                  <option key={id} value={id}>{name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="model" className={LABEL}>Model</label>
              <input id="model" value={settings.model} onChange={(e) => change({ model: e.target.value })} placeholder={DEFAULT_MODELS[settings.provider]} className={FIELD} />
            </div>
          </div>
          <div>
            <label htmlFor="apiKey" className={LABEL}>API key</label>
            <input id="apiKey" type="password" autoComplete="off" value={settings.apiKey} onChange={(e) => change({ apiKey: e.target.value })} className={FIELD} />
          </div>
        </section>

        <section className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-primaryText">GitHub</h2>
          <div>
            <label htmlFor="githubToken" className={LABEL}>Access token</label>
            <input id="githubToken" type="password" autoComplete="off" value={settings.githubToken} onChange={(e) => change({ githubToken: e.target.value })} className={FIELD} />
            <p className={HINT}>
              Only needed for private repositories and pull requests. A fine-grained token with read access to Contents and Pull requests is enough.
            </p>
          </div>
        </section>

        <section className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-primaryText">Analysis</h2>
          <div>
            <label htmlFor="maxDepth" className={LABEL}>How far to follow dependencies</label>
            <input
              id="maxDepth"
              type="number"
              min={1}
              max={10}
              required
              value={settings.maxDepth}
              onChange={(e) => change({ maxDepth: Number(e.target.value) })}
              className={FIELD}
            />
            <p className={HINT}>Steps from the changed component, used by Change Impact. The default is 5.</p>
          </div>
        </section>

        <div className="flex items-center gap-4">
          <button type="submit" className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold disabled:opacity-50 transition-colors">Save settings</button>
          <span role="status" className="text-xs text-success font-medium">{saved && 'Saved'}</span>
          <span className="text-[11px] text-mutedText">Keys are kept in this tab only and forgotten when you close it.</span>
        </div>
      </form>
    </div>
  );
}
