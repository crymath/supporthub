import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { auth, canAccessAgent } from '@/lib/auth';
import { getCurrentOrg } from '@/lib/org-context';
import { prisma } from '@/lib/db';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { statusColors, priorityColors, formatDateTime } from '@/lib/utils';
import { AgentReplyForm } from './agent-reply-form';
import { TicketActions } from './ticket-actions';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return {
    title: `Ticket ${id.slice(-8)} - SupportHub`,
  };
}

async function getTicket(ticketId: string, orgId: string) {
  const ticket = await prisma.ticket.findFirst({
    where: {
      id: ticketId,
      orgId, // Tenant isolation
    },
    include: {
      requester: {
        select: { id: true, name: true, email: true },
      },
      assignee: {
        select: { id: true, name: true },
      },
      messages: {
        include: {
          author: {
            select: { id: true, name: true },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
      tags: {
        include: {
          tag: true,
        },
      },
      watchers: {
        include: {
          user: {
            select: { id: true, name: true },
          },
        },
      },
    },
  });

  return ticket;
}

async function getOrgData(orgId: string) {
  const [agents, tags, cannedResponses] = await Promise.all([
    prisma.membership.findMany({
      where: {
        orgId,
        role: { in: ['OWNER', 'ADMIN', 'AGENT'] },
      },
      include: {
        user: {
          select: { id: true, name: true },
        },
      },
    }),
    prisma.tag.findMany({
      where: { orgId },
    }),
    prisma.cannedResponse.findMany({
      where: { orgId },
    }),
  ]);

  return { agents, tags, cannedResponses };
}

export default async function AgentTicketPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const currentOrg = await getCurrentOrg();
  if (!currentOrg || !canAccessAgent(currentOrg.role)) redirect('/portal');

  const { id } = await params;
  const [ticket, orgData] = await Promise.all([
    getTicket(id, currentOrg.id),
    getOrgData(currentOrg.id),
  ]);

  if (!ticket) {
    notFound();
  }

  const publicMessages = ticket.messages.filter((m) => !m.isInternal);
  const internalNotes = ticket.messages.filter((m) => m.isInternal);

  return (
    <div className="grid grid-cols-3 gap-6">
      {/* Main content */}
      <div className="col-span-2 space-y-6">
        {/* Header */}
        <div>
          <Link href="/app/inbox" className="text-sm text-gray-500 hover:text-gray-700 mb-2 inline-block">
            &larr; Back to inbox
          </Link>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{ticket.subject}</h1>
              <p className="text-sm text-gray-500 mt-1">
                #{ticket.id.slice(-8)} • Opened {formatDateTime(ticket.createdAt)}
              </p>
            </div>
            <div className="flex gap-2">
              <Badge className={statusColors[ticket.status]}>
                {ticket.status.toLowerCase()}
              </Badge>
              <Badge className={priorityColors[ticket.priority]}>
                {ticket.priority.toLowerCase()}
              </Badge>
            </div>
          </div>
        </div>

        {/* Messages */}
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-gray-200">
              {ticket.messages.map((message) => (
                <div
                  key={message.id}
                  className={`p-4 ${message.isInternal ? 'bg-yellow-50' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    <Avatar name={message.author.name} size="sm" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900">
                          {message.author.name}
                        </span>
                        {message.isInternal && (
                          <Badge variant="warning" className="text-xs">
                            Internal Note
                          </Badge>
                        )}
                        {message.author.id === ticket.requesterId && (
                          <Badge variant="default" className="text-xs">
                            Customer
                          </Badge>
                        )}
                        <span className="text-xs text-gray-500">
                          {formatDateTime(message.createdAt)}
                        </span>
                      </div>
                      <div className="text-sm text-gray-700 whitespace-pre-wrap">
                        {message.body}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Reply form */}
        <Card>
          <CardContent className="p-4">
            <AgentReplyForm
              ticketId={ticket.id}
              orgId={currentOrg.id}
              cannedResponses={orgData.cannedResponses}
            />
          </CardContent>
        </Card>
      </div>

      {/* Sidebar */}
      <div className="space-y-6">
        {/* Actions */}
        <Card>
          <CardContent className="p-4">
            <CardTitle className="text-sm mb-4">Ticket Actions</CardTitle>
            <TicketActions
              ticket={{
                id: ticket.id,
                status: ticket.status,
                priority: ticket.priority,
                assigneeId: ticket.assigneeId,
              }}
              orgId={currentOrg.id}
              agents={orgData.agents.map((a) => ({
                id: a.user.id,
                name: a.user.name,
              }))}
              availableTags={orgData.tags}
              currentTags={ticket.tags.map((t) => t.tag)}
            />
          </CardContent>
        </Card>

        {/* Customer info */}
        <Card>
          <CardContent className="p-4">
            <CardTitle className="text-sm mb-4">Customer</CardTitle>
            <div className="flex items-center gap-3">
              <Avatar name={ticket.requester.name} />
              <div>
                <p className="font-medium text-gray-900">{ticket.requester.name}</p>
                <p className="text-sm text-gray-500">{ticket.requester.email}</p>
              </div>
            </div>
            <Link
              href={`/app/customers/${ticket.requester.id}`}
              className="block mt-3 text-sm text-primary-600 hover:text-primary-800"
            >
              View customer profile
            </Link>
          </CardContent>
        </Card>

        {/* Tags */}
        {ticket.tags.length > 0 && (
          <Card>
            <CardContent className="p-4">
              <CardTitle className="text-sm mb-3">Tags</CardTitle>
              <div className="flex flex-wrap gap-1">
                {ticket.tags.map(({ tag }) => (
                  <span
                    key={tag.id}
                    className="inline-flex items-center px-2 py-1 rounded text-xs bg-gray-100 text-gray-700"
                  >
                    {tag.name}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Watchers */}
        {ticket.watchers.length > 0 && (
          <Card>
            <CardContent className="p-4">
              <CardTitle className="text-sm mb-3">Watchers</CardTitle>
              <div className="space-y-2">
                {ticket.watchers.map(({ user }) => (
                  <div key={user.id} className="flex items-center gap-2">
                    <Avatar name={user.name} size="sm" />
                    <span className="text-sm text-gray-700">{user.name}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* SLA info */}
        {ticket.firstResponseDueAt && (
          <Card>
            <CardContent className="p-4">
              <CardTitle className="text-sm mb-3">SLA</CardTitle>
              <div className="text-sm">
                <p className="text-gray-600">
                  First response due: {formatDateTime(ticket.firstResponseDueAt)}
                </p>
                {ticket.firstResponseAt ? (
                  <p className="text-green-600 mt-1">
                    Responded: {formatDateTime(ticket.firstResponseAt)}
                  </p>
                ) : ticket.slaBreachedAt ? (
                  <p className="text-red-600 mt-1">
                    SLA breached
                  </p>
                ) : (
                  <p className="text-yellow-600 mt-1">
                    Awaiting response
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
