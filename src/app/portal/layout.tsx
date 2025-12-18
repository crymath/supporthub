import { redirect } from 'next/navigation';
import Link from 'next/link';
import { auth, getUserMemberships, canAccessAgent } from '@/lib/auth';
import { getCurrentOrg } from '@/lib/org-context';
import { LogoutButton } from '@/components/logout-button';

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  const currentOrg = await getCurrentOrg();
  const memberships = await getUserMemberships(session.user.id);

  if (!currentOrg) {
    redirect('/login');
  }

  const canSeeAgentView = canAccessAgent(currentOrg.role);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-8">
              <Link href="/portal" className="text-xl font-bold text-primary-600">
                SupportHub
              </Link>
              <div className="hidden md:flex items-center gap-6">
                <Link
                  href="/portal"
                  className="text-gray-600 hover:text-gray-900"
                >
                  Dashboard
                </Link>
                <Link
                  href="/portal/tickets"
                  className="text-gray-600 hover:text-gray-900"
                >
                  My Tickets
                </Link>
                <Link
                  href="/help"
                  className="text-gray-600 hover:text-gray-900"
                >
                  Help Center
                </Link>
                {canSeeAgentView && (
                  <Link
                    href="/app/inbox"
                    className="text-primary-600 hover:text-primary-800 font-medium"
                  >
                    Agent View
                  </Link>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Organization selector (simplified) */}
              {memberships.length > 1 && (
                <select
                  className="text-sm border border-gray-300 rounded-md px-2 py-1"
                  defaultValue={currentOrg.slug}
                  aria-label="Select organization"
                >
                  {memberships.map((m) => (
                    <option key={m.orgId} value={m.orgSlug}>
                      {m.orgName}
                    </option>
                  ))}
                </select>
              )}

              <span className="text-sm text-gray-600">
                {session.user.name}
              </span>
              <LogoutButton />
            </div>
          </div>
        </nav>
      </header>

      <main id="main-content" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
