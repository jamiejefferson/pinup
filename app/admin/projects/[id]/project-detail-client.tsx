'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ProjectWithOwner } from '@/lib/projects-db';

interface ProjectDetailClientProps {
  project: ProjectWithOwner;
}

export function ProjectDetailClient({ project }: ProjectDetailClientProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(project.name);
  const [clientPassword, setClientPassword] = useState(project.clientPassword);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [error, setError] = useState('');

  // Client link: the origin is only known in the browser, so fill it in after mount
  const [origin, setOrigin] = useState('');
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);
  const clientLink = `${origin}/${project.id}/login`;

  // Toolbar toggle: saves as soon as it changes
  const [showToolbar, setShowToolbar] = useState(project.showClientToolbar);
  const [toolbarSaving, setToolbarSaving] = useState(false);
  const [toolbarError, setToolbarError] = useState('');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(clientLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleToolbarToggle = async () => {
    const next = !showToolbar;
    setShowToolbar(next);
    setToolbarSaving(true);
    setToolbarError('');

    try {
      const response = await fetch(`/api/admin/projects/${project.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ showClientToolbar: next }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Save failed');
      }
      router.refresh();
    } catch {
      setShowToolbar(!next);
      setToolbarError('PinUp could not save that change, so clients still see what they saw before. Try again.');
    } finally {
      setToolbarSaving(false);
    }
  };

  const handleSave = async () => {
    setError('');
    setIsSaving(true);

    try {
      const response = await fetch(`/api/admin/projects/${project.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, clientPassword }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setIsEditing(false);
        router.refresh();
      } else {
        setError(data.error || 'PinUp could not save the project. Try again.');
      }
    } catch {
      setError('PinUp could not reach the server. Check your connection and try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);

    try {
      const response = await fetch(`/api/admin/projects/${project.id}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (response.ok && data.success) {
        router.push('/admin/dashboard');
      } else {
        setError(data.error || 'PinUp could not delete the project. Try again.');
        setShowDeleteConfirm(false);
      }
    } catch {
      setError('PinUp could not reach the server. Check your connection and try again.');
      setShowDeleteConfirm(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      {/* Client access: the link, and whether clients get the toolbar */}
      <section aria-labelledby="client-access">
        <h2 id="client-access" className="t-section mb-4">Client access</h2>
        <div className="card space-y-6">
          <div>
            <p className="field-label">Client link</p>
            <div className="flex flex-wrap items-center gap-3">
              <code className="t-mono text-ink bg-zone rounded-[8px] px-3 py-2 break-all">
                {clientLink}
              </code>
              <button type="button" onClick={handleCopy} className="btn btn-sm" disabled={!origin}>
                {copied ? 'Copied' : 'Copy link'}
              </button>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <button
              type="button"
              role="switch"
              id="toolbar-switch"
              aria-checked={showToolbar}
              aria-describedby="toolbar-hint"
              onClick={handleToolbarToggle}
              disabled={toolbarSaving}
              className="switch mt-0.5"
            >
              <span className="sr-only">Show the PinUp toolbar to clients</span>
            </button>
            <div>
              <label htmlFor="toolbar-switch" className="t-control font-semibold text-ink cursor-pointer">
                Show the PinUp toolbar to clients
              </label>
              <p id="toolbar-hint" className="t-secondary mt-1 max-w-[560px]">
                {showToolbar
                  ? 'Clients see the top bar with the version switcher and the Comments button, so they can pin comments.'
                  : 'The client link opens the prototype on its own, full screen, with no top bar and no way to comment. You still see the bar when you sign in as an admin.'}
              </p>
              {toolbarError && <p className="msg msg-error mt-3" role="alert">{toolbarError}</p>}
            </div>
          </div>

          <div>
            <p className="field-label">Client password</p>
            <p className="t-mono text-ink">{project.clientPassword}</p>
          </div>
        </div>
      </section>

      {/* Details */}
      <section aria-labelledby="details">
        <div className="flex items-center justify-between mb-4">
          <h2 id="details" className="t-section">Details</h2>
          {!isEditing && (
            <button type="button" onClick={() => setIsEditing(true)} className="btn btn-sm">
              Edit
            </button>
          )}
        </div>

        <div className="card">
          {error && <p className="msg msg-error mb-5" role="alert">{error}</p>}

          {isEditing ? (
            <div className="space-y-5">
              <div>
                <label htmlFor="project-name" className="field-label">Project name</label>
                <input
                  id="project-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="client-password" className="field-label">Client password</label>
                <input
                  id="client-password"
                  type="text"
                  value={clientPassword}
                  onChange={(e) => setClientPassword(e.target.value)}
                  className="field"
                />
                <p className="field-hint">At least 4 characters. Clients already signed in stay signed in.</p>
              </div>
              <div className="flex items-center gap-3 pt-1">
                <button type="button" onClick={handleSave} disabled={isSaving} className="btn btn-primary">
                  {isSaving ? (
                    <>
                      <span className="spin" aria-hidden="true" />
                      Saving
                    </>
                  ) : (
                    'Save changes'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setName(project.name);
                    setClientPassword(project.clientPassword);
                    setError('');
                  }}
                  className="btn btn-quiet"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <dl className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-x-6 gap-y-4">
              <dt className="t-meta">Project name</dt>
              <dd className="t-control text-ink">{project.name}</dd>
              <dt className="t-meta">Project ID</dt>
              <dd className="t-mono text-ink">/{project.id}</dd>
            </dl>
          )}
        </div>
      </section>

      {/* Versions */}
      <section aria-labelledby="versions">
        <div className="flex items-center justify-between mb-4">
          <h2 id="versions" className="t-section">Versions</h2>
          {project.versions.length > 0 && (
            <a href={`/admin/projects/${project.id}/upload`} className="btn btn-primary">
              Upload a version
            </a>
          )}
        </div>

        {project.versions.length === 0 ? (
          <div className="card">
            <p className="t-control text-ink font-semibold">No versions yet</p>
            <p className="t-secondary mt-1 mb-5">
              Upload a ZIP of your built prototype. Clients see the newest version first.
            </p>
            <a href={`/admin/projects/${project.id}/upload`} className="btn btn-primary">
              Upload the first version
            </a>
          </div>
        ) : (
          <div className="card !p-0">
            <table className="table">
              <thead>
                <tr>
                  <th className="!pl-6 w-16">No.</th>
                  <th>Label</th>
                  <th className="hidden sm:table-cell">Address</th>
                  <th className="!pr-6 text-right"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {project.versions.map((version, index) => (
                  <tr key={version.id}>
                    <td className="!pl-6 tabular-nums text-muted">{index + 1}</td>
                    <td className="text-ink font-semibold">
                      {version.label}
                      {index === project.versions.length - 1 && (
                        <span className="pill pill-solid ml-2 align-middle">Latest</span>
                      )}
                    </td>
                    <td className="hidden sm:table-cell t-mono text-muted break-all">{version.url}</td>
                    <td className="!pr-6 text-right">
                      <a href={version.url} target="_blank" rel="noopener noreferrer" className="link-action">
                        Preview
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Delete */}
      <section aria-labelledby="delete-project">
        <h2 id="delete-project" className="t-section mb-4">Delete this project</h2>
        <div className="card">
          <p className="t-secondary mb-5 max-w-[560px]">
            Deleting removes every version, every comment and every uploaded file. Clients lose access straight away, and it cannot be undone.
          </p>

          {showDeleteConfirm ? (
            <div className="msg msg-error flex flex-wrap items-center gap-3">
              <span className="flex-1 min-w-[200px]">Delete {project.name} and everything in it?</span>
              <button type="button" onClick={handleDelete} disabled={isDeleting} className="btn">
                {isDeleting ? (
                  <>
                    <span className="spin" aria-hidden="true" />
                    Deleting
                  </>
                ) : (
                  'Yes, delete it'
                )}
              </button>
              <button type="button" onClick={() => setShowDeleteConfirm(false)} className="btn btn-quiet">
                Keep it
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setShowDeleteConfirm(true)} className="btn">
              Delete project
            </button>
          )}
        </div>
      </section>
    </>
  );
}
