import { redirect } from 'next/navigation';
import { auth, canAccessAdmin } from '@/lib/auth';
import { getCurrentOrg } from '@/lib/org-context';
import { Card, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { roleColors } from '@/lib/utils';

export const metadata = {
  title: 'Roles & Permissions - SupportHub',
};

const ROLES = [
  {
    name: 'OWNER',
    description: 'Full access to all organization features and settings. Can transfer ownership.',
    permissions: [
      'All Admin permissions',
      'Transfer organization ownership',
      'Delete organization',
      'Promote users to Owner',
    ],
  },
  {
    name: 'ADMIN',
    description: 'Can manage organization settings, users, and all support operations.',
    permissions: [
      'All Agent permissions',
      'Manage organization settings',
      'Invite and remove users',
      'Change user roles (except Owner)',
      'Manage SLA rules',
      'Create and revoke API keys',
      'View audit logs',
    ],
  },
  {
    name: 'AGENT',
    description: 'Can handle support tickets and manage knowledge base content.',
    permissions: [
      'View all tickets in organization',
      'Reply to tickets (public and internal notes)',
      'Change ticket status, priority, and assignee',
      'Add and remove tags from tickets',
      'View customer profiles',
      'Create and edit KB articles',
      'Use canned responses',
    ],
  },
  {
    name: 'REQUESTER',
    description: 'Can create and view their own support tickets.',
    permissions: [
      'Create support tickets',
      'View and reply to own tickets',
      'View public knowledge base',
      'Provide article feedback',
    ],
  },
];

export default async function RolesPage() {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const currentOrg = await getCurrentOrg();
  if (!currentOrg || !canAccessAdmin(currentOrg.role)) redirect('/portal');

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Roles & Permissions</h1>
      <p className="text-gray-600 mb-6">
        Understanding the different roles and their capabilities in your organization.
      </p>

      <div className="space-y-6">
        {ROLES.map((role) => (
          <Card key={role.name}>
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <CardTitle>{role.name}</CardTitle>
                <Badge className={roleColors[role.name]}>
                  {role.name.toLowerCase()}
                </Badge>
              </div>
              <CardDescription className="mb-4">{role.description}</CardDescription>

              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-2">Permissions:</h4>
                <ul className="space-y-1">
                  {role.permissions.map((permission, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-sm text-gray-600">
                      <svg
                        className="w-4 h-4 text-green-500 flex-shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                      {permission}
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
