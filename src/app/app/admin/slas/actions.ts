'use server';

import { prisma } from '@/lib/db';
import { auth, canAccessAdmin, getUserRole } from '@/lib/auth';
import { createAuditLog } from '@/lib/authorization';
import { slaRuleSchema, validateInput } from '@/lib/validation';
import type { TicketPriority } from '@prisma/client';

interface UpdateSLARuleInput {
  orgId: string;
  priority: TicketPriority;
  firstResponseHours: number;
  resolutionHours: number | null;
}

export async function updateSLARule(input: UpdateSLARuleInput) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: 'Not authenticated' };
  }

  const role = await getUserRole(session.user.id, input.orgId);
  if (!role || !canAccessAdmin(role)) {
    return { error: 'Access denied' };
  }

  const validation = validateInput(slaRuleSchema, {
    priority: input.priority,
    firstResponseHours: input.firstResponseHours,
    resolutionHours: input.resolutionHours,
  });

  if (!validation.success) {
    return { error: validation.errors[0] };
  }

  // Get existing rule for audit
  const existingRule = await prisma.sLARule.findUnique({
    where: {
      orgId_priority: {
        orgId: input.orgId,
        priority: input.priority,
      },
    },
  });

  // Upsert the rule
  const rule = await prisma.sLARule.upsert({
    where: {
      orgId_priority: {
        orgId: input.orgId,
        priority: input.priority,
      },
    },
    create: {
      orgId: input.orgId,
      priority: input.priority,
      firstResponseHours: input.firstResponseHours,
      resolutionHours: input.resolutionHours,
    },
    update: {
      firstResponseHours: input.firstResponseHours,
      resolutionHours: input.resolutionHours,
    },
  });

  // Audit log
  await createAuditLog({
    orgId: input.orgId,
    actorId: session.user.id,
    action: existingRule ? 'UPDATE_SLA' : 'CREATE_SLA',
    entityType: 'SLARule',
    entityId: rule.id,
    beforeJson: existingRule ? JSON.stringify({
      firstResponseHours: existingRule.firstResponseHours,
      resolutionHours: existingRule.resolutionHours,
    }) : undefined,
    afterJson: JSON.stringify({
      priority: input.priority,
      firstResponseHours: input.firstResponseHours,
      resolutionHours: input.resolutionHours,
    }),
  });

  return { success: true };
}
