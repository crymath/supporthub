'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Alert } from '@/components/ui/alert';
import { revokeApiKey } from './actions';

interface Props {
  orgId: string;
  keyId: string;
  keyName: string;
}

export function RevokeApiKeyButton({ orgId, keyId, keyName }: Props) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRevoke() {
    setError('');
    setLoading(true);

    try {
      const result = await revokeApiKey({ orgId, keyId });

      if (result.error) {
        setError(result.error);
      } else {
        setIsOpen(false);
        router.refresh();
      }
    } catch {
      setError('An error occurred');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Button variant="danger" size="sm" onClick={() => setIsOpen(true)}>
        Revoke
      </Button>

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Revoke API Key"
      >
        <div className="space-y-4">
          {error && <Alert variant="error">{error}</Alert>}

          <p className="text-gray-600">
            Are you sure you want to revoke the API key &quot;<strong>{keyName}</strong>&quot;?
          </p>
          <p className="text-sm text-gray-500">
            This action cannot be undone. Any applications using this key will immediately lose access.
          </p>

          <div className="flex justify-end gap-3">
            <Button
              variant="secondary"
              onClick={() => setIsOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleRevoke}
              loading={loading}
            >
              Revoke Key
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
