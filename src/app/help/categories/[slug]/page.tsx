import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';

const DEFAULT_ORG_SLUG = 'acme';

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const org = await prisma.organization.findUnique({
    where: { slug: DEFAULT_ORG_SLUG },
  });

  if (!org) return { title: 'Category Not Found' };

  const category = await prisma.kBCategory.findFirst({
    where: { orgId: org.id, slug },
  });

  if (!category) return { title: 'Category Not Found' };

  return {
    title: `${category.title} - Help Center - SupportHub`,
    description: `Browse articles in ${category.title}`,
  };
}

async function getCategoryData(slug: string) {
  const org = await prisma.organization.findUnique({
    where: { slug: DEFAULT_ORG_SLUG },
  });

  if (!org) return null;

  const category = await prisma.kBCategory.findFirst({
    where: { orgId: org.id, slug },
    include: {
      articles: {
        where: { published: true },
        orderBy: { updatedAt: 'desc' },
      },
    },
  });

  return category;
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const category = await getCategoryData(slug);

  if (!category) {
    notFound();
  }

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

      <main id="main-content" className="max-w-5xl mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex items-center gap-2 text-sm text-gray-500">
            <li>
              <Link href="/help" className="hover:text-gray-700">
                Help Center
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-gray-900 font-medium">
              {category.title}
            </li>
          </ol>
        </nav>

        <h1 className="text-2xl font-bold text-gray-900 mb-8">{category.title}</h1>

        {category.articles.length > 0 ? (
          <div className="space-y-3">
            {category.articles.map((article) => (
              <Link
                key={article.id}
                href={`/help/articles/${article.slug}`}
                className="block p-4 bg-white rounded-lg border border-gray-200 hover:border-primary-300 transition-colors"
              >
                <h2 className="font-medium text-gray-900">{article.title}</h2>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">No articles in this category yet.</p>
        )}

        <div className="mt-8">
          <Link href="/help" className="text-primary-600 hover:text-primary-800">
            &larr; Back to Help Center
          </Link>
        </div>
      </main>
    </div>
  );
}
