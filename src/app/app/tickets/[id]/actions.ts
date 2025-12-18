'use server';

import { prisma } from '@/lib/db';
import { auth, canAccessAgent, getUserRole } from '@/lib/auth';
import { updateTicketSchema, validateInput } from '@/lib/validation';
import type { TicketStatus, TicketPriority } from '@prisma/client';

interface UpdateTicketInput {
  ticketId: string;
  orgId: string;
  status: TicketStatus;
  priority: TicketPriority;
  assigneeId: string | null;
}

export async function updateTicket(input: UpdateTicketInput) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: 'Not authenticated' };
  }

  const role = await getUserRole(session.user.id, input.orgId);
  if (!role || !canAccessAgent(role)) {
    return { error: 'Access denied' };
  }

  // Validate input
  const validation = validateInput(updateTicketSchema, {
    status: input.status,
    priority: input.priority,
    assigneeId: input.assigneeId,
  });

  if (!validation.success) {
    return { error: validation.errors[0] };
  }

  // Verify ticket exists and belongs to org (tenant isolation)
  const ticket = await prisma.ticket.findFirst({
    where: {
      id: input.ticketId,
      orgId: input.orgId,
    },
  });

  if (!ticket) {
    return { error: 'Ticket not found' };
  }

  // If assigning, verify assignee is an agent in this org
  if (input.assigneeId) {
    const assigneeMembership = await prisma.membership.findFirst({
      where: {
        orgId: input.orgId,
        userId: input.assigneeId,
        role: { in: ['OWNER', 'ADMIN', 'AGENT'] },
      },
    });

    if (!assigneeMembership) {
      return { error: 'Invalid assignee' };
    }
  }

  // Update ticket
  await prisma.ticket.update({
    where: { id: ticket.id },
    data: {
      status: input.status,
      priority: input.priority,
      assigneeId: input.assigneeId,
      updatedAt: new Date(),
    },
  });

  return { success: true };
}

interface TagInput {
  ticketId: string;
  orgId: string;
  tagId: string;
}

export async function addTagToTicket(input: TagInput) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: 'Not authenticated' };
  }

  const role = await getUserRole(session.user.id, input.orgId);
  if (!role || !canAccessAgent(role)) {
    return { error: 'Access denied' };
  }

  // Verify ticket and tag belong to org (tenant isolation)
  const [ticket, tag] = await Promise.all([
    prisma.ticket.findFirst({
      where: { id: input.ticketId, orgId: input.orgId },
    }),
    prisma.tag.findFirst({
      where: { id: input.tagId, orgId: input.orgId },
    }),
  ]);

  if (!ticket || !tag) {
    return { error: 'Invalid ticket or tag' };
  }

  // Add tag (ignore if already exists)
  await prisma.ticketTag.upsert({
    where: {
      ticketId_tagId: {
        ticketId: input.ticketId,
        tagId: input.tagId,
      },
    },
    create: {
      ticketId: input.ticketId,
      tagId: input.tagId,
    },
    update: {},
  });

  return { success: true };
}

export async function removeTagFromTicket(input: TagInput) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: 'Not authenticated' };
  }

  const role = await getUserRole(session.user.id, input.orgId);
  if (!role || !canAccessAgent(role)) {
    return { error: 'Access denied' };
  }

  // Verify ticket belongs to org (tenant isolation)
  const ticket = await prisma.ticket.findFirst({
    where: { id: input.ticketId, orgId: input.orgId },
  });

  if (!ticket) {
    return { error: 'Ticket not found' };
  }

  await prisma.ticketTag.delete({
    where: {
      ticketId_tagId: {
        ticketId: input.ticketId,
        tagId: input.tagId,
      },
    },
  }).catch(() => {
    // Ignore if doesn't exist
  });

  return { success: true };
}
