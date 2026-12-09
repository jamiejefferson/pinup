'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Wordmark } from '@/components/wordmark';

export default function NewProjectPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [projectId, setProjectId] = useState('');
  const [clientPassword, setClientPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Auto-generate project ID from name
  const handleNameChange = (newName: string) => {
    setName(newName);
    // Only auto-generate if user hasn't manually edited the ID
    if (!projectId || projectId === generateSlug(name)) {
      setProjectId(generateSlug(newName));
    }
  };

  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 50);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/admin/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: projectId,
          name: name.trim(),
          clientPassword,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        router.push(`/admin/projects/${data.project.id}`);
      } else {
        setError(data.error || 'Failed to create project');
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
          <Link href="/admin/dashboard" className="link t-secondary">
            ← Back
          </Link>
          <h1 className="t-title mt-4">New project</h1>
          <p className="t-secondary mt-2">Set up a prototype for feedback collection.</p>
        </div>

        <div className="card max-w-[640px]">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="name" className="field-label">
                Project name
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Hotel Booking Prototype"
                required
                className="field"
              />
              <p className="field-hint">A friendly name for your project</p>
            </div>

            <div>
              <label htmlFor="projectId" className="field-label">
                Project ID
              </label>
              <div className="flex items-stretch max-w-[480px]">
                <span className="flex items-center px-3 bg-zone border border-r-0 border-outline rounded-l-[8px] t-secondary">
                  /
                </span>
                <input
                  id="projectId"
                  type="text"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                  placeholder="hotel-booking"
                  required
                  pattern="[a-z0-9-]+"
                  minLength={3}
                  maxLength={50}
                  className="field rounded-l-none font-mono"
                />
              </div>
              <p className="field-hint">
                URL-friendly identifier (lowercase letters, numbers, hyphens only)
              </p>
            </div>

            <div>
              <label htmlFor="clientPassword" className="field-label">
                Client password
              </label>
              <input
                id="clientPassword"
                type="text"
                value={clientPassword}
                onChange={(e) => setClientPassword(e.target.value)}
                placeholder="review-2025"
                required
                minLength={4}
                className="field"
              />
              <p className="field-hint">
                Clients will use this password to access the project (at least 4 characters)
              </p>
            </div>

            {error && <div className="msg msg-error">{error}</div>}

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-rule">
              <Link href="/admin/dashboard" className="btn btn-quiet">
                Cancel
              </Link>
              <button type="submit" disabled={isLoading} className="btn btn-primary">
                {isLoading ? (
                  <>
                    <span className="spin" aria-hidden="true" />
                    Creating project…
                  </>
                ) : (
                  'Create project'
                )}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
