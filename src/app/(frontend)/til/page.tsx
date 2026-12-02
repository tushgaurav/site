import type { Metadata } from 'next'
import Link from 'next/link'
import { Rss } from 'lucide-react'
import { Page, PageTitle } from '@/components/page'
import TilIndex, { type TilEntry } from './_components/til-index'
import {
  coverOf,
  firstCodeSnippet,
  formatTilDate,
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
      dateLabel: formatTilDate(publishedAt),
      tags,
      excerpt: summarize(til.content, 240),
      snippet: firstCodeSnippet(til.content),
      coverUrl: coverOf(til)?.url ?? null,
      searchText: [til.title, lexicalToPlainText(til.content), ...tags].join(' ').toLowerCase(),
    }
  })

  const latest = tils[0]?.publishedAt

  return (
    <Page>
      <header className="mt-10 max-w-3xl">
        <PageTitle className="mb-3">TIL</PageTitle>
        <p className="leading-relaxed text-muted-foreground">
          Short notes on things I figured out and want to remember: fixes, commands, small
          discoveries. They&apos;re rough on purpose. The longer, edited pieces live in{' '}
          <Link href="/articles" className="underline underline-offset-4 hover:text-foreground">
            Articles
          </Link>
          .
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-xs uppercase tracking-wider text-muted-foreground">
          {latest && (
            <>
              <span>
                Latest <time dateTime={latest}>{formatTilDate(latest)}</time>
              </span>
              <span aria-hidden className="text-muted-foreground/40">
                /
              </span>
            </>
          )}
          <a
            href="/til/feed.xml"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
          >
            <Rss aria-hidden className="h-3.5 w-3.5" />
            RSS
          </a>
        </div>
      </header>

      {entries.length === 0 ? (
        <div className="mt-12 max-w-3xl rounded-xl border border-dashed border-border px-6 py-20 text-center">
          <p className="text-lg font-medium">Nothing here yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            The first note is on its way. Subscribe to the RSS feed to catch it.
          </p>
        </div>
      ) : (
        <TilIndex entries={entries} />
      )}
    </Page>
  )
}
