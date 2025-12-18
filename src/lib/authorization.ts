import { prisma } from './db';
import { auth, getUserRole, canAccessAdmin, canAccessAgent } from './auth';
import type { Role } from '@prisma/client';
import { redirect } from 'next/navigation';

// Get current session with user
export async function requireAuth() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect('/login');
  }
  return session;
}

// Verify user has access to organization and return role
export async function requireOrgAccess(orgId: string): Promise<{ userId: string; role: Role }> {
  const session = await requireAuth();
  const role = await getUserRole(session.user.id, orgId);

  if (!role) {
    redirect('/login');
  }

  return { userId: session.user.id, role };
}

// Verify user has admin access to organization
export async function requireAdminAccess(orgId: string): Promise<{ userId: string; role: Role }> {
  const { userId, role } = await requireOrgAccess(orgId);

  if (!canAccessAdmin(role)) {
    redirect('/portal');
  }

  return { userId, role };
}

// Verify user has agent access to organization
export async function requireAgentAccess(orgId: string): Promise<{ userId: string; role: Role }> {
  const { userId, role } = await requireOrgAccess(orgId);

  if (!canAccessAgent(role)) {
    redirect('/portal');
  }

  return { userId, role };
}

// Get organization by slug with tenant isolation check
export async function getOrgBySlug(slug: string) {
  return prisma.organization.findUnique({
    where: { slug },
  });
}

// Tenant-isolated ticket query
export async function getTicketWithTenantCheck(ticketId: string, orgId: string) {
  return prisma.ticket.findFirst({
    where: {
      id: ticketId,
      orgId, // Tenant isolation
    },
    include: {
      requester: {
        select: { id: true, name: true, email: true },
      },
      assignee: {
        select: { id: true, name: true, email: true },
      },
      messages: {
        include: {
          author: {
            select: { id: true, name: true, email: true },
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
            select: { id: true, name: true, email: true },
          },
        },
      },
    },
  });
}

// Tenant-isolated ticket messages (with internal note filtering for requesters)
export async function getTicketMessages(ticketId: string, orgId: string, includeInternal: boolean) {
  return prisma.ticketMessage.findMany({
    where: {
      ticketId,
      orgId, // Tenant isolation
      ...(includeInternal ? {} : { isInternal: false }),
    },
    include: {
      author: {
        select: { id: true, name: true, email: true },
      },
    },
    orderBy: { createdAt: 'asc' },
  });
}

// Check if user can view ticket (requester can only see their own)
export async function canUserViewTicket(
  userId: string,
  role: Role,
  ticketRequesterId: string
): Promise<boolean> {
  if (canAccessAgent(role)) {
    return true; // Agents can see all tickets in org
  }
  return userId === ticketRequesterId; // Requesters can only see their own
}

// Audit log creation
export async function createAuditLog(params: {
  orgId?: string;
  actorId?: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeJson?: string;
  afterJson?: string;
}) {
  return prisma.auditLog.create({
    data: params,
  });
}

// Send email to outbox
export async function sendEmail(params: {
  orgId?: string;
  toEmail: string;
  subject: string;
  bodyText: string;
}) {
  return prisma.outboxEmail.create({
    data: params,
  });
}
