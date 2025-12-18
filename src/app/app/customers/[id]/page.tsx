import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { auth, canAccessAgent } from '@/lib/auth';
import { getCurrentOrg } from '@/lib/org-context';
import { prisma } from '@/lib/db';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { statusColors, formatDateTime, formatRelativeTime } from '@/lib/utils';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { name: true },
  });
  return {
    title: user ? `${user.name} - Customer Profile` : 'Customer Profile',
  };
}

async function getCustomerData(userId: string, orgId: string) {
  // Verify user is a member of this org
  const membership = await prisma.membership.findFirst({
    where: {
      userId,
      orgId,
    },
    include: {
      user: {
        select: { id: true, name: true, email: true, createdAt: true },
      },
    },
  });

  if (!membership) return null;

  // Get recent tickets
  const tickets = await prisma.ticket.findMany({
    where: {
      orgId,
      requesterId: userId,
    },
    orderBy: { createdAt: 'desc' },
    take: 10,
    include: {
      assignee: {
        select: { name: true },
      },
    },
  });

  // Get ticket stats
  const stats = await prisma.ticket.groupBy({
    by: ['status'],
    where: {
      orgId,
      requesterId: userId,
    },
    _count: true,
  });

  const statusCounts = { OPEN: 0, PENDING: 0, RESOLVED: 0, CLOSED: 0 };
  stats.forEach((s) => {
    statusCounts[s.status] = s._count;
  });

  return {
    user: membership.user,
    role: membership.role,
    tickets,
    statusCounts,
    totalTickets: Object.values(statusCounts).reduce((a, b) => a + b, 0),
  };
}

export default async function CustomerPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const currentOrg = await getCurrentOrg();
  if (!currentOrg || !canAccessAgent(currentOrg.role)) redirect('/portal');

  const { id } = await params;
  const data = await getCustomerData(id, currentOrg.id);

  if (!data) {
    notFound();
  }

  const { user, role, tickets, statusCounts, totalTickets } = data;

  return (
    <div className="max-w-4xl mx-auto">
      <Link href="/app/inbox" className="text-sm text-gray-500 hover:text-gray-700 mb-4 inline-block">
        &larr; Back to inbox
      </Link>

      {/* Customer header */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <Avatar name={user.name} size="lg" />
            <div>
              <h1 className="text-xl font-bold text-gray-900">{user.name}</h1>
              <p className="text-gray-500">{user.email}</p>
              <p className="text-sm text-gray-400 mt-1">
                Member since {formatDateTime(user.createdAt)} • Role: {role.toLowerCase()}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-gray-900">{totalTickets}</p>
            <p className="text-sm text-gray-500">Total tickets</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-blue-600">{statusCounts.OPEN}</p>
            <p className="text-sm text-gray-500">Open</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-yellow-600">{statusCounts.PENDING}</p>
            <p className="text-sm text-gray-500">Pending</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-600">{statusCounts.RESOLVED + statusCounts.CLOSED}</p>
            <p className="text-sm text-gray-500">Resolved</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent tickets */}
      <Card>
        <CardContent className="p-6">
          <CardTitle className="mb-4">Recent Tickets</CardTitle>

          {tickets.length > 0 ? (
            <div className="space-y-3">
              {tickets.map((ticket) => (
                <Link
                  key={ticket.id}
                  href={`/app/tickets/${ticket.id}`}
                  className="flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:border-primary-300 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">
                      {ticket.subject}
                    </p>
                    <p className="text-sm text-gray-500">
                      #{ticket.id.slice(-8)} • {formatRelativeTime(ticket.updatedAt)}
                      {ticket.assignee && ` • Assigned to ${ticket.assignee.name}`}
                    </p>
                  </div>
                  <Badge className={statusColors[ticket.status]}>
                    {ticket.status.toLowerCase()}
                  </Badge>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">No tickets from this customer yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
