'use client';

import { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Wordmark } from '@/components/wordmark';
import { PasswordInput } from '@/components/password-input';

export default function LoginPage() {
  const router = useRouter();
  const params = useParams();
  const projectId = params.project as string;

  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, password, name }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data.error || `Login failed: ${response.status}`);
        return;
      }

      const data = await response.json();

      if (data.success) {
        router.push(`/${projectId}`);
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

  return (
    <div className="min-h-screen bg-ground">
      <div className="signin">
        <Wordmark />
        <h1 className="t-title-signin">Review this prototype</h1>
        <p className="t-secondary mt-2 mb-8">Enter the password you were sent, and the name to show on your comments.</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="password" className="field-label">
              Password
            </label>
            <PasswordInput
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Review password"
              required
              autoComplete="current-password"
              className="field"
            />
          </div>

          <div>
            <label htmlFor="name" className="field-label">
              Your name
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="How should we identify you?"
              required
              minLength={2}
              autoComplete="name"
              className="field"
            />
            <p className="field-hint">This appears on your comments.</p>
          </div>

          {error && (
            <div className="msg msg-error" role="alert">
              {error}
            </div>
          )}

          <button type="submit" disabled={isLoading} className="btn btn-primary w-full">
            {isLoading ? (
              <>
                <span className="spin" aria-hidden="true" />
                Opening the prototype…
              </>
            ) : (
              'Start reviewing'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
