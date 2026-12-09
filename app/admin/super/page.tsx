import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAdminSession } from '@/lib/auth';
import { getAllAdmins, getAllActivity } from '@/lib/admins';
import { getAllProjects } from '@/lib/projects-db';
import { AdminHeader } from '@/components/admin-header';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

export default async function SuperAdminPage() {
  const session = await getAdminSession();

  if (!session) {
    redirect('/admin/login');
  }

  if (!session.isSuperAdmin) {
    redirect('/admin/dashboard');
  }

  const [admins, projects, recentActivity] = await Promise.all([
    getAllAdmins(),
    getAllProjects(),
    getAllActivity(10),
  ]);

  const actionPill = (action: string) =>
    action.includes('delete')
      ? 'pill-flag'
      : /^(create|add|upload|signup)/.test(action)
        ? 'pill-solid'
        : 'pill-plain';

  return (
    <div className="min-h-screen">
      <AdminHeader name={session.name} isSuperAdmin={session.isSuperAdmin} active="team" />

      <main className="app-main">
        <div>
          <Link href="/admin/dashboard" className="link t-secondary">
            ← Back
          </Link>
          <h1 className="t-title mt-4">Super admin</h1>
          <p className="t-secondary mt-2">Manage all admins and view system activity</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card">
            <div className="t-figure">{admins.length}</div>
            <div className="t-meta mt-1">Total admins</div>
          </div>
          <div className="card">
            <div className="t-figure">{projects.length}</div>
            <div className="t-meta mt-1">Total projects</div>
          </div>
          <div className="card">
            <div className="t-figure">{admins.filter((a) => a.isSuperAdmin).length}</div>
            <div className="t-meta mt-1">Super admins</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="card p-0">
            <div className="px-6 py-4 border-b border-rule flex items-center justify-between">
              <h2 className="t-section">Admins</h2>
              <Link href="/admin/super/admins/new" className="btn btn-primary btn-sm">
                Add admin
              </Link>
            </div>
            <div className="divide-y divide-[var(--rule)]">
              {admins.slice(0, 5).map((admin) => (
                <Link
                  key={admin.id}
                  href={`/admin/super/admins/${admin.id}`}
                  className="block px-6 py-4 hover:bg-zone transition-colors"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="t-control font-semibold text-ink">
                        {admin.name}
                        {admin.isSuperAdmin && (
                          <span className="pill pill-solid ml-2">Super</span>
                        )}
                      </p>
                      <p className="t-secondary truncate">{admin.email}</p>
                    </div>
                    <span className={`pill ${admin.isActive ? 'pill-outline' : 'pill-dashed'}`}>
                      {admin.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
            {admins.length > 5 && (
              <div className="px-6 py-4 border-t border-rule">
                <Link href="/admin/super/admins" className="link-action t-secondary">
                  View all {admins.length} admins &rarr;
                </Link>
              </div>
            )}
          </section>

          <section className="card p-0">
            <div className="px-6 py-4 border-b border-rule flex items-center justify-between">
              <h2 className="t-section">Recent activity</h2>
              <Link href="/admin/super/activity" className="link-action t-secondary">
                View all
              </Link>
            </div>
            <div className="divide-y divide-[var(--rule)]">
              {recentActivity.length === 0 ? (
                <div className="p-8 text-center t-secondary">No activity recorded yet.</div>
              ) : (
                recentActivity.map((activity) => (
                  <div key={activity.id} className="px-6 py-4">
                    <div className="flex items-center justify-between">
                      <span className={`pill ${actionPill(activity.action)} font-mono`}>
                        {activity.action}
                      </span>
                      <span className="t-meta">
                        {new Date(activity.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    {activity.details && (
                      <p className="t-secondary mt-1 truncate">
                        {JSON.stringify(activity.details).slice(0, 50)}...
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
