import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { auth } from '@/lib/auth';
import { getCurrentOrg } from '@/lib/org-context';
import { prisma } from '@/lib/db';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { statusColors, priorityColors, formatDateTime } from '@/lib/utils';
import { TicketReplyForm } from './ticket-reply-form';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return {
    title: `Ticket ${id.slice(-8)} - SupportHub`,
  };
}

async function getTicket(ticketId: string, userId: string, orgId: string) {
  const ticket = await prisma.ticket.findFirst({
    where: {
      id: ticketId,
      orgId, // Tenant isolation
      requesterId: userId, // Requester can only see their own tickets
    },
    include: {
      requester: {
        select: { id: true, name: true, email: true },
      },
      assignee: {
        select: { id: true, name: true },
      },
      messages: {
        where: {
          isInternal: false, // Requester cannot see internal notes
        },
        include: {
          author: {
            select: { id: true, name: true },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  return ticket;
}

export default async function TicketPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const currentOrg = await getCurrentOrg();
  if (!currentOrg) redirect('/login');

  const { id } = await params;
  const ticket = await getTicket(id, session.user.id, currentOrg.id);

  if (!ticket) {
    notFound();
  }

  const isResolved = ticket.status === 'RESOLVED' || ticket.status === 'CLOSED';

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <Link href="/portal/tickets" className="text-sm text-gray-500 hover:text-gray-700 mb-2 inline-block">
          &larr; Back to tickets
        </Link>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{ticket.subject}</h1>
            <p className="text-sm text-gray-500 mt-1">
              Ticket #{ticket.id.slice(-8)} • Created {formatDateTime(ticket.createdAt)}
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
        {ticket.assignee && (
          <p className="text-sm text-gray-600 mt-2">
            Assigned to: {ticket.assignee.name}
          </p>
        )}
      </div>

      {/* Messages */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="divide-y divide-gray-200">
          {ticket.messages.map((message) => (
            <div key={message.id} className="p-6">
              <div className="flex items-start gap-4">
                <Avatar name={message.author.name} size="md" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-medium text-gray-900">
                      {message.author.name}
                    </span>
                    {message.author.id !== ticket.requesterId && (
                      <Badge variant="info" className="text-xs">
                        Support
                      </Badge>
                    )}
                    <span className="text-sm text-gray-500">
                      {formatDateTime(message.createdAt)}
                    </span>
                  </div>
                  <div className="text-gray-700 whitespace-pre-wrap">
                    {message.body}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Reply form */}
        <div className="border-t border-gray-200 p-6">
          {isResolved ? (
            <div className="text-center py-4">
              <p className="text-gray-500 mb-2">This ticket has been {ticket.status.toLowerCase()}.</p>
              <p className="text-sm text-gray-400">
                Need more help? <Link href="/portal/tickets/new" className="text-primary-600 hover:underline">Create a new ticket</Link>
              </p>
            </div>
          ) : (
            <>
              <h2 className="font-medium text-gray-900 mb-4">Add a reply</h2>
              <TicketReplyForm ticketId={ticket.id} orgId={currentOrg.id} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
