import { redirect } from 'next/navigation';
import { auth, canAccessAdmin } from '@/lib/auth';
import { getCurrentOrg } from '@/lib/org-context';
import { prisma } from '@/lib/db';
import { Card, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import { Pagination } from '@/components/ui/pagination';
import { formatDateTime } from '@/lib/utils';

export const metadata = {
  title: 'Email Outbox - SupportHub',
};

const ITEMS_PER_PAGE = 20;

interface Props {
  searchParams: Promise<{ page?: string }>;
}

async function getEmails(orgId: string, page: number) {
  const [emails, total] = await Promise.all([
    prisma.outboxEmail.findMany({
      where: { orgId },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * ITEMS_PER_PAGE,
      take: ITEMS_PER_PAGE,
    }),
    prisma.outboxEmail.count({ where: { orgId } }),
  ]);

  return { emails, total, totalPages: Math.ceil(total / ITEMS_PER_PAGE) };
}

export default async function OutboxPage({ searchParams }: Props) {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const currentOrg = await getCurrentOrg();
  if (!currentOrg || !canAccessAdmin(currentOrg.role)) redirect('/portal');

  const params = await searchParams;
  const page = parseInt(params.page || '1', 10);
  const { emails, total, totalPages } = await getEmails(currentOrg.id, page);

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Email Outbox</h1>
      <p className="text-gray-600 mb-6">
        View all emails sent by the system. In production, these would be sent via an email service.
      </p>

      <Card>
        <CardContent className="p-6">
          <CardTitle className="mb-4">Sent Emails ({total})</CardTitle>

          {emails.length > 0 ? (
            <div className="space-y-4">
              {emails.map((email) => (
                <div
                  key={email.id}
                  className="p-4 border border-gray-200 rounded-lg"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-medium text-gray-900">{email.subject}</p>
                      <p className="text-sm text-gray-500">
                        To: {email.toEmail}
                      </p>
                    </div>
                    <p className="text-xs text-gray-400">
                      {formatDateTime(email.createdAt)}
                    </p>
                  </div>
                  <pre className="text-sm text-gray-600 bg-gray-50 p-3 rounded whitespace-pre-wrap font-sans">
                    {email.bodyText}
                  </pre>
                </div>
              ))}

              {totalPages > 1 && (
                <div className="mt-6">
                  <Pagination
                    currentPage={page}
                    totalPages={totalPages}
                    baseUrl="/app/admin/outbox"
                  />
                </div>
              )}
            </div>
          ) : (
            <p className="text-gray-500">No emails sent yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
