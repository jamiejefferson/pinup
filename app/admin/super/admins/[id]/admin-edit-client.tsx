'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AdminHeader } from '@/components/admin-header';
import { Admin } from '@/types/admin';
import { ProjectWithOwner } from '@/lib/projects-db';
import { PasswordInput } from '@/components/password-input';

interface AdminEditClientProps {
  admin: Admin;
  projects: ProjectWithOwner[];
  currentAdminId: string;
  /** Signed-in super admin's name, for the header */
  currentAdminName: string;
}

export function AdminEditClient({
  admin,
  projects,
  currentAdminId,
  currentAdminName,
}: AdminEditClientProps) {
  const router = useRouter();
  const [name, setName] = useState(admin.name);
  const [email, setEmail] = useState(admin.email);
  const [isActive, setIsActive] = useState(admin.isActive);
  const [isSuperAdmin, setIsSuperAdmin] = useState(admin.isSuperAdmin);
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const isSelf = admin.id === currentAdminId;

  const handleSave = async () => {
    setError('');
    setIsSaving(true);

    try {
      const response = await fetch(`/api/admin/super/admins/${admin.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          isActive,
          isSuperAdmin,
          newPassword: newPassword || undefined,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        router.refresh();
        setNewPassword('');
      } else {
        setError(data.error || 'Failed to update admin');
      }
    } catch {
      setError('An error occurred. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);

    try {
      const response = await fetch(`/api/admin/super/admins/${admin.id}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (response.ok && data.success) {
        router.push('/admin/super/admins');
      } else {
        setError(data.error || 'Failed to delete admin');
        setShowDeleteConfirm(false);
      }
    } catch {
      setError('An error occurred. Please try again.');
      setShowDeleteConfirm(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-screen">
      <AdminHeader name={currentAdminName} isSuperAdmin active="team" />

      <main className="app-main">
        <div>
          <Link href="/admin/super/admins" className="link t-secondary">
            ← Back
          </Link>
          <h1 className="t-title mt-4">Edit admin</h1>
          <p className="t-secondary mt-2">{admin.email}</p>
        </div>

        <section className="card max-w-[640px]">
          <h2 className="t-section mb-6">Account details</h2>

          {error && <div className="msg msg-error mb-6">{error}</div>}

          <div className="space-y-5">
            <div>
              <label htmlFor="admin-name" className="field-label">
                Name
              </label>
              <input
                id="admin-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="field"
              />
            </div>

            <div>
              <label htmlFor="admin-email" className="field-label">
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="field-label">
                New password
              </label>
              <PasswordInput
                id="admin-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Leave blank to keep current password"
                className="field"
              />
              {newPassword && newPassword.length < 8 && (
                <p className="field-hint text-ink dot">Password must be at least 8 characters</p>
              )}
            </div>

            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-3">
                <input
                  id="isActive"
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  disabled={isSelf}
                  className="w-4 h-4 accent-[var(--ink)] disabled:opacity-50"
                />
                <label htmlFor="isActive" className={`t-control ${isSelf ? 'text-muted' : 'text-ink'}`}>
                  Account active
                  {isSelf && ' (cannot deactivate yourself)'}
                </label>
              </div>

              <div className="flex items-center gap-3">
                <input
                  id="isSuperAdmin"
                  type="checkbox"
                  checked={isSuperAdmin}
                  onChange={(e) => setIsSuperAdmin(e.target.checked)}
                  disabled={isSelf}
                  className="w-4 h-4 accent-[var(--ink)] disabled:opacity-50"
                />
                <label htmlFor="isSuperAdmin" className={`t-control ${isSelf ? 'text-muted' : 'text-ink'}`}>
                  Super admin privileges
                  {isSelf && ' (cannot demote yourself)'}
                </label>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={handleSave}
                disabled={isSaving || (newPassword.length > 0 && newPassword.length < 8)}
                className="btn btn-primary"
              >
                {isSaving ? (
                  <>
                    <span className="spin" aria-hidden="true" />
                    Saving…
                  </>
                ) : (
                  'Save changes'
                )}
              </button>
            </div>
          </div>
        </section>

        <section>
          <h2 className="t-section mb-4">Projects ({projects.length})</h2>

          {projects.length === 0 ? (
            <p className="t-secondary">This admin hasn&apos;t created any projects yet.</p>
          ) : (
            <ul className="border-t border-rule max-w-[640px]">
              {projects.map((project) => (
                <li key={project.id} className="flex items-center justify-between py-4 border-b border-rule">
                  <div>
                    <p className="t-control font-semibold text-ink">{project.name}</p>
                    <p className="t-meta font-mono">/{project.id}</p>
                  </div>
                  <span className="pill pill-plain">
                    {project.versions.length} version{project.versions.length !== 1 ? 's' : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {!isSelf && (
          <section className="card max-w-[640px]">
            <h2 className="t-section mb-2">Delete this admin</h2>
            <p className="t-secondary mb-4">
              Deleting this admin will remove their account. Their projects will remain but
              will need to be reassigned.
            </p>

            {showDeleteConfirm ? (
              <div className="flex items-center gap-3">
                <button onClick={handleDelete} disabled={isDeleting} className="btn">
                  {isDeleting ? (
                    <>
                      <span className="spin" aria-hidden="true" />
                      Deleting admin…
                    </>
                  ) : (
                    'Yes, delete admin'
                  )}
                </button>
                <button onClick={() => setShowDeleteConfirm(false)} className="btn btn-quiet">
                  Cancel
                </button>
              </div>
            ) : (
              <button onClick={() => setShowDeleteConfirm(true)} className="btn">
                Delete admin
              </button>
            )}
          </section>
        )}

        <section className="max-w-[640px]">
          <h2 className="t-section mb-4">Account info</h2>
          <dl className="t-secondary border-t border-rule">
            <div className="flex justify-between py-3 border-b border-rule">
              <dt className="text-muted">Created</dt>
              <dd className="text-ink">{new Date(admin.createdAt).toLocaleDateString()}</dd>
            </div>
            <div className="flex justify-between py-3 border-b border-rule">
              <dt className="text-muted">Last login</dt>
              <dd className="text-ink">
                {admin.lastLoginAt ? new Date(admin.lastLoginAt).toLocaleDateString() : 'Never'}
              </dd>
            </div>
            <div className="flex justify-between py-3 border-b border-rule">
              <dt className="text-muted">Admin ID</dt>
              <dd className="text-ink t-mono">{admin.id}</dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  );
}
