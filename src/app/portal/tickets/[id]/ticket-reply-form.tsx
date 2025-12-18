'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Alert } from '@/components/ui/alert';
import { addTicketReply } from './actions';

interface Props {
  ticketId: string;
  orgId: string;
}

export function TicketReplyForm({ ticketId, orgId }: Props) {
  const router = useRouter();
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;

    setError('');
    setLoading(true);

    try {
      const result = await addTicketReply({
        ticketId,
        orgId,
        body,
        isInternal: false,
      });

      if (result.error) {
        setError(result.error);
        setLoading(false);
        return;
      }

      setBody('');
      router.refresh();
    } catch {
      setError('An error occurred. Please try again.');
    } finally {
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

      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Type your message..."
        rows={4}
        required
        maxLength={10000}
        aria-label="Reply message"
      />

      <div className="flex justify-end">
        <Button type="submit" loading={loading} disabled={!body.trim()}>
          Send Reply
        </Button>
      </div>
    </form>
  );
}
