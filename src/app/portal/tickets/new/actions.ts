'use server';

import { prisma } from '@/lib/db';
import { auth } from '@/lib/auth';
import { requireOrgAccess, sendEmail } from '@/lib/authorization';
import { createTicketSchema, validateInput } from '@/lib/validation';
import type { TicketPriority } from '@prisma/client';

interface CreateTicketInput {
  orgId: string;
  subject: string;
  body: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
}

export async function createTicket(input: CreateTicketInput) {
  // Verify authentication
  const session = await auth();
  if (!session?.user?.id) {
    return { error: 'Not authenticated' };
  }

  // Verify org access
  try {
    await requireOrgAccess(input.orgId);
  } catch {
    return { error: 'Access denied' };
  }

  // Validate input
  const validation = validateInput(createTicketSchema, {
    subject: input.subject,
    body: input.body,
    priority: input.priority,
  });

  if (!validation.success) {
    return { error: validation.errors[0] };
  }

  // Get SLA rule for this priority
  const slaRule = await prisma.sLARule.findUnique({
    where: {
      orgId_priority: {
        orgId: input.orgId,
        priority: input.priority as TicketPriority,
      },
    },
  });

  const firstResponseDueAt = slaRule
    ? new Date(Date.now() + slaRule.firstResponseHours * 60 * 60 * 1000)
    : null;

  // Create ticket with initial message
  const ticket = await prisma.ticket.create({
    data: {
      orgId: input.orgId,
      requesterId: session.user.id,
      subject: input.subject,
      priority: input.priority as TicketPriority,
      firstResponseDueAt,
      messages: {
        create: {
          orgId: input.orgId,
          authorId: session.user.id,
          body: input.body,
          isInternal: false,
        },
      },
    },
    include: {
      requester: {
        select: { email: true, name: true },
      },
    },
  });

  // Send confirmation email to outbox
  await sendEmail({
    orgId: input.orgId,
    toEmail: ticket.requester.email,
    subject: `Your ticket #${ticket.id.slice(-8)} has been received`,
    bodyText: `Hi ${ticket.requester.name},\n\nWe've received your support request: "${ticket.subject}"\n\nOur team will respond as soon as possible.\n\nThank you for contacting us!`,
  });

  return { ticketId: ticket.id };
}
