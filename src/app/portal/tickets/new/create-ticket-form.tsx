'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Alert } from '@/components/ui/alert';
import { createTicket } from './actions';

interface Props {
  orgId: string;
}

export function CreateTicketForm({ orgId }: Props) {
  const router = useRouter();
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await createTicket({
        orgId,
        subject,
        body,
        priority: priority as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT',
      });

      if (result.error) {
        setError(result.error);
        setLoading(false);
        return;
      }

      router.push(`/portal/tickets/${result.ticketId}`);
    } catch {
      setError('An error occurred. Please try again.');
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <Alert variant="error">
          {error}
        </Alert>
      )}

      <Input
        label="Subject"
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        required
        placeholder="Brief description of your issue"
        maxLength={200}
      />

      <Textarea
        label="Description"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        required
        placeholder="Please describe your issue in detail..."
        rows={6}
        maxLength={10000}
      />

      <Select
        label="Priority"
        value={priority}
        onChange={(e) => setPriority(e.target.value)}
        options={[
          { value: 'LOW', label: 'Low' },
          { value: 'MEDIUM', label: 'Medium' },
          { value: 'HIGH', label: 'High' },
          { value: 'URGENT', label: 'Urgent' },
        ]}
      />

      <div className="flex justify-end gap-3 pt-4">
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.back()}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          loading={loading}
        >
          Create Ticket
        </Button>
      </div>
    </form>
  );
}
