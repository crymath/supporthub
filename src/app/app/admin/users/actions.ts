'use server';

import { prisma } from '@/lib/db';
import { auth, canAccessAdmin, getUserRole } from '@/lib/auth';
import { createAuditLog } from '@/lib/authorization';
import { inviteUserSchema, validateInput } from '@/lib/validation';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import type { Role } from '@prisma/client';

interface InviteUserInput {
  orgId: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'AGENT' | 'REQUESTER';
}

export async function inviteUser(input: InviteUserInput) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: 'Not authenticated' };
  }

  const actorRole = await getUserRole(session.user.id, input.orgId);
  if (!actorRole || !canAccessAdmin(actorRole)) {
    return { error: 'Access denied' };
  }

  const validation = validateInput(inviteUserSchema, input);
  if (!validation.success) {
    return { error: validation.errors[0] };
  }

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
  });

  // Generate a temporary password
  const tempPassword = uuidv4().slice(0, 12);
  const passwordHash = await bcrypt.hash(tempPassword, 12);

  let userId: string;

  if (existingUser) {
    // Check if already a member
    const existingMembership = await prisma.membership.findFirst({
      where: {
        orgId: input.orgId,
        userId: existingUser.id,
      },
    });

    if (existingMembership) {
      return { error: 'User is already a member of this organization' };
    }

    userId = existingUser.id;
  } else {
    // Create new user
    const newUser = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
      },
    });
    userId = newUser.id;
  }

  // Create membership
  await prisma.membership.create({
    data: {
      orgId: input.orgId,
      userId,
      role: input.role,
    },
  });

  // Audit log
  await createAuditLog({
    orgId: input.orgId,
    actorId: session.user.id,
    action: 'INVITE_USER',
    entityType: 'Membership',
    entityId: userId,
    afterJson: JSON.stringify({ email: input.email, role: input.role }),
  });

  return {
    success: true,
    tempPassword: existingUser ? '(existing user - no new password)' : tempPassword,
  };
}

interface UpdateRoleInput {
  orgId: string;
  userId: string;
  role: Role;
}

export async function updateUserRole(input: UpdateRoleInput) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: 'Not authenticated' };
  }

  const actorRole = await getUserRole(session.user.id, input.orgId);
  if (!actorRole || !canAccessAdmin(actorRole)) {
    return { error: 'Access denied' };
  }

  // Cannot change your own role
  if (input.userId === session.user.id) {
    return { error: 'Cannot change your own role' };
  }

  // Get the membership
  const membership = await prisma.membership.findFirst({
    where: {
      orgId: input.orgId,
      userId: input.userId,
    },
  });

  if (!membership) {
    return { error: 'User not found in this organization' };
  }

  const oldRole = membership.role;

  // Only owners can promote to owner
  if (input.role === 'OWNER' && actorRole !== 'OWNER') {
    return { error: 'Only owners can promote users to owner' };
  }

  // Prevent demoting the last owner
  if (membership.role === 'OWNER' && input.role !== 'OWNER') {
    const ownerCount = await prisma.membership.count({
      where: {
        orgId: input.orgId,
        role: 'OWNER',
      },
    });

    if (ownerCount <= 1) {
      return { error: 'Cannot demote the last owner' };
    }
  }

  // Update role
  await prisma.membership.update({
    where: { id: membership.id },
    data: { role: input.role },
  });

  // Audit log
  await createAuditLog({
    orgId: input.orgId,
    actorId: session.user.id,
    action: 'UPDATE_ROLE',
    entityType: 'Membership',
    entityId: input.userId,
    beforeJson: JSON.stringify({ role: oldRole }),
    afterJson: JSON.stringify({ role: input.role }),
  });

  return { success: true };
}
