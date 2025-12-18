'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert } from '@/components/ui/alert';
import { updateSLARule } from './actions';
import type { TicketPriority } from '@prisma/client';

interface Props {
  orgId: string;
  priority: TicketPriority;
  existingRule?: {
    firstResponseHours: number;
    resolutionHours: number | null;
  };
}

export function SLARuleForm({ orgId, priority, existingRule }: Props) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [firstResponseHours, setFirstResponseHours] = useState(
    existingRule?.firstResponseHours?.toString() || ''
  );
  const [resolutionHours, setResolutionHours] = useState(
    existingRule?.resolutionHours?.toString() || ''
  );
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await updateSLARule({
        orgId,
        priority,
        firstResponseHours: parseInt(firstResponseHours, 10),
        resolutionHours: resolutionHours ? parseInt(resolutionHours, 10) : null,
      });

      if (result.error) {
        setError(result.error);
      } else {
        setIsEditing(false);
        router.refresh();
      }
    } catch {
      setError('An error occurred');
    } finally {
      setLoading(false);
    }
  }

  if (!isEditing) {
    return (
      <Button variant="secondary" size="sm" onClick={() => setIsEditing(true)}>
        {existingRule ? 'Edit' : 'Configure'}
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 border-t pt-4 mt-4">
      {error && <Alert variant="error">{error}</Alert>}

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="First Response (hours)"
          type="number"
          min="1"
          max="168"
          value={firstResponseHours}
          onChange={(e) => setFirstResponseHours(e.target.value)}
          required
        />

        <Input
          label="Resolution Target (hours, optional)"
          type="number"
          min="1"
          max="720"
          value={resolutionHours}
          onChange={(e) => setResolutionHours(e.target.value)}
        />
      </div>

      <div className="flex gap-2">
        <Button type="submit" loading={loading} size="sm">
          Save
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setIsEditing(false)}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
