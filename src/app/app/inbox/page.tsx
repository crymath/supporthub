import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getCurrentOrg } from '@/lib/org-context';
import { prisma } from '@/lib/db';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { statusColors, priorityColors, formatRelativeTime } from '@/lib/utils';
import type { TicketStatus, TicketPriority } from '@prisma/client';

export const metadata = {
  title: 'Inbox - SupportHub',
};

const ITEMS_PER_PAGE = 20;

interface Props {
  searchParams: Promise<{
    page?: string;
    status?: string;
    priority?: string;
    assignee?: string;
  }>;
}

async function getTickets(
  orgId: string,
  userId: string,
  page: number,
  filters: {
    status?: string;
    priority?: string;
    assignee?: string;
  }
) {
  const where: any = {
    orgId, // Tenant isolation
  };

  if (filters.status && filters.status !== 'all') {
    where.status = filters.status as TicketStatus;
  }

  if (filters.priority && filters.priority !== 'all') {
    where.priority = filters.priority as TicketPriority;
  }

  if (filters.assignee === 'me') {
    where.assigneeId = userId;
  } else if (filters.assignee === 'unassigned') {
    where.assigneeId = null;
  }

  const [tickets, total] = await Promise.all([
    prisma.ticket.findMany({
      where,
      orderBy: [
        { priority: 'desc' },
        { updatedAt: 'desc' },
      ],
      skip: (page - 1) * ITEMS_PER_PAGE,
      take: ITEMS_PER_PAGE,
      include: {
        requester: {
          select: { id: true, name: true, email: true },
        },
        assignee: {
          select: { id: true, name: true },
        },
        tags: {
          include: {
            tag: true,
          },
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

async function getStats(orgId: string) {
  const stats = await prisma.ticket.groupBy({
    by: ['status'],
    where: { orgId },
    _count: true,
  });

  const result = { OPEN: 0, PENDING: 0, RESOLVED: 0, CLOSED: 0 };
  stats.forEach((s) => {
    result[s.status] = s._count;
  });
  return result;
}

export default async function InboxPage({ searchParams }: Props) {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const currentOrg = await getCurrentOrg();
  if (!currentOrg) redirect('/login');

  const params = await searchParams;
  const page = parseInt(params.page || '1', 10);
  const filters = {
    status: params.status,
    priority: params.priority,
    assignee: params.assignee,
  };

  const [{ tickets, total, totalPages }, stats] = await Promise.all([
    getTickets(currentOrg.id, session.user.id, page, filters),
    getStats(currentOrg.id),
  ]);

  // Build URL with current filters
  function buildUrl(newParams: Record<string, string | undefined>) {
    const allParams = { ...filters, ...newParams };
    const searchParts = Object.entries(allParams)
      .filter(([, v]) => v && v !== 'all')
      .map(([k, v]) => `${k}=${v}`);
    return `/app/inbox${searchParts.length > 0 ? '?' + searchParts.join('&') : ''}`;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Inbox</h1>
        <div className="flex gap-4 text-sm">
          <span className="text-blue-600">{stats.OPEN} open</span>
          <span className="text-yellow-600">{stats.PENDING} pending</span>
          <span className="text-green-600">{stats.RESOLVED} resolved</span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
        <div className="flex flex-wrap gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Status</label>
            <select
              className="text-sm border border-gray-300 rounded-md px-2 py-1"
              value={filters.status || 'all'}
              onChange={(e) => {
                window.location.href = buildUrl({ status: e.target.value, page: undefined });
              }}
            >
              <option value="all">All</option>
              <option value="OPEN">Open</option>
              <option value="PENDING">Pending</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Priority</label>
            <select
              className="text-sm border border-gray-300 rounded-md px-2 py-1"
              value={filters.priority || 'all'}
              onChange={(e) => {
                window.location.href = buildUrl({ priority: e.target.value, page: undefined });
              }}
            >
              <option value="all">All</option>
              <option value="URGENT">Urgent</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Assignee</label>
            <select
              className="text-sm border border-gray-300 rounded-md px-2 py-1"
              value={filters.assignee || 'all'}
              onChange={(e) => {
                window.location.href = buildUrl({ assignee: e.target.value, page: undefined });
              }}
            >
              <option value="all">All</option>
              <option value="me">Assigned to me</option>
              <option value="unassigned">Unassigned</option>
            </select>
          </div>
        </div>
      </div>

      {/* Ticket list */}
      {tickets.length > 0 ? (
        <>
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="divide-y divide-gray-200">
              {tickets.map((ticket) => (
                <Link
                  key={ticket.id}
                  href={`/app/tickets/${ticket.id}`}
                  className="block p-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <Avatar name={ticket.requester.name} size="md" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900 truncate">
                          {ticket.subject}
                        </span>
                        <Badge className={statusColors[ticket.status]}>
                          {ticket.status.toLowerCase()}
                        </Badge>
                        <Badge className={priorityColors[ticket.priority]}>
                          {ticket.priority.toLowerCase()}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <span>{ticket.requester.name}</span>
                        <span>&middot;</span>
                        <span>#{ticket.id.slice(-8)}</span>
                        <span>&middot;</span>
                        <span>{formatRelativeTime(ticket.updatedAt)}</span>
                        {ticket.assignee && (
                          <>
                            <span>&middot;</span>
                            <span>Assigned to {ticket.assignee.name}</span>
                          </>
                        )}
                      </div>
                      {ticket.tags.length > 0 && (
                        <div className="flex gap-1 mt-2">
                          {ticket.tags.map(({ tag }) => (
                            <span
                              key={tag.id}
                              className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-600"
                            >
                              {tag.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="text-sm text-gray-500">
                      {ticket._count.messages} msg
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {totalPages > 1 && (
            <div className="mt-6">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                baseUrl={buildUrl({})}
              />
            </div>
          )}
        </>
      ) : (
        <EmptyState
          title="No tickets found"
          description="Try adjusting your filters"
        />
      )}
    </div>
  );
}
