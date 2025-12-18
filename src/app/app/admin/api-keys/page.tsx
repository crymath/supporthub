import { redirect } from 'next/navigation';
import { auth, canAccessAdmin } from '@/lib/auth';
import { getCurrentOrg } from '@/lib/org-context';
import { prisma } from '@/lib/db';
import { Card, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/utils';
import { CreateApiKeyForm } from './create-api-key-form';
import { RevokeApiKeyButton } from './revoke-api-key-button';

export const metadata = {
  title: 'API Keys - SupportHub',
};

async function getApiKeys(orgId: string) {
  return prisma.apiKey.findMany({
    where: { orgId },
    orderBy: { createdAt: 'desc' },
  });
}

export default async function ApiKeysPage() {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const currentOrg = await getCurrentOrg();
  if (!currentOrg || !canAccessAdmin(currentOrg.role)) redirect('/portal');

  const apiKeys = await getApiKeys(currentOrg.id);

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">API Keys</h1>
      <p className="text-gray-600 mb-6">
        Manage API keys for programmatic access to your organization&apos;s data.
      </p>

      {/* Create API key */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <CardTitle className="mb-2">Create New API Key</CardTitle>
          <CardDescription className="mb-4">
            API keys provide full access to your organization&apos;s data. Keep them secure.
          </CardDescription>
          <CreateApiKeyForm orgId={currentOrg.id} />
        </CardContent>
      </Card>

      {/* API key list */}
      <Card>
        <CardContent className="p-6">
          <CardTitle className="mb-4">Existing Keys ({apiKeys.length})</CardTitle>

          {apiKeys.length > 0 ? (
            <div className="space-y-4">
              {apiKeys.map((key) => (
                <div
                  key={key.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-gray-900">{key.name}</p>
                      {key.revokedAt ? (
                        <Badge variant="danger">Revoked</Badge>
                      ) : (
                        <Badge variant="success">Active</Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-500">
                      <code className="bg-gray-100 px-1 rounded">{key.keyPrefix}...</code>
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      Created {formatDateTime(key.createdAt)}
                      {key.revokedAt && ` • Revoked ${formatDateTime(key.revokedAt)}`}
                    </p>
                  </div>

                  {!key.revokedAt && (
                    <RevokeApiKeyButton
                      orgId={currentOrg.id}
                      keyId={key.id}
                      keyName={key.name}
                    />
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">No API keys created yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
