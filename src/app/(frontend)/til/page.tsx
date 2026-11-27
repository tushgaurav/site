import type { Metadata } from 'next'
import Link from 'next/link'
import { Rss } from 'lucide-react'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { Page, PageTitle } from '@/components/page'
import TilIndex, { type TilEntry } from './_components/til-index'
import { TilBody } from './_components/til-body'
import {
  formatTilDate,
  getPublishedTils,
  lexicalToPlainText,
  sourceOf,
  tilYear,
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
      dateLabel: formatTilDate(publishedAt, 'short'),
      year: tilYear(publishedAt),
      tags,
      source: sourceOf(til),
      searchText: [til.title, lexicalToPlainText(til.content), ...tags].join(' ').toLowerCase(),
      body: <TilBody data={til.content as unknown as SerializedEditorState} />,
    }
  })

  const latest = tils[0]?.publishedAt

  return (
    <Page>
      <header className="mt-10 max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Today I Learned
        </p>
        <PageTitle className="mt-2 mb-3">TIL</PageTitle>
        <p className="leading-relaxed text-muted-foreground">
          Short notes on things I figured out and want to remember: fixes, commands, small
          discoveries. They&apos;re rough on purpose. The longer, edited pieces live in{' '}
          <Link href="/writing" className="underline underline-offset-4 hover:text-foreground">
            Writing
          </Link>
          .
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-xs uppercase tracking-wider text-muted-foreground">
          <span className="tabular-nums">
            {entries.length} {entries.length === 1 ? 'note' : 'notes'}
          </span>
          {latest && (
            <>
              <span aria-hidden className="text-muted-foreground/40">
                /
              </span>
              <span>
                Latest <time dateTime={latest}>{formatTilDate(latest)}</time>
              </span>
            </>
          )}
          <span aria-hidden className="text-muted-foreground/40">
            /
          </span>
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
        <div className="mt-16 max-w-3xl border-t border-border py-20">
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
