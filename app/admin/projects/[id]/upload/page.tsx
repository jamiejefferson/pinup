'use client';

import { useState, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Wordmark } from '@/components/wordmark';

export default function UploadVersionPage() {
  const router = useRouter();
  const params = useParams();
  const projectId = params.id as string;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [label, setLabel] = useState('');
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileSelect = (selectedFile: File) => {
    if (!selectedFile.name.endsWith('.zip')) {
      setError('Please select a ZIP file');
      return;
    }

    // 50MB limit
    if (selectedFile.size > 50 * 1024 * 1024) {
      setError('File size must be less than 50MB');
      return;
    }

    setFile(selectedFile);
    setError('');

    // Auto-generate label if empty
    if (!label) {
      const baseName = selectedFile.name.replace('.zip', '');
      setLabel(baseName);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      handleFileSelect(droppedFile);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!file) {
      setError('Please select a ZIP file');
      return;
    }

    if (!label.trim()) {
      setError('Please enter a version label');
      return;
    }

    setError('');
    setIsUploading(true);
    setUploadProgress(5);

    try {
      // Phase 1: Get signed upload URL from server
      const urlRes = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: file.name }),
      });

      if (!urlRes.ok) {
        const urlData = await urlRes.json();
        throw new Error(urlData.error || 'Failed to get upload URL');
      }

      const { signedUrl, path } = await urlRes.json();
      setUploadProgress(10);

      // Phase 2: Upload file directly to Supabase Storage (10-60%)
      const uploadRes = await fetch(signedUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/zip' },
        body: file,
      });

      if (!uploadRes.ok) {
        throw new Error('Failed to upload file');
      }

      setUploadProgress(60);

      // Phase 3: Tell server to process the uploaded file (60-90%)
      const response = await fetch(`/api/admin/projects/${projectId}/versions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storagePath: path, label: label.trim() }),
      });

      setUploadProgress(90);

      const data = await response.json();

      if (response.ok && data.success) {
        setUploadProgress(100);
        router.push(`/admin/projects/${projectId}`);
      } else {
        setError(data.error || 'Failed to upload version');
        setUploadProgress(0);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred. Please try again.');
      setUploadProgress(0);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen">
      <header className="app-header">
        <Wordmark href="/admin/dashboard" />
      </header>

      <main className="app-main">
        <div>
          <Link href={`/admin/projects/${projectId}`} className="link t-secondary">
            ← Back
          </Link>
          <h1 className="t-title mt-4">Upload a new version</h1>
          <p className="t-meta mt-2 font-mono">/{projectId}</p>
        </div>

        <div className="card max-w-[640px]">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <span className="field-label">Prototype ZIP file</span>
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
                className={`relative rounded-[16px] p-8 text-center cursor-pointer transition-colors ${
                  isDragging || file
                    ? 'border-[1.5px] border-solid border-ink bg-zone'
                    : 'border-[1.5px] border-dashed border-outline hover:border-ink'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".zip"
                  onChange={(e) => {
                    const selectedFile = e.target.files?.[0];
                    if (selectedFile) {
                      handleFileSelect(selectedFile);
                    }
                  }}
                  className="sr-only"
                />

                {file ? (
                  <div>
                    <p className="t-body font-semibold">{file.name}</p>
                    <p className="t-secondary mt-1">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                    <p className="t-meta mt-3 underline underline-offset-[3px]">Click to change file</p>
                  </div>
                ) : (
                  <div>
                    <svg
                      className="w-10 h-10 mx-auto mb-3 text-muted"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                      />
                    </svg>
                    <p className="t-body font-semibold">Drop your ZIP file here</p>
                    <p className="t-secondary mt-1">or click to browse</p>
                    <p className="t-meta mt-3">ZIP must contain an index.html file (max 50MB)</p>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="label" className="field-label">
                Version label
              </label>
              <input
                id="label"
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="V1 - Initial Concept"
                required
                className="field"
              />
              <p className="field-hint">
                A descriptive label for this version (e.g., &quot;V2 - Post-feedback&quot;)
              </p>
            </div>

            {error && <div className="msg msg-error">{error}</div>}

            {isUploading && (
              <div className="space-y-2" role="status">
                <div className="flex items-center justify-between t-secondary">
                  <span className="flex items-center gap-2">
                    <span className="spinner" aria-hidden="true" />
                    {uploadProgress < 60 ? 'Uploading file...' : uploadProgress < 100 ? 'Processing...' : 'Done!'}
                  </span>
                  <span className="text-ink">{uploadProgress}%</span>
                </div>
                <div className="h-1 bg-zone rounded-full overflow-hidden">
                  <div
                    className="h-full bg-ink transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-rule">
              <Link href={`/admin/projects/${projectId}`} className="btn btn-quiet">
                Cancel
              </Link>
              <button type="submit" disabled={isUploading || !file} className="btn btn-primary">
                {isUploading ? (
                  <>
                    <span className="spin" aria-hidden="true" />
                    Uploading…
                  </>
                ) : (
                  'Upload version'
                )}
              </button>
            </div>
          </form>
        </div>

        <div className="toolbar max-w-[640px]">
          <h2 className="t-kind mb-2">ZIP file requirements</h2>
          <ul className="t-secondary space-y-1 list-disc list-inside">
            <li>Must contain an <code className="t-mono text-ink">index.html</code> file at the root</li>
            <li>All assets (CSS, JS, images) should use relative paths</li>
            <li>Allowed file types: HTML, CSS, JS, images, fonts, video, audio</li>
            <li>Maximum file size: 50MB</li>
          </ul>
        </div>
      </main>
    </div>
  );
}
