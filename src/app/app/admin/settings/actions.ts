'use server';

import { prisma } from '@/lib/db';
import { auth, canAccessAdmin, getUserRole } from '@/lib/auth';
import { orgSettingsSchema, validateInput } from '@/lib/validation';

interface UpdateOrgInput {
  orgId: string;
  name: string;
}

export async function updateOrgSettings(input: UpdateOrgInput) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: 'Not authenticated' };
  }

  const role = await getUserRole(session.user.id, input.orgId);
  if (!role || !canAccessAdmin(role)) {
    return { error: 'Access denied' };
  }

  const validation = validateInput(orgSettingsSchema, { name: input.name });
  if (!validation.success) {
    return { error: validation.errors[0] };
  }

  await prisma.organization.update({
    where: { id: input.orgId },
    data: { name: input.name },
  });

  return { success: true };
}
