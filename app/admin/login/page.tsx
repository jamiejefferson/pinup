'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Wordmark } from '@/components/wordmark';
import { AdminLoginResponse } from '@/types';
import { PasswordInput } from '@/components/password-input';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState(false);

  // Pre-fill email from URL if provided
  useEffect(() => {
    const emailParam = searchParams.get('email');
    if (emailParam) {
      setEmail(emailParam);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data: AdminLoginResponse = await response.json();

      if (data.success) {
        router.push('/admin/dashboard');
        router.refresh();
      } else {
        setError(data.error || 'Login failed');
      }
    } catch {
      setError('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Check if email was pre-filled to auto-focus password
  const emailFromUrl = searchParams.get('email');

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="email" className="field-label">
          Email
        </label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
          autoComplete="email"
          autoFocus={!emailFromUrl}
          className="field"
        />
      </div>

      <div>
        <label htmlFor="password" className="field-label">
          Password
        </label>
        <PasswordInput
          id="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          required
          autoComplete="current-password"
          autoFocus={!!emailFromUrl}
          className="field"
        />
        <button
          type="button"
          onClick={() => {
            setShowForgotPassword(!showForgotPassword);
            setForgotSuccess(false);
          }}
          className="link t-meta mt-2"
        >
          Forgot password?
        </button>
      </div>

      {showForgotPassword && !forgotSuccess && (
        <div className="toolbar space-y-3">
          <p className="t-secondary">
            Enter your email and a team admin will reset your password.
          </p>
          <div className="flex gap-2">
            <input
              type="email"
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              placeholder="you@example.com"
              aria-label="Email for password reset"
              className="field flex-1"
            />
            <button
              type="button"
              disabled={forgotLoading || !forgotEmail}
              onClick={async () => {
                setForgotLoading(true);
                try {
                  await fetch('/api/admin/auth/forgot-password', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: forgotEmail }),
                  });
                  setForgotSuccess(true);
                } catch {
                  setForgotSuccess(true);
                } finally {
                  setForgotLoading(false);
                }
              }}
              className="btn"
            >
              {forgotLoading ? 'Sending…' : 'Send request'}
            </button>
          </div>
        </div>
      )}

      {forgotSuccess && (
        <div className="msg msg-good" role="status">
          Your request has been flagged. A team admin will reset your password.
        </div>
      )}

      {error && (
        <div className="msg msg-error" role="alert">
          {error}
        </div>
      )}

      <button type="submit" disabled={isLoading} className="btn btn-primary w-full">
        {isLoading ? (
          <>
            <span className="spin" aria-hidden="true" />
            Signing in…
          </>
        ) : (
          'Sign in'
        )}
      </button>
    </form>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen bg-ground">
      <div className="signin">
        <Wordmark href="/" />
        <h1 className="t-title-signin">Sign in to PinUp</h1>
        <p className="t-secondary mt-2 mb-8">Manage your prototypes and the feedback on them.</p>

        <Suspense
          fallback={
            <div className="space-y-5" aria-hidden="true">
              <div className="h-[66px] bg-zone rounded-lg animate-pulse" />
              <div className="h-[66px] bg-zone rounded-lg animate-pulse" />
              <div className="h-[40px] bg-zone rounded-full animate-pulse" />
            </div>
          }
        >
          <LoginForm />
        </Suspense>

        <p className="t-secondary mt-8">
          No account yet?{' '}
          <Link href="/admin/signup" className="link-action">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
