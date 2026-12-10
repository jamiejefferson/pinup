import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { getAdminSession } from '@/lib/auth';
import { getProjectById } from '@/lib/projects-db';
import { AdminHeader } from '@/components/admin-header';
import { ProjectDetailClient } from './project-detail-client';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

interface ProjectDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  const session = await getAdminSession();

  if (!session) {
    redirect('/admin/login');
  }

  const { id: projectId } = await params;
  const project = await getProjectById(projectId);

  if (!project) {
    notFound();
  }

  // Check ownership (super admins can access any project)
  if (!session.isSuperAdmin && project.ownerId !== session.adminId) {
    redirect('/admin/dashboard');
  }

  return (
    <div className="min-h-screen">
      <AdminHeader name={session.name} isSuperAdmin={session.isSuperAdmin} active="projects" />

      <main className="app-main">
        <div>
          <Link href="/admin/dashboard" className="link t-secondary">
            ← All projects
          </Link>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <h1 className="t-title break-words">{project.name}</h1>
              <p className="t-mono text-muted mt-1">/{project.id}</p>
            </div>
            <a
              href={`/${project.id}?review=admin`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
            >
              Open the review
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </div>
        </div>

        <ProjectDetailClient project={project} />
      </main>
    </div>
  );
}
