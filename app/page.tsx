import Link from 'next/link';
import { Wordmark } from '@/components/wordmark';
import { getTeamMembers, TeamMember } from '@/lib/admins';

// Force dynamic rendering so new team members appear immediately
export const dynamic = 'force-dynamic';

/**
 * Generate initials from a name (up to 2 characters)
 */
function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Team member card component
 */
function TeamMemberCard({ member }: { member: TeamMember }) {
  const initials = getInitials(member.name);

  return (
    <Link
      href={`/admin/login?email=${encodeURIComponent(member.email)}`}
      className="group flex items-center gap-4 py-4 border-b border-rule"
    >
      <div className="w-10 h-10 flex-none bg-ink text-ground rounded-full flex items-center justify-center t-control font-semibold">
        {initials}
      </div>
      <div className="flex-1 min-w-0">
        <p className="t-control font-semibold text-ink truncate group-hover:underline underline-offset-3">
          {member.name}
        </p>
        <p className="t-meta">
          {member.projectCount} project{member.projectCount !== 1 ? 's' : ''}
        </p>
      </div>
      <svg
        className="w-4 h-4 text-muted group-hover:text-ink transition-colors"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
      </svg>
    </Link>
  );
}

/**
 * Root landing page - shows team members who use PinUp
 */
export default async function HomePage() {
  const teamMembers = await getTeamMembers();

  return (
    <div className="min-h-screen bg-ground">
      <main className="signin">
        <Wordmark />
        <h1 className="t-title-signin">Prototype review</h1>
        <p className="t-secondary mt-2 mb-8">Choose your name to sign in.</p>

        <h2 className="t-kind border-b border-rule pb-2">Team</h2>

        {teamMembers.length === 0 ? (
          <div className="py-6">
            <p className="t-secondary">No team members yet. Ask an administrator to add you.</p>
          </div>
        ) : (
          <div>
            {teamMembers.map((member) => (
              <TeamMemberCard key={member.id} member={member} />
            ))}
          </div>
        )}

        <p className="t-secondary mt-8">
          New here?{' '}
          <Link href="/admin/signup" className="link-action">
            Create an account
          </Link>
        </p>
      </main>
    </div>
  );
}
