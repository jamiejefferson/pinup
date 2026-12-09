import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAdminSession } from '@/lib/auth';
import { getAllAdmins } from '@/lib/admins';
import { AdminHeader } from '@/components/admin-header';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

export default async function AdminsListPage() {
  const session = await getAdminSession();

  if (!session) {
    redirect('/admin/login');
  }

  if (!session.isSuperAdmin) {
    redirect('/admin/dashboard');
  }

  const admins = await getAllAdmins();

  return (
    <div className="min-h-screen">
      <AdminHeader name={session.name} isSuperAdmin={session.isSuperAdmin} active="team" />

      <main className="app-main">
        <div className="flex items-end justify-between gap-6">
          <div>
            <Link href="/admin/super" className="link t-secondary">
              ← Back
            </Link>
            <h1 className="t-title mt-4">All admins</h1>
            <p className="t-secondary mt-2">
              {admins.length} admin{admins.length !== 1 ? 's' : ''} total
            </p>
          </div>
          <Link href="/admin/super/admins/new" className="btn btn-primary">
            Add admin
          </Link>
        </div>

        <ul className="border-t border-rule">
          {admins.map((admin) => (
            <li key={admin.id} className="border-b border-rule">
              <Link
                href={`/admin/super/admins/${admin.id}`}
                className="flex items-center justify-between gap-4 py-4 px-2 -mx-2 rounded-[12px] hover:bg-zone transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-10 h-10 flex-none rounded-full bg-zone flex items-center justify-center">
                    <span className="t-control font-semibold text-ink">
                      {admin.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="t-control font-semibold text-ink">
                      {admin.name}
                      {admin.isSuperAdmin && (
                        <span className="pill pill-solid ml-2">Super admin</span>
                      )}
                    </p>
                    <p className="t-secondary truncate">{admin.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-none">
                  <span className={`pill ${admin.isActive ? 'pill-outline' : 'pill-dashed'}`}>
                    {admin.isActive ? 'Active' : 'Inactive'}
                  </span>
                  <span className="t-meta hidden sm:inline">
                    {admin.lastLoginAt
                      ? `Last login: ${new Date(admin.lastLoginAt).toLocaleDateString()}`
                      : 'Never logged in'}
                  </span>
                  <svg
                    className="w-5 h-5 text-muted"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
