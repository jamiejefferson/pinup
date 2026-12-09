'use client';

import { ProjectVersion, UserType } from '@/types';
import { VersionSwitcher } from './version-switcher';
import { Wordmark } from './wordmark';

interface TopBarProps {
  projectName: string;
  versions: ProjectVersion[];
  currentVersionId: string;
  onVersionChange: (versionId: string) => void;
  viewportWidth: number;
  commentCount: number;
  isPanelOpen: boolean;
  onTogglePanel: () => void;
  userType: UserType;
  /** Admin-only notice that clients see the prototype without this bar */
  toolbarHiddenForClients?: boolean;
  onLogout: () => void;
}

/**
 * Review viewer top bar, in the suite's dark mode (Jotter).
 */
export function TopBar({
  projectName,
  versions,
  currentVersionId,
  onVersionChange,
  viewportWidth,
  commentCount,
  isPanelOpen,
  onTogglePanel,
  userType,
  toolbarHiddenForClients,
  onLogout,
}: TopBarProps) {
  return (
    <header className="flex items-center gap-4 h-14 px-4 sm:px-6 bg-ground border-b border-rule">
      <Wordmark size={22} href={userType === 'admin' ? '/admin/dashboard' : undefined} />

      <div className="flex items-center gap-3 min-w-0 ml-2">
        <span className="text-[13px] leading-[18px] font-semibold text-ink truncate max-w-[220px]">
          {projectName}
        </span>
        {versions.length > 1 && (
          <VersionSwitcher
            versions={versions}
            currentVersionId={currentVersionId}
            onChange={onVersionChange}
          />
        )}
        {userType === 'admin' && <span className="pill pill-solid hidden sm:inline-flex">Admin</span>}
        {userType === 'admin' && toolbarHiddenForClients && (
          <span className="pill pill-dashed hidden md:inline-flex" title="Clients see the prototype without this bar">
            Hidden from clients
          </span>
        )}
      </div>

      <div className="ml-auto flex items-center gap-2">
        <span className="text-[12px] text-muted tabular-nums hidden md:inline mr-2">
          {viewportWidth}px
        </span>
        <button
          type="button"
          onClick={onTogglePanel}
          className="btn"
          style={isPanelOpen ? { background: 'var(--subtle-on)' } : undefined}
          aria-pressed={isPanelOpen}
          aria-label={isPanelOpen ? 'Close comments and stop commenting' : 'Open comments and start commenting'}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          Comments
          <span className="tabular-nums text-body">{commentCount}</span>
        </button>
        <button type="button" onClick={onLogout} className="btn btn-quiet">
          Sign out
        </button>
      </div>
    </header>
  );
}
