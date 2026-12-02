import type { Metadata } from 'next'
import { Page, PageTitle } from '@/components/page'
import { formatLongDate } from '@/lib/dates'
import TilIndex, { type TilEntry } from './_components/til-index'
import {
  coverOf,
  getPublishedTils,
  lexicalToPlainText,
  summarize,
} from './_lib/til'

export const metadata: Metadata = {
  title: 'TIL',
  description:
    'Today I Learned: short notes by Tushar Gaurav on fixes, commands, and small discoveries in software, Linux, and the web.',
  alternates: {
    types: {
      'application/rss+xml': [{ url: '/til/feed.xml', title: 'TIL · Tushar Gaurav' }],
    },
  },
}

export default async function TilPage() {
  const tils = await getPublishedTils()

  const entries: TilEntry[] = tils.map((til) => {
    const publishedAt = til.publishedAt!
    const tags = til.tags ?? []

    return {
      id: til.id,
      slug: til.slug,
      title: til.title,
      isoDate: publishedAt,
      dateLabel: formatLongDate(publishedAt),
      tags,
      excerpt: summarize(til.content, 240),
      coverUrl: coverOf(til)?.url ?? null,
      searchText: [til.title, lexicalToPlainText(til.content), ...tags].join(' ').toLowerCase(),
    }
  })

  return (
    <Page>
      <header className="mt-10">
        <PageTitle>TIL</PageTitle>
      </header>

      {entries.length === 0 ? (
        <div className="mt-6 max-w-4xl border-t border-border py-24 text-center">
          <p className="text-lg font-medium">Nothing here yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            The first note is on its way. Subscribe to the{' '}
            <a href="/til/feed.xml" className="underline underline-offset-4 hover:text-foreground">
              RSS feed
            </a>{' '}
            to catch it.
          </p>
        </div>
      ) : (
        <TilIndex entries={entries} />
      )}
    </Page>
  )
}
