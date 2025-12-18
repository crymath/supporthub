import { cookies } from 'next/headers';
import { prisma } from './db';
import { auth, getUserMemberships } from './auth';
import type { Role } from '@prisma/client';

const ORG_COOKIE_NAME = 'supporthub_org';

export interface CurrentOrg {
  id: string;
  slug: string;
  name: string;
  role: Role;
}

// Get current organization from cookie or first available
export async function getCurrentOrg(): Promise<CurrentOrg | null> {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }

  const memberships = await getUserMemberships(session.user.id);
  if (memberships.length === 0) {
    return null;
  }

  const cookieStore = await cookies();
  const savedOrgSlug = cookieStore.get(ORG_COOKIE_NAME)?.value;

  // Try to use saved org if user has access
  if (savedOrgSlug) {
    const savedOrg = memberships.find((m) => m.orgSlug === savedOrgSlug);
    if (savedOrg) {
      return {
        id: savedOrg.orgId,
        slug: savedOrg.orgSlug,
        name: savedOrg.orgName,
        role: savedOrg.role,
      };
    }
  }

  // Default to first org
  const firstOrg = memberships[0];
  return {
    id: firstOrg.orgId,
    slug: firstOrg.orgSlug,
    name: firstOrg.orgName,
    role: firstOrg.role,
  };
}

// Get organization by slug and verify user access
export async function getOrgWithAccess(slug: string): Promise<CurrentOrg | null> {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }

  const membership = await prisma.membership.findFirst({
    where: {
      userId: session.user.id,
      org: { slug },
    },
    include: {
      org: {
        select: { id: true, slug: true, name: true },
      },
    },
  });

  if (!membership) {
    return null;
  }

  return {
    id: membership.org.id,
    slug: membership.org.slug,
    name: membership.org.name,
    role: membership.role,
  };
}
