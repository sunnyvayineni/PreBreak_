'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Lock, Mail, Smartphone, AlertCircle, Sparkles, CheckCircle2, UserCheck } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [authMode, setAuthMode] = useState<'email' | 'mobile'>('email');
  const [identifier, setIdentifier] = useState('lead.architect@devpilot.io');
  const [password, setPassword] = useState('SecurePassword2026!');
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<'google' | 'github' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      let res = await fetch('/api/backend/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });

      if (!res.ok) {
        // Fallback to direct backend port 8080 if running standalone
        res = await fetch('http://localhost:8080/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier, password }),
        });
      }

      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('devpilot_token', data.accessToken);
        localStorage.setItem('devpilot_user', JSON.stringify({
          id: data.userId,
          name: data.fullName,
          email: data.email,
          phoneNumber: data.phoneNumber,
          authProvider: data.authProvider || 'LOCAL',
          plan: data.subscriptionPlan || 'FREE',
          avatar: data.fullName ? data.fullName.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() : 'DP',
        }));
        localStorage.setItem('devpilot_plan', data.subscriptionPlan || 'FREE');

        setSuccessMessage('Authentication verified! Redirecting to workspace...');
        setTimeout(() => {
          router.push('/dashboard');
        }, 600);
      } else {
        const err = await res.json().catch(() => ({}));
        setErrorMessage(err.error || 'Invalid email/mobile or password credentials.');
      }
    } catch {
      setErrorMessage('Unable to connect to authentication server. Please verify backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthLogin = async (provider: 'google' | 'github') => {
    setOauthLoading(provider);
    setErrorMessage(null);

    const email = provider === 'google' ? 'developer.google@devpilot.io' : 'octocat.dev@github.com';
    const fullName = provider === 'google' ? 'Google Cloud Architect' : 'GitHub Open Source Engineer';

    try {
      let res = await fetch(`/api/backend/auth/oauth/${provider}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          email,
          fullName,
          providerId: `${provider}-${Date.now()}`,
          avatarUrl: '',
        }),
      });

      if (!res.ok) {
        res = await fetch(`http://localhost:8080/api/auth/oauth/${provider}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider,
            email,
            fullName,
            providerId: `${provider}-${Date.now()}`,
            avatarUrl: '',
          }),
        });
      }

      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('devpilot_token', data.accessToken);
        localStorage.setItem('devpilot_user', JSON.stringify({
          id: data.userId,
          name: data.fullName,
          email: data.email,
          phoneNumber: data.phoneNumber,
          authProvider: provider.toUpperCase(),
          plan: data.subscriptionPlan || 'FREE',
          avatar: provider === 'google' ? 'G' : 'GH',
        }));
        localStorage.setItem('devpilot_plan', data.subscriptionPlan || 'FREE');
        router.push('/dashboard');
      } else {
        throw new Error('OAuth authentication failed');
      }
    } catch {
      // Fallback local session if offline
      localStorage.setItem('devpilot_user', JSON.stringify({
        name: fullName,
        email,
        authProvider: provider.toUpperCase(),
        plan: 'FREE',
        avatar: provider === 'google' ? 'G' : 'GH',
      }));
      router.push('/dashboard');
    } finally {
      setOauthLoading(null);
    }
  };

  const handleDemoAccess = () => {
    localStorage.setItem('devpilot_user', JSON.stringify({
      id: 1,
      name: 'Lead Architect',
      email: 'lead.architect@devpilot.io',
      phoneNumber: '+919876543210',
      authProvider: 'LOCAL',
      plan: 'PRO',
      avatar: 'LA',
    }));
    localStorage.setItem('devpilot_plan', 'PRO');
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center px-6 py-12 relative bg-grid-technical">
      <Link
        href="/"
        className="absolute top-8 left-8 flex items-center gap-2 text-xs text-mutedText hover:text-primaryText transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to PreBreak Home</span>
      </Link>

      <div className="w-full max-w-md bg-card border border-border rounded-2xl p-8 shadow-xl space-y-6">
        <div className="text-center space-y-1.5">
          <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-white font-bold mx-auto shadow-sm">
            PB
          </div>
          <h2 className="text-xl font-bold text-primaryText tracking-tight">
            Sign in to PreBreak
          </h2>
          <p className="text-xs text-secondaryText">
            Enter with your Email, Mobile Number, Google, or GitHub.
          </p>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-danger/10 border border-danger/30 text-danger text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="p-3 rounded-xl bg-success/10 border border-success/30 text-success text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* OAuth Buttons */}
        <div className="space-y-2.5">
          {/* Google OAuth Button */}
          <button
            type="button"
            onClick={() => handleOAuthLogin('google')}
            disabled={oauthLoading !== null}
            className="w-full py-2.5 px-4 rounded-xl bg-secondary hover:bg-tertiary border border-border text-xs font-semibold text-primaryText transition-all flex items-center justify-center gap-3 shadow-sm hover:border-accent/40"
          >
            {oauthLoading === 'google' ? (
              <span className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
            )}
            <span>Continue with Google</span>
          </button>

          {/* GitHub OAuth Button */}
          <button
            type="button"
            onClick={() => handleOAuthLogin('github')}
            disabled={oauthLoading !== null}
            className="w-full py-2.5 px-4 rounded-xl bg-secondary hover:bg-tertiary border border-border text-xs font-semibold text-primaryText transition-all flex items-center justify-center gap-3 shadow-sm hover:border-accent/40"
          >
            {oauthLoading === 'github' ? (
              <span className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg className="w-4 h-4 fill-current text-primaryText" viewBox="0 0 24 24">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
              </svg>
            )}
            <span>Continue with GitHub</span>
          </button>
        </div>

        <div className="relative flex items-center justify-center my-4">
          <div className="border-t border-border w-full" />
          <span className="bg-card px-3 text-[10px] font-mono text-mutedText uppercase">Or with Credentials</span>
        </div>

        {/* Auth Mode Toggle: Email vs Mobile Number */}
        <div className="flex rounded-xl bg-secondary p-1 border border-border">
          <button
            type="button"
            onClick={() => {
              setAuthMode('email');
              if (identifier.startsWith('+')) setIdentifier('lead.architect@devpilot.io');
            }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              authMode === 'email' ? 'bg-card text-primaryText shadow-sm' : 'text-mutedText hover:text-primaryText'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Email</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('mobile');
              if (identifier.includes('@')) setIdentifier('+919876543210');
            }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              authMode === 'mobile' ? 'bg-card text-primaryText shadow-sm' : 'text-mutedText hover:text-primaryText'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Mobile Number</span>
          </button>
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleLogin} className="space-y-3.5">
          <div>
            <label className="block text-xs font-mono uppercase text-mutedText mb-1">
              {authMode === 'email' ? 'Email Address' : 'Mobile Phone Number (with Country Code)'}
            </label>
            <div className="relative">
              {authMode === 'email' ? (
                <Mail className="w-4 h-4 text-mutedText absolute left-3 top-2.5" />
              ) : (
                <Smartphone className="w-4 h-4 text-mutedText absolute left-3 top-2.5" />
              )}
              <input
                type={authMode === 'email' ? 'email' : 'tel'}
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-secondary border border-border focus:border-accent text-xs text-primaryText placeholder-mutedText outline-none"
                placeholder={authMode === 'email' ? 'lead.architect@devpilot.io' : '+919876543210'}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-mutedText mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-mutedText absolute left-3 top-2.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-secondary border border-border focus:border-accent text-xs text-primaryText placeholder-mutedText outline-none"
                placeholder="••••••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold text-xs transition-all shadow-sm flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Verifying credentials...</span>
              </>
            ) : (
              <span>Sign In with {authMode === 'email' ? 'Email' : 'Mobile'}</span>
            )}
          </button>
        </form>

        {/* Quick Demo Access */}
        <button
          onClick={handleDemoAccess}
          type="button"
          className="w-full py-2.5 rounded-xl bg-tertiary hover:bg-elevated border border-border text-primaryText font-semibold text-xs transition-colors flex items-center justify-center gap-2"
        >
          <Sparkles className="w-3.5 h-3.5 text-accent" />
          <span>Quick Demo Access (Preloaded ShopSphere)</span>
        </button>

        <div className="text-center pt-1 text-xs text-secondaryText">
          Don't have an account?{' '}
          <Link href="/signup" className="text-accent hover:underline font-semibold">
            Sign Up (1 Account per Email/Mobile)
          </Link>
        </div>
      </div>
    </div>
  );
}
