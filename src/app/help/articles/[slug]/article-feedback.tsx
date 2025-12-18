'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { submitArticleFeedback } from './actions';

interface Props {
  articleId: string;
}

export function ArticleFeedback({ articleId }: Props) {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleFeedback(wasHelpful: boolean) {
    setLoading(true);
    try {
      await submitArticleFeedback(articleId, wasHelpful);
      setSubmitted(true);
    } catch (error) {
      console.error('Failed to submit feedback:', error);
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <p className="text-sm text-gray-600">
        Thank you for your feedback!
      </p>
    );
  }

  return (
    <div className="flex items-center gap-4">
      <span className="text-sm text-gray-600">Was this article helpful?</span>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => handleFeedback(true)}
          disabled={loading}
          aria-label="Yes, this was helpful"
        >
          Yes
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => handleFeedback(false)}
          disabled={loading}
          aria-label="No, this was not helpful"
        >
          No
        </Button>
      </div>
    </div>
  );
}
