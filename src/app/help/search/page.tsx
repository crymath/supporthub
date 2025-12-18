import Link from 'next/link';
import { prisma } from '@/lib/db';

const DEFAULT_ORG_SLUG = 'acme';

interface Props {
  searchParams: Promise<{ q?: string }>;
}

export async function generateMetadata({ searchParams }: Props) {
  const { q } = await searchParams;
  return {
    title: q ? `Search: ${q} - Help Center` : 'Search - Help Center',
  };
}

async function searchArticles(query: string) {
  if (!query || query.length < 2) return [];

  const org = await prisma.organization.findUnique({
    where: { slug: DEFAULT_ORG_SLUG },
  });

  if (!org) return [];

  // Simple search by title and body (case-insensitive)
  const articles = await prisma.kBArticle.findMany({
    where: {
      orgId: org.id,
      published: true,
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { bodyMarkdown: { contains: query, mode: 'insensitive' } },
      ],
    },
    include: {
      category: true,
    },
    take: 20,
  });

  return articles;
}

export default async function SearchPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const query = q?.trim() || '';
  const results = await searchArticles(query);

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
        <div className="max-w-5xl mx-auto px-4 py-8">
          <form action="/help/search" method="GET" className="max-w-xl">
            <label htmlFor="search" className="sr-only">Search help articles</label>
            <div className="relative">
              <input
                type="search"
                id="search"
                name="q"
                defaultValue={query}
                placeholder="Search for articles..."
                className="w-full px-4 py-3 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white"
              />
              <button
                type="submit"
                className="absolute right-2 top-1/2 -translate-y-1/2 px-4 py-1.5 bg-primary-600 text-white rounded-md hover:bg-primary-700"
              >
                Search
              </button>
            </div>
          </form>
        </div>
      </header>

      <main id="main-content" className="max-w-5xl mx-auto px-4 py-8">
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex items-center gap-2 text-sm text-gray-500">
            <li>
              <Link href="/help" className="hover:text-gray-700">
                Help Center
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-gray-900 font-medium">
              Search
            </li>
          </ol>
        </nav>

        {query ? (
          <>
            <h1 className="text-xl font-semibold text-gray-900 mb-6">
              {results.length > 0
                ? `${results.length} result${results.length !== 1 ? 's' : ''} for "${query}"`
                : `No results for "${query}"`}
            </h1>

            {results.length > 0 ? (
              <div className="space-y-3">
                {results.map((article) => (
                  <Link
                    key={article.id}
                    href={`/help/articles/${article.slug}`}
                    className="block p-4 bg-white rounded-lg border border-gray-200 hover:border-primary-300 transition-colors"
                  >
                    <h2 className="font-medium text-gray-900">{article.title}</h2>
                    <p className="text-sm text-gray-500 mt-1">
                      in {article.category.title}
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-gray-600 mb-4">
                  Try searching for different keywords or browse our categories.
                </p>
                <Link href="/help" className="text-primary-600 hover:text-primary-800">
                  Browse Help Center
                </Link>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-600 mb-4">
              Enter a search term to find help articles.
            </p>
            <Link href="/help" className="text-primary-600 hover:text-primary-800">
              Browse Help Center
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
