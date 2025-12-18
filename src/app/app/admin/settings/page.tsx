import { redirect } from 'next/navigation';
import { auth, canAccessAdmin } from '@/lib/auth';
import { getCurrentOrg } from '@/lib/org-context';
import { prisma } from '@/lib/db';
import { Card, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import { OrgSettingsForm } from './org-settings-form';

export const metadata = {
  title: 'Organization Settings - SupportHub',
};

async function getOrgSettings(orgId: string) {
  const org = await prisma.organization.findUnique({
    where: { id: orgId },
  });

  return org;
}

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const currentOrg = await getCurrentOrg();
  if (!currentOrg || !canAccessAdmin(currentOrg.role)) redirect('/portal');

  const org = await getOrgSettings(currentOrg.id);

  if (!org) redirect('/portal');

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Organization Settings</h1>

      <Card>
        <CardContent className="p-6">
          <CardTitle>General</CardTitle>
          <CardDescription className="mb-6">
            Manage your organization settings
          </CardDescription>

          <OrgSettingsForm
            orgId={org.id}
            initialName={org.name}
            slug={org.slug}
          />
        </CardContent>
      </Card>
    </div>
  );
}
