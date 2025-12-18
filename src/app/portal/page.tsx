import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getCurrentOrg } from '@/lib/org-context';
import { prisma } from '@/lib/db';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { statusColors, formatRelativeTime } from '@/lib/utils';

export const metadata = {
  title: 'Dashboard - SupportHub',
};

async function getDashboardData(userId: string, orgId: string) {
  const [tickets, recentTickets] = await Promise.all([
    prisma.ticket.groupBy({
      by: ['status'],
      where: {
        orgId,
        requesterId: userId,
      },
      _count: true,
    }),
    prisma.ticket.findMany({
      where: {
        orgId,
        requesterId: userId,
      },
      orderBy: { updatedAt: 'desc' },
      take: 5,
    }),
  ]);

  const statusCounts = {
    OPEN: 0,
    PENDING: 0,
    RESOLVED: 0,
    CLOSED: 0,
  };

  tickets.forEach((t) => {
    statusCounts[t.status] = t._count;
  });

  return { statusCounts, recentTickets };
}

export default async function PortalDashboard() {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const currentOrg = await getCurrentOrg();
  if (!currentOrg) redirect('/login');

  const { statusCounts, recentTickets } = await getDashboardData(
    session.user.id,
    currentOrg.id
  );

  const totalOpen = statusCounts.OPEN + statusCounts.PENDING;

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome back, {session.user.name}</h1>
          <p className="text-gray-600 mt-1">{currentOrg.name}</p>
        </div>
        <Link href="/portal/tickets/new">
          <Button>New Ticket</Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Open</p>
            <p className="text-2xl font-bold text-blue-600">{statusCounts.OPEN}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Pending</p>
            <p className="text-2xl font-bold text-yellow-600">{statusCounts.PENDING}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Resolved</p>
            <p className="text-2xl font-bold text-green-600">{statusCounts.RESOLVED}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-500">Closed</p>
            <p className="text-2xl font-bold text-gray-600">{statusCounts.CLOSED}</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent tickets */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <CardTitle>Recent Tickets</CardTitle>
            <Link href="/portal/tickets" className="text-sm text-primary-600 hover:text-primary-800">
              View all
            </Link>
          </div>

          {recentTickets.length > 0 ? (
            <div className="space-y-3">
              {recentTickets.map((ticket) => (
                <Link
                  key={ticket.id}
                  href={`/portal/tickets/${ticket.id}`}
                  className="flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:border-primary-300 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">
                      {ticket.subject}
                    </p>
                    <p className="text-sm text-gray-500">
                      {formatRelativeTime(ticket.updatedAt)}
                    </p>
                  </div>
                  <Badge className={statusColors[ticket.status]}>
                    {ticket.status.toLowerCase()}
                  </Badge>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500 mb-4">No tickets yet</p>
              <Link href="/portal/tickets/new">
                <Button variant="secondary">Create your first ticket</Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick links */}
      <div className="grid md:grid-cols-2 gap-4 mt-8">
        <Link href="/help">
          <Card className="hover:border-primary-300 transition-colors">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
                  <svg className="w-6 h-6 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Help Center</h3>
                  <p className="text-sm text-gray-500">Browse knowledge base articles</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/portal/tickets/new">
          <Card className="hover:border-primary-300 transition-colors">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <svg className="w-6 h-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">New Ticket</h3>
                  <p className="text-sm text-gray-500">Get help from our support team</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
