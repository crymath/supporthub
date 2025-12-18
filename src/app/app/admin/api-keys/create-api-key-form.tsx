'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert } from '@/components/ui/alert';
import { createApiKey } from './actions';

interface Props {
  orgId: string;
}

export function CreateApiKeyForm({ orgId }: Props) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [newKey, setNewKey] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNewKey('');
    setLoading(true);

    try {
      const result = await createApiKey({ orgId, name });

      if (result.error) {
        setError(result.error);
      } else if (result.key) {
        setNewKey(result.key);
        setName('');
        router.refresh();
      }
    } catch {
      setError('An error occurred');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {error && <Alert variant="error">{error}</Alert>}

      {newKey && (
        <Alert variant="success">
          <p className="font-medium mb-2">API Key Created Successfully!</p>
          <p className="text-sm mb-2">
            Copy this key now. You won&apos;t be able to see it again:
          </p>
          <code className="block bg-green-100 p-2 rounded text-xs break-all">
            {newKey}
          </code>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="flex gap-4">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Key name (e.g., Production API)"
          required
          className="flex-1"
          aria-label="API key name"
        />
        <Button type="submit" loading={loading}>
          Create Key
        </Button>
      </form>
    </div>
  );
}
