'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthFrame } from '@/components/PasswordReset';
import { Busy, ErrorNote, Field, Loading } from '@/components/ui';
import { account } from '@/lib/api';

/** Where Google sends people back to. Asks for the password once if the email address already has an account. */
export function GoogleReturn() {
  const router = useRouter();
  const started = useRef(false);
  const [connect, setConnect] = useState<{ ticket: string; email: string } | null>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (started.current) return; // the code works only once
    started.current = true;
    const query = new URLSearchParams(window.location.search);
    window.history.replaceState(null, '', window.location.pathname);
    const code = query.get('code');
    const state = query.get('state');
    if (!code || !state) {
      setError(query.get('error') === 'access_denied' ? 'You cancelled the sign-in with Google.' : 'Google sign-in did not finish.');
      return;
    }
    account
      .finishGoogle(code, state)
      .then((needed) => (needed ? setConnect(needed) : router.replace('/dashboard')))
      .catch((e: Error) => setError(e.message));
  }, [router]);

  if (connect) {
    return (
      <AuthFrame title="Connect Google">
        <p className="break-words">
          {connect.email} already has a FixBefore account. Enter its password once. After that you can sign in either way.
        </p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError(null);
            try {
              await account.connectGoogle(connect.ticket, password);
              router.replace('/dashboard');
            } catch (err) {
              setError((err as Error).message);
              setBusy(false);
            }
          }}
          className="space-y-4"
        >
          <ErrorNote message={error} />
          <input type="hidden" autoComplete="username" value={connect.email} readOnly />
          <Field label="FixBefore password" htmlFor="password">
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
            />
          </Field>
          <button type="submit" disabled={busy} className="btn-main w-full !py-2.5">
            <Busy on={busy} label="Connecting">
              Connect and sign in
            </Busy>
          </button>
        </form>
      </AuthFrame>
    );
  }
  return (
    <AuthFrame title={error ? 'Not signed in' : 'Signing in'}>
      {error ? (
        <>
          <ErrorNote message={error} />
          <Link href="/login" className="btn-main w-full !py-2.5">
            Try again
          </Link>
        </>
      ) : (
        <Loading>Checking with Google</Loading>
      )}
    </AuthFrame>
  );
}
