import { redirect } from 'next/navigation';
import { auth, canAccessAdmin } from '@/lib/auth';
import { getCurrentOrg } from '@/lib/org-context';
import { prisma } from '@/lib/db';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { roleColors, formatDateTime } from '@/lib/utils';
import { InviteUserForm } from './invite-user-form';
import { UpdateRoleForm } from './update-role-form';

export const metadata = {
  title: 'User Management - SupportHub',
};

async function getOrgUsers(orgId: string) {
  const memberships = await prisma.membership.findMany({
    where: { orgId },
    include: {
      user: {
        select: { id: true, name: true, email: true, createdAt: true },
      },
    },
    orderBy: [
      { role: 'asc' },
      { createdAt: 'asc' },
    ],
  });

  return memberships;
}

export default async function UsersPage() {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const currentOrg = await getCurrentOrg();
  if (!currentOrg || !canAccessAdmin(currentOrg.role)) redirect('/portal');

  const memberships = await getOrgUsers(currentOrg.id);

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
      </div>

      {/* Invite user */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <CardTitle className="mb-4">Invite User</CardTitle>
          <InviteUserForm orgId={currentOrg.id} />
        </CardContent>
      </Card>

      {/* User list */}
      <Card>
        <CardContent className="p-6">
          <CardTitle className="mb-4">Members ({memberships.length})</CardTitle>

          <div className="space-y-4">
            {memberships.map((membership) => (
              <div
                key={membership.id}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
              >
                <div className="flex items-center gap-4">
                  <Avatar name={membership.user.name} />
                  <div>
                    <p className="font-medium text-gray-900">{membership.user.name}</p>
                    <p className="text-sm text-gray-500">{membership.user.email}</p>
                    <p className="text-xs text-gray-400">
                      Joined {formatDateTime(membership.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <Badge className={roleColors[membership.role]}>
                    {membership.role.toLowerCase()}
                  </Badge>

                  {/* Allow role changes (but not for yourself or the last owner) */}
                  {membership.user.id !== session.user.id && (
                    <UpdateRoleForm
                      orgId={currentOrg.id}
                      userId={membership.user.id}
                      currentRole={membership.role}
                      userName={membership.user.name}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
