import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth';
import { getProjectsByOwner, getAllProjects } from '@/lib/projects-db';
import { getAllAdmins, getPendingResetRequests } from '@/lib/admins';
import { AdminHeader } from '@/components/admin-header';
import Link from 'next/link';
import { Admin } from '@/types/admin';
import { ResetRequestsBanner } from './reset-requests-banner';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

/**
 * Generate initials from a name
 */
function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Team member row component
 */
function TeamMemberRow({ admin, currentAdminId }: { admin: Admin; currentAdminId: string }) {
  const initials = getInitials(admin.name);
  const isCurrentUser = admin.id === currentAdminId;

  return (
    <div className="flex items-center justify-between gap-4 py-4 border-b border-rule">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 flex-none bg-ink text-ground rounded-full flex items-center justify-center t-meta font-semibold">
          {initials}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="t-control font-semibold text-ink">{admin.name}</span>
            {isCurrentUser && <span className="pill pill-accent">You</span>}
            {admin.isSuperAdmin && <span className="pill pill-solid">Super admin</span>}
            {!admin.isActive && <span className="pill pill-dashed">Inactive</span>}
          </div>
          <p className="t-meta truncate">{admin.email}</p>
        </div>
      </div>
      <Link href={`/admin/super/admins/${admin.id}`} className="btn btn-sm">
        Edit
      </Link>
    </div>
  );
}

export default async function AdminDashboardPage() {
  const session = await getAdminSession();

  if (!session) {
    redirect('/admin/login');
  }

  // Super admins see all projects, regular admins see only their own
  const projects = session.isSuperAdmin
    ? await getAllProjects()
    : await getProjectsByOwner(session.adminId);

  // Super admins can see all team members and pending reset requests
  const teamMembers = session.isSuperAdmin ? await getAllAdmins() : [];
  const resetRequests = session.isSuperAdmin
    ? await getPendingResetRequests()
    : [];

  return (
    <div className="min-h-screen bg-ground">
      <AdminHeader name={session.name} isSuperAdmin={session.isSuperAdmin} active="projects" />

      <main className="app-main">
        {session.isSuperAdmin && resetRequests.length > 0 && (
          <ResetRequestsBanner requests={resetRequests} />
        )}

        <section>
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h1 className="t-title">{session.isSuperAdmin ? 'All projects' : 'Your projects'}</h1>
              <p className="t-meta mt-1">
                {projects.length} project{projects.length !== 1 ? 's' : ''}
              </p>
            </div>
            {projects.length > 0 && (
              <Link href="/admin/projects/new" className="btn btn-primary">
                New project
              </Link>
            )}
          </div>

          {projects.length === 0 ? (
            <div className="card text-center py-12">
              <h2 className="t-section mb-2">No projects yet</h2>
              <p className="t-secondary mb-6">
                Create your first project to start collecting feedback on your prototypes.
              </p>
              <Link href="/admin/projects/new" className="btn btn-primary">
                Create project
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {projects.map((project) => (
                <div key={project.id} className="card flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={`/admin/projects/${project.id}`}
                      className="t-section hover:underline underline-offset-4"
                    >
                      {project.name}
                    </Link>
                    <span className="pill pill-plain flex-none">
                      {project.versions.length} version{project.versions.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <p className="t-mono text-muted">/{project.id}</p>
                  {project.showClientToolbar === false && (
                    <div>
                      <span className="pill pill-dashed">Toolbar hidden</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between mt-auto pt-1">
                    <span className="t-meta flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                        />
                      </svg>
                      {project.clientPassword.slice(0, 3)}***
                    </span>
                    <div className="flex items-center gap-2">
                      <a
                        href={`/${project.id}?review=admin`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-sm btn-quiet"
                      >
                        View
                      </a>
                      <Link href={`/admin/projects/${project.id}`} className="btn btn-sm">
                        Manage
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {session.isSuperAdmin && (
          <section>
            <div className="flex items-end justify-between gap-4 mb-4">
              <div>
                <h2 className="t-section">Team members</h2>
                <p className="t-meta mt-1">
                  {teamMembers.length} user{teamMembers.length !== 1 ? 's' : ''}
                </p>
              </div>
              <Link href="/admin/super/admins/new" className="btn">
                Add user
              </Link>
            </div>

            {teamMembers.length === 0 ? (
              <p className="t-secondary py-4">No team members yet.</p>
            ) : (
              <div className="border-t border-rule">
                {teamMembers.map((admin) => (
                  <TeamMemberRow key={admin.id} admin={admin} currentAdminId={session.adminId} />
                ))}
              </div>
            )}

            <p className="mt-4">
              <Link href="/admin/super/activity" className="link t-secondary">
                View the activity log
              </Link>
            </p>
          </section>
        )}
      </main>
    </div>
  );
}
