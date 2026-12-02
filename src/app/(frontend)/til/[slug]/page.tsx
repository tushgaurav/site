import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { Page } from '@/components/page'
import { absoluteUrl } from '@/lib/utils'
import { TilArticle } from '../_components/til-article'
import {
  coverOf,
  formatTilDate,
  getAdjacentTils,
  getTilBySlug,
  sourceOf,
  summarize,
  wasMeaningfullyUpdated,
} from '../_lib/til'

type Params = { params: Promise<{ slug: string }> }

const toAbsolute = (url: string) => (/^https?:\/\//.test(url) ? url : absoluteUrl(url))

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const til = await getTilBySlug(slug)

  if (!til) return { title: 'TIL not found' }

  const description = summarize(til.content)
  const cover = coverOf(til)
  const ogImage = cover
    ? {
        url: toAbsolute(cover.url),
        alt: cover.alt,
        ...(cover.width && cover.height ? { width: cover.width, height: cover.height } : {}),
      }
    : {
        url: `/og?title=${encodeURIComponent(`TIL: ${til.title}`)}&description=${encodeURIComponent(description)}`,
      }

  return {
    title: `TIL: ${til.title}`,
    description,
    alternates: {
      canonical: absoluteUrl(`/til/${slug}`),
      types: {
        'application/rss+xml': [{ url: '/til/feed.xml', title: 'TIL · Tushar Gaurav' }],
      },
    },
    openGraph: {
      title: til.title,
      description,
      type: 'article',
      url: absoluteUrl(`/til/${slug}`),
      publishedTime: til.publishedAt ?? undefined,
      modifiedTime: til.updatedAt,
      tags: til.tags ?? undefined,
      images: [ogImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: til.title,
      description,
      images: [ogImage],
      creator: '@tushgaurav',
    },
  }
}

export default async function TilPage({ params }: Params) {
  const { slug } = await params
  const til = await getTilBySlug(slug)

  if (!til || !til.publishedAt) notFound()

  const { older, newer } = await getAdjacentTils(til)
  const source = sourceOf(til)
  const cover = coverOf(til)
  const tags = til.tags ?? []
  const updated = wasMeaningfullyUpdated(til)
  const url = absoluteUrl(`/til/${slug}`)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: til.title,
    description: summarize(til.content),
    datePublished: til.publishedAt,
    dateModified: til.updatedAt,
    author: { '@type': 'Person', name: 'Tushar Gaurav', url: absoluteUrl('/about') },
    url,
    ...(cover ? { image: toAbsolute(cover.url) } : {}),
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    isPartOf: { '@type': 'CollectionPage', name: 'TIL', url: absoluteUrl('/til') },
    ...(tags.length > 0 ? { keywords: tags.join(', ') } : {}),
    ...(source ? { citation: source.url } : {}),
  }

  return (
    <Page>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <TilArticle
        slug={slug}
        title={til.title}
        cover={cover}
        content={til.content as unknown as SerializedEditorState}
        publishedAt={til.publishedAt}
        publishedLabel={formatTilDate(til.publishedAt)}
        updatedAt={updated ? til.updatedAt : null}
        updatedLabel={updated ? formatTilDate(til.updatedAt) : null}
        tags={tags}
        source={source}
        older={older}
        newer={newer}
      />
    </Page>
  )
}

