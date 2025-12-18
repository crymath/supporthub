'use server';

import { prisma } from '@/lib/db';
import { auth } from '@/lib/auth';

const DEFAULT_ORG_SLUG = 'acme';

export async function submitArticleFeedback(articleId: string, wasHelpful: boolean) {
  // Get org
  const org = await prisma.organization.findUnique({
    where: { slug: DEFAULT_ORG_SLUG },
  });

  if (!org) {
    throw new Error('Organization not found');
  }

  // Verify article exists and belongs to org
  const article = await prisma.kBArticle.findFirst({
    where: {
      id: articleId,
      orgId: org.id,
      published: true,
    },
  });

  if (!article) {
    throw new Error('Article not found');
  }

  // Get optional user ID
  const session = await auth();
  const userId = session?.user?.id;

  // Create feedback
  await prisma.articleFeedback.create({
    data: {
      orgId: org.id,
      articleId: article.id,
      userId,
      wasHelpful,
    },
  });

  return { success: true };
}
