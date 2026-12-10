'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Wordmark } from '@/components/wordmark';
import { PasswordInput } from '@/components/password-input';

export default function NewAdminPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/admin/super/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          isSuperAdmin,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        router.push('/admin/super/admins');
      } else {
        setError(data.error || 'Failed to create admin');
      }
    } catch {
      setError('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      <header className="app-header">
        <Wordmark href="/admin/dashboard" />
      </header>

      <main className="app-main">
        <div>
          <Link href="/admin/super/admins" className="link t-secondary">
            ← Back
          </Link>
          <h1 className="t-title mt-4">New admin</h1>
          <p className="t-secondary mt-2">Add a new admin account to the system</p>
        </div>

        <div className="card max-w-[640px]">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="name" className="field-label">
                Name
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Smith"
                required
                className="field"
              />
            </div>

            <div>
              <label htmlFor="email" className="field-label">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="john@example.com"
                required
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
                minLength={8}
                className="field"
              />
              <p className="field-hint">Must be at least 8 characters</p>
            </div>

            <div className="flex items-center gap-3">
              <input
                id="isSuperAdmin"
                type="checkbox"
                checked={isSuperAdmin}
                onChange={(e) => setIsSuperAdmin(e.target.checked)}
                className="w-4 h-4 accent-[var(--ink)]"
              />
              <label htmlFor="isSuperAdmin" className="t-control text-ink">
                Grant super admin privileges
              </label>
            </div>

            {error && <div className="msg msg-error">{error}</div>}

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-rule">
              <Link href="/admin/super/admins" className="btn btn-quiet">
                Cancel
              </Link>
              <button type="submit" disabled={isLoading} className="btn btn-primary">
                {isLoading ? (
                  <>
                    <span className="spin" aria-hidden="true" />
                    Creating admin…
                  </>
                ) : (
                  'Create admin'
                )}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
