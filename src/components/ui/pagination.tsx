'use client';

import Link from 'next/link';
import { cn } from '@/lib/utils';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  baseUrl: string;
}

export function Pagination({ currentPage, totalPages, baseUrl }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages: (number | '...')[] = [];

  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) {
      pages.push(i);
    }
  } else {
    pages.push(1);

    if (currentPage > 3) {
      pages.push('...');
    }

    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (currentPage < totalPages - 2) {
      pages.push('...');
    }

    pages.push(totalPages);
  }

  function getUrl(page: number): string {
    const url = new URL(baseUrl, 'http://localhost');
    url.searchParams.set('page', page.toString());
    return `${url.pathname}${url.search}`;
  }

  return (
    <nav className="flex items-center justify-center gap-1" aria-label="Pagination">
      <Link
        href={getUrl(Math.max(1, currentPage - 1))}
        className={cn(
          'px-3 py-2 text-sm font-medium rounded-md',
          currentPage === 1
            ? 'text-gray-300 pointer-events-none'
            : 'text-gray-700 hover:bg-gray-100'
        )}
        aria-disabled={currentPage === 1}
      >
        Previous
      </Link>

      {pages.map((page, idx) => (
        page === '...' ? (
          <span key={`ellipsis-${idx}`} className="px-3 py-2 text-gray-500">
            ...
          </span>
        ) : (
          <Link
            key={page}
            href={getUrl(page)}
            className={cn(
              'px-3 py-2 text-sm font-medium rounded-md',
              page === currentPage
                ? 'bg-primary-600 text-white'
                : 'text-gray-700 hover:bg-gray-100'
            )}
            aria-current={page === currentPage ? 'page' : undefined}
          >
            {page}
          </Link>
        )
      ))}

      <Link
        href={getUrl(Math.min(totalPages, currentPage + 1))}
        className={cn(
          'px-3 py-2 text-sm font-medium rounded-md',
          currentPage === totalPages
            ? 'text-gray-300 pointer-events-none'
            : 'text-gray-700 hover:bg-gray-100'
        )}
        aria-disabled={currentPage === totalPages}
      >
        Next
      </Link>
    </nav>
  );
}
