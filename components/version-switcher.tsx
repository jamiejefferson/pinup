'use client';

import { ProjectVersion } from '@/types';

interface VersionSwitcherProps {
  versions: ProjectVersion[];
  currentVersionId: string;
  onChange: (versionId: string) => void;
}

/**
 * Dropdown to switch between prototype versions
 */
export function VersionSwitcher({ versions, currentVersionId, onChange }: VersionSwitcherProps) {
  return (
    <select
      value={currentVersionId}
      onChange={(e) => onChange(e.target.value)}
      className="appearance-none cursor-pointer rounded-[14px] border border-[var(--subtle-line)] bg-[var(--subtle-fill)] text-ink text-[12px] leading-5 pl-[9px] pr-6 py-px"
      aria-label="Prototype version"
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%23C4C4C4'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E")`,
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 6px center',
        backgroundSize: '12px',
      }}
    >
      {versions.map((version) => (
        <option key={version.id} value={version.id}>
          {version.label}
        </option>
      ))}
    </select>
  );
}
