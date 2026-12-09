import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAdminSession } from '@/lib/auth';
import { getAllActivity, getAllAdmins } from '@/lib/admins';
import { AdminHeader } from '@/components/admin-header';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

const ACTION_LABELS: Record<string, string> = {
  login: 'Logged in',
  logout: 'Logged out',
  create_project: 'Created project',
  update_project: 'Updated project',
  delete_project: 'Deleted project',
  upload_version: 'Uploaded version',
  delete_version: 'Deleted version',
  create_admin: 'Created admin',
  update_admin: 'Updated admin',
  delete_admin: 'Deleted admin',
  reset_password: 'Reset password',
  password_reset_request: 'Requested password reset',
};

// Pill kind per action: creates are solid, deletes are flagged, everything else plain
function actionPill(action: string): string {
  if (action.startsWith('delete')) return 'pill-flag';
  if (action.startsWith('create') || action === 'upload_version') return 'pill-solid';
  return 'pill-plain';
}

function ActivityDetails({ details }: { details: Record<string, unknown> }) {
  const items: { label: string; value: string }[] = [];

  if (details.projectId) {
    items.push({
      label: 'Project',
      value: String(details.projectName || details.projectId),
    });
  }
  if (details.versionId) {
    items.push({
      label: 'Version',
      value: String(details.versionLabel || details.versionId),
    });
  }
  if (details.newAdminEmail) {
    items.push({
      label: 'New Admin',
      value: String(details.newAdminEmail),
    });
  }
  if (details.targetAdminEmail) {
    items.push({
      label: 'Target',
      value: String(details.targetAdminEmail),
    });
  }
  if (details.deletedAdminEmail) {
    items.push({
      label: 'Deleted',
      value: String(details.deletedAdminEmail),
    });
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="mt-1 t-meta space-y-0.5">
      {items.map((item, index) => (
        <p key={index}>
          {item.label}: <span className="font-mono">{item.value}</span>
        </p>
      ))}
    </div>
  );
}

export default async function ActivityPage() {
  const session = await getAdminSession();

  if (!session) {
    redirect('/admin/login');
  }

  if (!session.isSuperAdmin) {
    redirect('/admin/dashboard');
  }

  const [activity, admins] = await Promise.all([
    getAllActivity(100),
    getAllAdmins(),
  ]);

  // Create a map of admin IDs to names
  const adminNames = new Map(admins.map((a) => [a.id, a.name]));

  return (
    <div className="min-h-screen">
      <AdminHeader name={session.name} isSuperAdmin={session.isSuperAdmin} active="activity" />

      <main className="app-main">
        <div>
          <Link href="/admin/super" className="link t-secondary">
            ← Back
          </Link>
          <h1 className="t-title mt-4">Activity log</h1>
          <p className="t-secondary mt-2">Recent admin activity across the system</p>
        </div>

        <div>
          {activity.length === 0 ? (
            <div className="card p-12 text-center">
              <p className="t-secondary">No activity recorded yet.</p>
            </div>
          ) : (
            <ul className="border-t border-rule">
              {activity.map((item) => (
                <li key={item.id} className="py-4 border-b border-rule">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <span className={`pill ${actionPill(item.action)}`}>
                        {ACTION_LABELS[item.action] || item.action}
                      </span>
                      <div>
                        <p className="t-secondary text-ink font-semibold">
                          {adminNames.get(item.adminId) || 'Unknown Admin'}
                        </p>
                        {item.details && <ActivityDetails details={item.details} />}
                      </div>
                    </div>
                    <time className="t-meta whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleString()}
                    </time>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}
