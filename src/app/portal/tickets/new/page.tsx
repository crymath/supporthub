import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getCurrentOrg } from '@/lib/org-context';
import { CreateTicketForm } from './create-ticket-form';

export const metadata = {
  title: 'New Ticket - SupportHub',
};

export default async function NewTicketPage() {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const currentOrg = await getCurrentOrg();
  if (!currentOrg) redirect('/login');

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Create New Ticket</h1>
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <CreateTicketForm orgId={currentOrg.id} />
      </div>
    </div>
  );
}
