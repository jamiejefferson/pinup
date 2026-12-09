'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PasswordResetRequest } from '@/types/admin';

export function ResetRequestsBanner({
  requests: initialRequests,
}: {
  requests: PasswordResetRequest[];
}) {
  const [requests, setRequests] = useState(initialRequests);
  const [dismissing, setDismissing] = useState<string | null>(null);

  async function handleDismiss(requestId: string) {
    setDismissing(requestId);
    try {
      const res = await fetch(
        `/api/admin/super/reset-requests/${requestId}`,
        { method: 'PUT' }
      );
      if (res.ok) {
        setRequests((prev) => prev.filter((r) => r.id !== requestId));
      }
    } catch {
      // ignore
    } finally {
      setDismissing(null);
    }
  }

  if (requests.length === 0) return null;

  return (
    <section className="card" style={{ borderColor: 'var(--accent)' }}>
      <h2 className="t-section dot mb-4">Password reset requests</h2>
      <div>
        {requests.map((req) => (
          <div
            key={req.id}
            className="flex items-center justify-between gap-4 py-3 border-t border-rule first:border-t-0"
          >
            <div>
              <p className="t-control font-semibold text-ink">{req.adminName}</p>
              <p className="t-meta">
                {req.adminEmail} &middot; {new Date(req.createdAt).toLocaleString('en-GB')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link href={`/admin/super/admins/${req.adminId}`} className="btn btn-sm">
                Reset password
              </Link>
              <button
                onClick={() => handleDismiss(req.id)}
                disabled={dismissing === req.id}
                className="btn btn-sm btn-quiet"
              >
                {dismissing === req.id ? 'Dismissing…' : 'Dismiss'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
