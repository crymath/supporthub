import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { prisma } from './db';
import type { Role } from '@prisma/client';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      email?: string | null;
      name?: string | null;
      image?: string | null;
    };
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = credentials.email as string;
        const password = credentials.password as string;

        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user) {
          return null;
        }

        const isValidPassword = await bcrypt.compare(password, user.passwordHash);

        if (!isValidPassword) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
  },
  trustHost: true,
});

// Helper type for membership with role
export interface UserMembership {
  orgId: string;
  orgSlug: string;
  orgName: string;
  role: Role;
}

// Get user's memberships
export async function getUserMemberships(userId: string): Promise<UserMembership[]> {
  const memberships = await prisma.membership.findMany({
    where: { userId },
    include: {
      org: {
        select: {
          id: true,
          slug: true,
          name: true,
        },
      },
    },
  });

  return memberships.map((m) => ({
    orgId: m.org.id,
    orgSlug: m.org.slug,
    orgName: m.org.name,
    role: m.role,
  }));
}

// Get user's role in a specific org
export async function getUserRole(userId: string, orgId: string): Promise<Role | null> {
  const membership = await prisma.membership.findUnique({
    where: {
      orgId_userId: {
        orgId,
        userId,
      },
    },
  });

  return membership?.role ?? null;
}

// Check if user has minimum role level
export function hasMinRole(userRole: Role, requiredRole: Role): boolean {
  const roleOrder: Role[] = ['REQUESTER', 'AGENT', 'ADMIN', 'OWNER'];
  const userIndex = roleOrder.indexOf(userRole);
  const requiredIndex = roleOrder.indexOf(requiredRole);
  return userIndex >= requiredIndex;
}

// Check if user can access admin features
export function canAccessAdmin(role: Role): boolean {
  return role === 'OWNER' || role === 'ADMIN';
}

// Check if user can access agent features
export function canAccessAgent(role: Role): boolean {
  return role === 'OWNER' || role === 'ADMIN' || role === 'AGENT';
}
