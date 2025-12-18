import { redirect } from 'next/navigation';
import { auth, canAccessAdmin } from '@/lib/auth';
import { getCurrentOrg } from '@/lib/org-context';
import { prisma } from '@/lib/db';
import { Card, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { priorityColors } from '@/lib/utils';
import { SLARuleForm } from './sla-rule-form';

export const metadata = {
  title: 'SLA Rules - SupportHub',
};

async function getSLARules(orgId: string) {
  return prisma.sLARule.findMany({
    where: { orgId },
    orderBy: { priority: 'desc' },
  });
}

const PRIORITIES = ['URGENT', 'HIGH', 'MEDIUM', 'LOW'] as const;

export default async function SLAsPage() {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const currentOrg = await getCurrentOrg();
  if (!currentOrg || !canAccessAdmin(currentOrg.role)) redirect('/portal');

  const slaRules = await getSLARules(currentOrg.id);

  // Map rules by priority
  const rulesByPriority: Record<string, typeof slaRules[0] | undefined> = {};
  slaRules.forEach((rule) => {
    rulesByPriority[rule.priority] = rule;
  });

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">SLA Rules</h1>
      <p className="text-gray-600 mb-6">
        Define Service Level Agreement rules for ticket response times by priority.
      </p>

      <div className="space-y-4">
        {PRIORITIES.map((priority) => {
          const rule = rulesByPriority[priority];
          return (
            <Card key={priority}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <CardTitle>{priority}</CardTitle>
                    <Badge className={priorityColors[priority]}>
                      {priority.toLowerCase()}
                    </Badge>
                  </div>
                </div>

                {rule ? (
                  <div className="text-sm text-gray-600 mb-4">
                    <p>First response: <strong>{rule.firstResponseHours} hours</strong></p>
                    {rule.resolutionHours && (
                      <p>Resolution target: <strong>{rule.resolutionHours} hours</strong></p>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 mb-4">No SLA rule configured</p>
                )}

                <SLARuleForm
                  orgId={currentOrg.id}
                  priority={priority}
                  existingRule={rule ? {
                    firstResponseHours: rule.firstResponseHours,
                    resolutionHours: rule.resolutionHours,
                  } : undefined}
                />
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
