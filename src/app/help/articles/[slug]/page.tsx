import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { Markdown } from '@/components/markdown';
import { ArticleFeedback } from './article-feedback';
import { formatDate } from '@/lib/utils';

const DEFAULT_ORG_SLUG = 'acme';

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const org = await prisma.organization.findUnique({
    where: { slug: DEFAULT_ORG_SLUG },
  });

  if (!org) return { title: 'Article Not Found' };

  const article = await prisma.kBArticle.findFirst({
    where: { orgId: org.id, slug, published: true },
  });

  if (!article) return { title: 'Article Not Found' };

  return {
    title: `${article.title} - Help Center - SupportHub`,
    description: article.title,
  };
}

async function getArticleData(slug: string) {
  const org = await prisma.organization.findUnique({
    where: { slug: DEFAULT_ORG_SLUG },
  });

  if (!org) return null;

  const article = await prisma.kBArticle.findFirst({
    where: { orgId: org.id, slug, published: true },
    include: {
      category: true,
      _count: {
        select: { feedback: true },
      },
    },
  });

  if (!article) return null;

  // Get feedback stats
  const helpfulCount = await prisma.articleFeedback.count({
    where: { articleId: article.id, wasHelpful: true },
  });

  return { article, helpfulCount };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const data = await getArticleData(slug);

  if (!data) {
    notFound();
  }

  const { article, helpfulCount } = data;
  const totalFeedback = article._count.feedback;
  const helpfulPercent = totalFeedback > 0 ? Math.round((helpfulCount / totalFeedback) * 100) : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-primary-600">
        <nav className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-white">
            SupportHub
          </Link>
          <Link href="/login" className="text-white hover:text-primary-100">
            Sign in
          </Link>
        </nav>
      </header>

      <main id="main-content" className="max-w-3xl mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex items-center gap-2 text-sm text-gray-500">
            <li>
              <Link href="/help" className="hover:text-gray-700">
                Help Center
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href={`/help/categories/${article.category.slug}`}
                className="hover:text-gray-700"
              >
                {article.category.title}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-gray-900 font-medium truncate max-w-[200px]">
              {article.title}
            </li>
          </ol>
        </nav>

        {/* Article */}
        <article className="bg-white rounded-lg border border-gray-200 p-8">
          <header className="mb-6 pb-6 border-b border-gray-200">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              {article.title}
            </h1>
            <p className="text-sm text-gray-500">
              Last updated: {formatDate(article.updatedAt)}
            </p>
          </header>

          <Markdown content={article.bodyMarkdown} />

          {/* Feedback section */}
          <footer className="mt-8 pt-6 border-t border-gray-200">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <ArticleFeedback articleId={article.id} />
              {totalFeedback > 0 && (
                <p className="text-sm text-gray-500">
                  {helpfulPercent}% of {totalFeedback} found this helpful
                </p>
              )}
            </div>
          </footer>
        </article>

        <div className="mt-8 flex justify-between items-center">
          <Link href="/help" className="text-primary-600 hover:text-primary-800">
            &larr; Back to Help Center
          </Link>
          <Link
            href="/portal/tickets/new"
            className="text-primary-600 hover:text-primary-800"
          >
            Still need help? Contact us
          </Link>
        </div>
      </main>
    </div>
  );
}
