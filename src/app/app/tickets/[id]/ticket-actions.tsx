'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Alert } from '@/components/ui/alert';
import { updateTicket, addTagToTicket, removeTagFromTicket } from './actions';
import type { TicketStatus, TicketPriority, Tag } from '@prisma/client';

interface Props {
  ticket: {
    id: string;
    status: TicketStatus;
    priority: TicketPriority;
    assigneeId: string | null;
  };
  orgId: string;
  agents: Array<{ id: string; name: string }>;
  availableTags: Tag[];
  currentTags: Tag[];
}

export function TicketActions({ ticket, orgId, agents, availableTags, currentTags }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState(ticket.status);
  const [priority, setPriority] = useState(ticket.priority);
  const [assigneeId, setAssigneeId] = useState(ticket.assigneeId || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleUpdate() {
    setError('');
    setLoading(true);

    try {
      const result = await updateTicket({
        ticketId: ticket.id,
        orgId,
        status,
        priority,
        assigneeId: assigneeId || null,
      });

      if (result.error) {
        setError(result.error);
      } else {
        router.refresh();
      }
    } catch {
      setError('An error occurred');
    } finally {
      setLoading(false);
    }
  }

  async function handleAddTag(tagId: string) {
    try {
      await addTagToTicket({ ticketId: ticket.id, orgId, tagId });
      router.refresh();
    } catch {
      setError('Failed to add tag');
    }
  }

  async function handleRemoveTag(tagId: string) {
    try {
      await removeTagFromTicket({ ticketId: ticket.id, orgId, tagId });
      router.refresh();
    } catch {
      setError('Failed to remove tag');
    }
  }

  const currentTagIds = currentTags.map((t) => t.id);
  const availableToAdd = availableTags.filter((t) => !currentTagIds.includes(t.id));

  return (
    <div className="space-y-4">
      {error && <Alert variant="error">{error}</Alert>}

      <Select
        label="Status"
        value={status}
        onChange={(e) => setStatus(e.target.value as TicketStatus)}
        options={[
          { value: 'OPEN', label: 'Open' },
          { value: 'PENDING', label: 'Pending' },
          { value: 'RESOLVED', label: 'Resolved' },
          { value: 'CLOSED', label: 'Closed' },
        ]}
      />

      <Select
        label="Priority"
        value={priority}
        onChange={(e) => setPriority(e.target.value as TicketPriority)}
        options={[
          { value: 'LOW', label: 'Low' },
          { value: 'MEDIUM', label: 'Medium' },
          { value: 'HIGH', label: 'High' },
          { value: 'URGENT', label: 'Urgent' },
        ]}
      />

      <Select
        label="Assignee"
        value={assigneeId}
        onChange={(e) => setAssigneeId(e.target.value)}
        options={[
          { value: '', label: 'Unassigned' },
          ...agents.map((a) => ({ value: a.id, label: a.name })),
        ]}
      />

      <Button
        onClick={handleUpdate}
        loading={loading}
        className="w-full"
        disabled={
          status === ticket.status &&
          priority === ticket.priority &&
          assigneeId === (ticket.assigneeId || '')
        }
      >
        Update Ticket
      </Button>

      {/* Tags management */}
      {availableTags.length > 0 && (
        <div className="pt-4 border-t border-gray-200">
          <label className="block text-sm font-medium text-gray-700 mb-2">Tags</label>

          {/* Current tags */}
          {currentTags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {currentTags.map((tag) => (
                <span
                  key={tag.id}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs bg-gray-100 text-gray-700"
                >
                  {tag.name}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag.id)}
                    className="text-gray-400 hover:text-gray-600"
                    aria-label={`Remove tag ${tag.name}`}
                  >
                    &times;
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Add tag */}
          {availableToAdd.length > 0 && (
            <select
              className="w-full text-sm border border-gray-300 rounded-md px-2 py-1"
              value=""
              onChange={(e) => {
                if (e.target.value) {
                  handleAddTag(e.target.value);
                }
              }}
              aria-label="Add tag"
            >
              <option value="">Add tag...</option>
              {availableToAdd.map((tag) => (
                <option key={tag.id} value={tag.id}>
                  {tag.name}
                </option>
              ))}
            </select>
          )}
        </div>
      )}
    </div>
  );
}
