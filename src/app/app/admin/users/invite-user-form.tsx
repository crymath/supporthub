'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Alert } from '@/components/ui/alert';
import { inviteUser } from './actions';

interface Props {
  orgId: string;
}

export function InviteUserForm({ orgId }: Props) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('REQUESTER');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const result = await inviteUser({
        orgId,
        name,
        email,
        role: role as 'ADMIN' | 'AGENT' | 'REQUESTER',
      });

      if (result.error) {
        setError(result.error);
      } else {
        setSuccess(`User ${name} has been added with temporary password: ${result.tempPassword}`);
        setName('');
        setEmail('');
        setRole('REQUESTER');
        router.refresh();
      }
    } catch {
      setError('An error occurred');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <Alert variant="error">{error}</Alert>}
      {success && (
        <Alert variant="success">
          {success}
          <p className="text-xs mt-1">Please share this password securely with the user.</p>
        </Alert>
      )}

      <div className="grid grid-cols-3 gap-4">
        <Input
          label="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          placeholder="John Doe"
        />

        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="john@example.com"
        />

        <Select
          label="Role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          options={[
            { value: 'REQUESTER', label: 'Requester' },
            { value: 'AGENT', label: 'Agent' },
            { value: 'ADMIN', label: 'Admin' },
          ]}
        />
      </div>

      <Button type="submit" loading={loading}>
        Add User
      </Button>
    </form>
  );
}
