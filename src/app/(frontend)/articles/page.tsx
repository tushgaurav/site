import { getPayload } from 'payload'
import config from '@/payload.config'
import type { Metadata } from 'next'
import type { Media } from '@/payload-types'
import { Page, PageTitle } from '@/components/page'
import ArticlesIndex, { type IndexedArticle } from './_components/articles-index'

export const metadata: Metadata = {
  title: 'Articles',
  description:
    'Essays, tutorials, and field notes on software, Linux, and the web by Tushar Gaurav. Search the full library or browse by topic and tag.',
}

const SITE_TIME_ZONE = 'Asia/Kolkata'

function formatArticleDate(date: string) {
  return new Date(date).toLocaleDateString('en-GB', {
    timeZone: SITE_TIME_ZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export default async function ArticlesPage() {
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })

  const { docs } = await payload.find({
    collection: 'articles',
    where: {
      status: { equals: 'published' },
      unlisted: { equals: false },
    },
    sort: '-publishedAt',
    limit: 200,
    depth: 1,
  })

  const articles: IndexedArticle[] = docs.map((article) => {
    const image = article.featuredImage as Media | null

    return {
      slug: article.slug,
      title: article.title,
      excerpt: article.excerpt ?? null,
      publishedAt: article.publishedAt ?? null,
      dateLabel: article.publishedAt ? formatArticleDate(article.publishedAt) : null,
      readingTime: article.readingTime ?? null,
      categories: article.categories ?? [],
      tags: article.tags ?? [],
      image: image?.url ? { url: image.url, alt: image.alt ?? article.title } : null,
    }
  })

  return (
    <Page>
      <header className="mt-10">
        <PageTitle>Articles</PageTitle>
      </header>

      <ArticlesIndex articles={articles} />
    </Page>
  )
}
