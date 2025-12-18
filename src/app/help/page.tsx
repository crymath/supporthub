import Link from 'next/link';
import { prisma } from '@/lib/db';
import { Card, CardContent, CardTitle } from '@/components/ui/card';

export const metadata = {
  title: 'Help Center - SupportHub',
  description: 'Browse our knowledge base for answers to common questions',
};

// Default org for public KB - in production would be determined by domain/subdomain
const DEFAULT_ORG_SLUG = 'acme';

async function getKBData() {
  const org = await prisma.organization.findUnique({
    where: { slug: DEFAULT_ORG_SLUG },
  });

  if (!org) return { categories: [], recentArticles: [] };

  const categories = await prisma.kBCategory.findMany({
    where: { orgId: org.id },
    include: {
      _count: {
        select: {
          articles: {
            where: { published: true },
          },
        },
      },
    },
    orderBy: { sortOrder: 'asc' },
  });

  const recentArticles = await prisma.kBArticle.findMany({
    where: {
      orgId: org.id,
      published: true,
    },
    include: {
      category: true,
    },
    orderBy: { updatedAt: 'desc' },
    take: 5,
  });

  return { categories, recentArticles };
}

export default async function HelpPage() {
  const { categories, recentArticles } = await getKBData();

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
        <div className="max-w-5xl mx-auto px-4 py-12 text-center">
          <h1 className="text-3xl font-bold text-white mb-4">How can we help?</h1>
          <p className="text-primary-100 mb-6">
            Browse our knowledge base or search for specific topics
          </p>
          <form action="/help/search" method="GET" className="max-w-xl mx-auto">
            <label htmlFor="search" className="sr-only">Search help articles</label>
            <div className="relative">
              <input
                type="search"
                id="search"
                name="q"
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

      <main id="main-content" className="max-w-5xl mx-auto px-4 py-12">
        {/* Categories */}
        <section aria-labelledby="categories-heading">
          <h2 id="categories-heading" className="text-xl font-semibold text-gray-900 mb-6">
            Browse by Category
          </h2>
          {categories.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-12">
              {categories.map((category) => (
                <Link key={category.id} href={`/help/categories/${category.slug}`}>
                  <Card className="h-full hover:border-primary-300 transition-colors">
                    <CardContent className="p-5">
                      <CardTitle className="text-base">{category.title}</CardTitle>
                      <p className="text-sm text-gray-500 mt-1">
                        {category._count.articles} article{category._count.articles !== 1 ? 's' : ''}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 mb-12">No categories available yet.</p>
          )}
        </section>

        {/* Recent Articles */}
        {recentArticles.length > 0 && (
          <section aria-labelledby="recent-heading">
            <h2 id="recent-heading" className="text-xl font-semibold text-gray-900 mb-6">
              Popular Articles
            </h2>
            <div className="space-y-3">
              {recentArticles.map((article) => (
                <Link
                  key={article.id}
                  href={`/help/articles/${article.slug}`}
                  className="block p-4 bg-white rounded-lg border border-gray-200 hover:border-primary-300 transition-colors"
                >
                  <h3 className="font-medium text-gray-900">{article.title}</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    in {article.category.title}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Contact CTA */}
        <section className="mt-12 p-6 bg-gray-100 rounded-lg text-center">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">
            Can&apos;t find what you&apos;re looking for?
          </h2>
          <p className="text-gray-600 mb-4">
            Our support team is here to help.
          </p>
          <Link
            href="/portal/tickets/new"
            className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
          >
            Contact Support
          </Link>
        </section>
      </main>

      <footer className="border-t bg-white mt-12">
        <div className="max-w-5xl mx-auto px-4 py-6 text-center text-sm text-gray-500">
          <Link href="/" className="hover:text-gray-700">
            SupportHub
          </Link>
        </div>
      </footer>
    </div>
  );
}
