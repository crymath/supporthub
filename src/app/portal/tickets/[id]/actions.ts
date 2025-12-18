'use server';

import { prisma } from '@/lib/db';
import { auth, canAccessAgent, getUserRole } from '@/lib/auth';
import { sendEmail } from '@/lib/authorization';
import { ticketReplySchema, validateInput } from '@/lib/validation';

interface AddReplyInput {
  ticketId: string;
  orgId: string;
  body: string;
  isInternal: boolean;
}

export async function addTicketReply(input: AddReplyInput) {
  // Verify authentication
  const session = await auth();
  if (!session?.user?.id) {
    return { error: 'Not authenticated' };
  }

  // Validate input
  const validation = validateInput(ticketReplySchema, {
    body: input.body,
    isInternal: input.isInternal,
  });

  if (!validation.success) {
    return { error: validation.errors[0] };
  }

  // Get user's role in this org
  const role = await getUserRole(session.user.id, input.orgId);
  if (!role) {
    return { error: 'Access denied' };
  }

  // Get ticket with tenant isolation
  const ticket = await prisma.ticket.findFirst({
    where: {
      id: input.ticketId,
      orgId: input.orgId, // Tenant isolation
    },
    include: {
      requester: {
        select: { id: true, email: true, name: true },
      },
    },
  });

  if (!ticket) {
    return { error: 'Ticket not found' };
  }

  // Requester can only reply to their own tickets
  if (!canAccessAgent(role) && ticket.requesterId !== session.user.id) {
    return { error: 'Access denied' };
  }

  // Requester cannot add internal notes
  if (input.isInternal && !canAccessAgent(role)) {
    return { error: 'Access denied' };
  }

  // Check if ticket is closed
  if (ticket.status === 'CLOSED') {
    return { error: 'Cannot reply to a closed ticket' };
  }

  // Track if this is the first response from an agent
  const isFirstAgentResponse = canAccessAgent(role) &&
    ticket.requesterId !== session.user.id &&
    !ticket.firstResponseAt &&
    !input.isInternal;

  // Create message
  const message = await prisma.ticketMessage.create({
    data: {
      orgId: input.orgId,
      ticketId: input.ticketId,
      authorId: session.user.id,
      body: input.body,
      isInternal: input.isInternal,
    },
  });

  // Update ticket
  const updateData: any = {
    updatedAt: new Date(),
  };

  // Update first response time if applicable
  if (isFirstAgentResponse) {
    updateData.firstResponseAt = new Date();

    // Check if SLA was breached
    if (ticket.firstResponseDueAt && new Date() > ticket.firstResponseDueAt) {
      updateData.slaBreachedAt = new Date();
    }
  }

  // If requester replies, reopen ticket if it was pending/resolved
  if (ticket.requesterId === session.user.id &&
      (ticket.status === 'PENDING' || ticket.status === 'RESOLVED')) {
    updateData.status = 'OPEN';
  }

  await prisma.ticket.update({
    where: { id: ticket.id },
    data: updateData,
  });

  // Send email notification for public replies
  if (!input.isInternal) {
    const isFromAgent = canAccessAgent(role) && ticket.requesterId !== session.user.id;

    if (isFromAgent) {
      // Notify requester of agent reply
      await sendEmail({
        orgId: input.orgId,
        toEmail: ticket.requester.email,
        subject: `Reply to your ticket: ${ticket.subject}`,
        bodyText: `Hi ${ticket.requester.name},\n\nYou have a new reply on your support ticket.\n\n---\n${input.body}\n---\n\nView your ticket online to respond.`,
      });
    }
  }

  return { messageId: message.id };
}
