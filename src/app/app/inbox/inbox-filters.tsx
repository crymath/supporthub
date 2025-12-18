'use client';

import { useRouter, useSearchParams } from 'next/navigation';

interface InboxFiltersProps {
  currentStatus?: string;
  currentPriority?: string;
  currentAssignee?: string;
}

export function InboxFilters({ currentStatus, currentPriority, currentAssignee }: InboxFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function buildUrl(newParams: Record<string, string | undefined>) {
    const params = new URLSearchParams(searchParams.toString());

    // Update with new params
    Object.entries(newParams).forEach(([key, value]) => {
      if (value && value !== 'all') {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });

    // Reset to page 1 when filters change
    params.delete('page');

    const queryString = params.toString();
    return `/app/inbox${queryString ? '?' + queryString : ''}`;
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
      <div className="flex flex-wrap gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Status</label>
          <select
            className="text-sm border border-gray-300 rounded-md px-2 py-1"
            value={currentStatus || 'all'}
            onChange={(e) => {
              router.push(buildUrl({ status: e.target.value }));
            }}
          >
            <option value="all">All</option>
            <option value="OPEN">Open</option>
            <option value="PENDING">Pending</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Priority</label>
          <select
            className="text-sm border border-gray-300 rounded-md px-2 py-1"
            value={currentPriority || 'all'}
            onChange={(e) => {
              router.push(buildUrl({ priority: e.target.value }));
            }}
          >
            <option value="all">All</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Assignee</label>
          <select
            className="text-sm border border-gray-300 rounded-md px-2 py-1"
            value={currentAssignee || 'all'}
            onChange={(e) => {
              router.push(buildUrl({ assignee: e.target.value }));
            }}
          >
            <option value="all">All</option>
            <option value="me">Assigned to me</option>
            <option value="unassigned">Unassigned</option>
          </select>
        </div>
      </div>
    </div>
  );
}
