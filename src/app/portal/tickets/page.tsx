import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getCurrentOrg } from '@/lib/org-context';
import { prisma } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { statusColors, priorityColors, formatRelativeTime } from '@/lib/utils';

export const metadata = {
  title: 'My Tickets - SupportHub',
};

const ITEMS_PER_PAGE = 10;

interface Props {
  searchParams: Promise<{ page?: string; status?: string }>;
}

async function getTickets(userId: string, orgId: string, page: number, status?: string) {
  const where = {
    orgId,
    requesterId: userId,
    ...(status && status !== 'all' ? { status: status as any } : {}),
  };

  const [tickets, total] = await Promise.all([
    prisma.ticket.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      skip: (page - 1) * ITEMS_PER_PAGE,
      take: ITEMS_PER_PAGE,
      include: {
        assignee: {
          select: { name: true },
        },
        _count: {
          select: { messages: true },
        },
      },
    }),
    prisma.ticket.count({ where }),
  ]);

  return { tickets, total, totalPages: Math.ceil(total / ITEMS_PER_PAGE) };
}

export default async function TicketsPage({ searchParams }: Props) {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const currentOrg = await getCurrentOrg();
  if (!currentOrg) redirect('/login');

  const params = await searchParams;
  const page = parseInt(params.page || '1', 10);
  const status = params.status;

  const { tickets, total, totalPages } = await getTickets(
    session.user.id,
    currentOrg.id,
    page,
    status
  );

  const baseUrl = `/portal/tickets${status ? `?status=${status}` : ''}`;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Tickets</h1>
          <p className="text-gray-600 mt-1">{total} ticket{total !== 1 ? 's' : ''}</p>
        </div>
        <Link href="/portal/tickets/new">
          <Button>New Ticket</Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6" role="group" aria-label="Filter by status">
        {['all', 'OPEN', 'PENDING', 'RESOLVED', 'CLOSED'].map((s) => (
          <Link
            key={s}
            href={s === 'all' ? '/portal/tickets' : `/portal/tickets?status=${s}`}
            className={`px-3 py-1.5 text-sm rounded-md ${
              (s === 'all' && !status) || status === s
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {s === 'all' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase()}
          </Link>
        ))}
      </div>

      {tickets.length > 0 ? (
        <>
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Subject
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Priority
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Updated
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {tickets.map((ticket) => (
                  <tr key={ticket.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <Link
                        href={`/portal/tickets/${ticket.id}`}
                        className="text-primary-600 hover:text-primary-800 font-medium"
                      >
                        {ticket.subject}
                      </Link>
                      <p className="text-sm text-gray-500 mt-1">
                        {ticket._count.messages} message{ticket._count.messages !== 1 ? 's' : ''}
                        {ticket.assignee && ` • Assigned to ${ticket.assignee.name}`}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <Badge className={statusColors[ticket.status]}>
                        {ticket.status.toLowerCase()}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <Badge className={priorityColors[ticket.priority]}>
                        {ticket.priority.toLowerCase()}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {formatRelativeTime(ticket.updatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="mt-6">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                baseUrl={baseUrl}
              />
            </div>
          )}
        </>
      ) : (
        <EmptyState
          title="No tickets found"
          description={status ? `No ${status.toLowerCase()} tickets` : "You haven't created any tickets yet"}
          action={
            <Link href="/portal/tickets/new">
              <Button>Create your first ticket</Button>
            </Link>
          }
        />
      )}
    </div>
  );
}
