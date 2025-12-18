'use server';

import { prisma } from '@/lib/db';
import { auth, canAccessAdmin, getUserRole } from '@/lib/auth';
import { createAuditLog } from '@/lib/authorization';
import { createApiKeySchema, validateInput } from '@/lib/validation';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

interface CreateApiKeyInput {
  orgId: string;
  name: string;
}

export async function createApiKey(input: CreateApiKeyInput) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: 'Not authenticated' };
  }

  const role = await getUserRole(session.user.id, input.orgId);
  if (!role || !canAccessAdmin(role)) {
    return { error: 'Access denied' };
  }

  const validation = validateInput(createApiKeySchema, { name: input.name });
  if (!validation.success) {
    return { error: validation.errors[0] };
  }

  // Generate a secure API key
  const rawKey = `shk_${uuidv4().replace(/-/g, '')}`;
  const keyPrefix = rawKey.slice(0, 12);
  const keyHash = await bcrypt.hash(rawKey, 12);

  // Create the key
  const apiKey = await prisma.apiKey.create({
    data: {
      orgId: input.orgId,
      name: input.name,
      keyPrefix,
      keyHash,
    },
  });

  // Audit log
  await createAuditLog({
    orgId: input.orgId,
    actorId: session.user.id,
    action: 'CREATE_API_KEY',
    entityType: 'ApiKey',
    entityId: apiKey.id,
    afterJson: JSON.stringify({ name: input.name, keyPrefix }),
  });

  // Return the full key only this one time
  return { key: rawKey };
}

interface RevokeApiKeyInput {
  orgId: string;
  keyId: string;
}

export async function revokeApiKey(input: RevokeApiKeyInput) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: 'Not authenticated' };
  }

  const role = await getUserRole(session.user.id, input.orgId);
  if (!role || !canAccessAdmin(role)) {
    return { error: 'Access denied' };
  }

  // Verify key belongs to org (tenant isolation)
  const apiKey = await prisma.apiKey.findFirst({
    where: {
      id: input.keyId,
      orgId: input.orgId,
    },
  });

  if (!apiKey) {
    return { error: 'API key not found' };
  }

  if (apiKey.revokedAt) {
    return { error: 'API key is already revoked' };
  }

  // Revoke the key
  await prisma.apiKey.update({
    where: { id: apiKey.id },
    data: { revokedAt: new Date() },
  });

  // Audit log
  await createAuditLog({
    orgId: input.orgId,
    actorId: session.user.id,
    action: 'REVOKE_API_KEY',
    entityType: 'ApiKey',
    entityId: apiKey.id,
    beforeJson: JSON.stringify({ name: apiKey.name, keyPrefix: apiKey.keyPrefix }),
  });

  return { success: true };
}
