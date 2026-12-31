'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthLayout } from '@/components/AuthLayout';
import { Busy, ErrorNote, Field } from '@/components/ui';
import { account } from '@/lib/api';

/** Sign in and sign up. One box takes either an email address or a mobile number. */
export function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [options, setOptions] = useState({ passwordReset: false, google: false });
  // The free host of the sign-in service sleeps when nobody uses it
  const [awake, setAwake] = useState(!process.env.ONLINE);
  const isNew = mode === 'signup';

  useEffect(() => {
    if (process.env.DEMO_ONLY) return;
    let open = true;
    const start = Date.now();
    const ask = async (): Promise<void> => {
      try {
        const answer = await account.options();
        if (!open) return;
        setOptions(answer);
        setAwake(true);
      } catch {
        if (!open || !process.env.ONLINE) return;
        if (Date.now() - start > 5 * 60_000) {
          setError('The sign-in service does not answer. Please try again later. The demo works without it.');
          return;
        }
        setTimeout(ask, 3000);
      }
    };
    ask();
    return () => {
      open = false;
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const id = identifier.trim();
    const isEmail = id.includes('@');
    if (isNew && !isEmail && id.replace(/\D/g, '').length < 8) {
      setError('Enter an email address, or a mobile number with its country code.');
      return;
    }
    setBusy(true);
    try {
      if (isNew) {
        await account.register({ fullName: name.trim(), password, ...(isEmail ? { email: id } : { phoneNumber: id }) });
        router.push('/dashboard/projects');
      } else {
        await account.login(id, password);
        router.push('/dashboard');
      }
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  if (process.env.DEMO_ONLY) {
    return (
      <AuthLayout>
        <h1 className="text-3xl font-bold">Accounts are not online yet</h1>
        <p>The demo works without one. To check your own code, run PreBreak on your computer.</p>
        <Link href="/dashboard" className="btn-main w-full !py-2.5">
          Try the demo
        </Link>
        <a href="https://github.com/sunnyvayineni/PreBreak_#quick-start-docker-compose" className="btn-quiet w-full !py-2.5">
          Run it with your own code
        </a>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div>
        <h1 className="text-3xl font-bold">{isNew ? 'Create your account' : 'Sign in'}</h1>
        <p className="mt-1.5">{isNew ? 'You need one to import your own code. It is free.' : 'Open your projects.'}</p>
      </div>
      {options.google && (
        <div className="space-y-5">
          <a href="/api/backend/auth/google/start" className="btn-quiet w-full !py-2.5">
            Continue with Google
          </a>
          <p className="text-center text-sm text-faint">or use a password</p>
        </div>
      )}
      <form onSubmit={submit} className="space-y-4">
        <ErrorNote message={error} />
        {!awake && !error && (
          <p role="status" className="text-sm">
            The sign-in service is waking up. This can take a minute or two.
          </p>
        )}
        {isNew && (
          <Field label="Name" htmlFor="name">
            <input
              id="name"
              required
              autoComplete="name"
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
            />
          </Field>
        )}
        <Field
          label="Email or mobile number"
          htmlFor="identifier"
          hint={isNew ? 'For a mobile number, include the country code: +91 98765 43210' : undefined}
        >
          <input
            id="identifier"
            required
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className="input"
          />
        </Field>
        <Field label="Password" htmlFor="password" hint={isNew ? 'At least 8 characters' : undefined}>
          <div className="relative">
            <input
              id="password"
              required
              type={visible ? 'text' : 'password'}
              autoComplete={isNew ? 'new-password' : 'current-password'}
              minLength={isNew ? 8 : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input !pr-16"
            />
            <button
              type="button"
              onClick={() => setVisible(!visible)}
              aria-pressed={visible}
              aria-label="Show password"
              className="absolute inset-y-0 right-0 px-3 text-sm font-semibold text-accent"
            >
              {visible ? 'Hide' : 'Show'}
            </button>
          </div>
        </Field>
        <button type="submit" disabled={busy || !awake} className="btn-main w-full !py-2.5">
          <Busy on={busy} label={isNew ? 'Creating account' : 'Signing in'}>
            {isNew ? 'Create account' : 'Sign in'}
          </Busy>
        </button>
      </form>
      {!isNew && options.passwordReset && (
        <Link href="/forgot" className="link w-fit text-sm">
          Forgot your password?
        </Link>
      )}
      <p className="text-sm">
        {isNew ? 'Already have an account? ' : 'New here? '}
        <Link href={isNew ? '/login' : '/signup'} className="link">
          {isNew ? 'Sign in' : 'Create an account'}
        </Link>
        {', or '}
        <Link href="/dashboard" className="link">
          look around the demo
        </Link>
        .
      </p>
    </AuthLayout>
  );
}
