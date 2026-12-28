'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AuthLayout } from '@/components/AuthLayout';
import { Busy, ErrorNote, Field } from '@/components/ui';
import { account } from '@/lib/api';

/** The narrow page around sign-in steps */
export const AuthFrame: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <AuthLayout>
    <h1 className="text-3xl font-bold">{title}</h1>
    {children}
    <Link href="/login" className="link w-fit text-sm">
      Back to sign in
    </Link>
  </AuthLayout>
);

const NewLink = () => (
  <Link href="/forgot" className="btn-quiet w-full !py-2.5">
    Get a new link
  </Link>
);

function useSubmit(action: () => Promise<unknown>) {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('busy');
    setError(null);
    try {
      await action();
      setState('done');
    } catch (err) {
      setError((err as Error).message);
      setState('idle');
    }
  };
  return { state, error, submit };
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const { state, error, submit } = useSubmit(() => account.forgotPassword(email.trim()));
  if (state === 'done') {
    return (
      <AuthFrame title="Check your email">
        <p role="status">
          If {email.trim()} has an account, a link to set a new password is on its way. It works for 30 minutes. Look in the spam folder
          too.
        </p>
      </AuthFrame>
    );
  }
  return (
    <AuthFrame title="Set a new password">
      <form onSubmit={submit} className="space-y-4">
        <ErrorNote message={error} />
        <Field
          label="Email"
          htmlFor="email"
          hint="We send you a link to choose a new one. An account made with a mobile number has no email, so it cannot be reset here."
        >
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input"
          />
        </Field>
        <button type="submit" disabled={state === 'busy'} className="btn-main w-full !py-2.5">
          <Busy on={state === 'busy'} label="Sending">
            Send link
          </Busy>
        </button>
      </form>
    </AuthFrame>
  );
}

export function ResetPassword() {
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const { state, error, submit } = useSubmit(() => account.resetPassword(token ?? '', password));

  useEffect(() => {
    setToken(window.location.hash.slice(1));
    // Keep the one-time token out of the browser history
    window.history.replaceState(null, '', window.location.pathname);
  }, []);

  if (state === 'done') {
    return (
      <AuthFrame title="Password changed">
        <p role="status">You can sign in with your new password now.</p>
      </AuthFrame>
    );
  }
  if (token === '') {
    return (
      <AuthFrame title="This link is incomplete">
        <p>Open it from the email again, or get a new one.</p>
        <NewLink />
      </AuthFrame>
    );
  }
  return (
    <AuthFrame title="Choose a new password">
      <form onSubmit={submit} className="space-y-4">
        <ErrorNote message={error} />
        <Field label="New password" htmlFor="password" hint="At least 8 characters">
          <input
            id="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input"
          />
        </Field>
        <button type="submit" disabled={state === 'busy'} className="btn-main w-full !py-2.5">
          <Busy on={state === 'busy'} label="Saving">
            Save password
          </Busy>
        </button>
      </form>
      {error && <NewLink />}
    </AuthFrame>
  );
}
