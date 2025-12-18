'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Alert } from '@/components/ui/alert';
import { addTicketReply } from '@/app/portal/tickets/[id]/actions';

interface Props {
  ticketId: string;
  orgId: string;
  cannedResponses: Array<{ id: string; title: string; body: string }>;
}

export function AgentReplyForm({ ticketId, orgId, cannedResponses }: Props) {
  const router = useRouter();
  const [body, setBody] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showCanned, setShowCanned] = useState(false);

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
        isInternal,
      });

      if (result.error) {
        setError(result.error);
        setLoading(false);
        return;
      }

      setBody('');
      setIsInternal(false);
      router.refresh();
    } catch {
      setError('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function applyCannedResponse(response: { body: string }) {
    setBody(response.body);
    setShowCanned(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <Alert variant="error">
          {error}
        </Alert>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="replyType"
              checked={!isInternal}
              onChange={() => setIsInternal(false)}
              className="text-primary-600"
            />
            <span className="text-sm text-gray-700">Public reply</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="replyType"
              checked={isInternal}
              onChange={() => setIsInternal(true)}
              className="text-yellow-600"
            />
            <span className="text-sm text-gray-700">Internal note</span>
          </label>
        </div>

        {cannedResponses.length > 0 && (
          <div className="relative">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowCanned(!showCanned)}
            >
              Canned responses
            </Button>
            {showCanned && (
              <div className="absolute right-0 top-full mt-1 w-64 bg-white rounded-md shadow-lg border border-gray-200 z-10">
                <div className="py-1 max-h-60 overflow-y-auto">
                  {cannedResponses.map((response) => (
                    <button
                      key={response.id}
                      type="button"
                      className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                      onClick={() => applyCannedResponse(response)}
                    >
                      {response.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {isInternal && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-md px-3 py-2 text-sm text-yellow-800">
          Internal notes are only visible to agents and will not be sent to the customer.
        </div>
      )}

      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={isInternal ? 'Add an internal note...' : 'Type your reply to the customer...'}
        rows={4}
        required
        maxLength={10000}
        className={isInternal ? 'border-yellow-300 focus:border-yellow-500 focus:ring-yellow-500' : ''}
        aria-label={isInternal ? 'Internal note' : 'Reply message'}
      />

      <div className="flex justify-end">
        <Button
          type="submit"
          loading={loading}
          disabled={!body.trim()}
          className={isInternal ? 'bg-yellow-600 hover:bg-yellow-700' : ''}
        >
          {isInternal ? 'Add Internal Note' : 'Send Reply'}
        </Button>
      </div>
    </form>
  );
}
