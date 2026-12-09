import Link from 'next/link';
import { Wordmark } from './wordmark';

export type AdminNavItem = 'projects' | 'guide' | 'team' | 'activity';

interface AdminHeaderProps {
  name: string;
  isSuperAdmin: boolean;
  active?: AdminNavItem;
}

/**
 * Shared admin header: wordmark, nav 40px to its right, account on the far right.
 */
export function AdminHeader({ name, isSuperAdmin, active }: AdminHeaderProps) {
  const items: { key: AdminNavItem; href: string; label: string }[] = [
    { key: 'projects', href: '/admin/dashboard', label: 'Projects' },
    { key: 'guide', href: '/admin/guide', label: 'Guide' },
  ];
  if (isSuperAdmin) {
    items.push(
      { key: 'team', href: '/admin/super/admins', label: 'Team' },
      { key: 'activity', href: '/admin/super/activity', label: 'Activity' },
    );
  }

  return (
    <header className="app-header">
      <Wordmark href="/admin/dashboard" />
      <nav className="app-nav" aria-label="Admin">
        {items.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            aria-current={active === item.key ? 'page' : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-4">
        <span className="t-secondary hidden sm:inline">
          {name}
          {isSuperAdmin && <span className="pill pill-solid ml-2">Super admin</span>}
        </span>
        <form action="/api/admin/auth/logout" method="POST">
          <button type="submit" className="btn btn-sm">
            Sign out
          </button>
        </form>
      </div>
    </header>
  );
}
