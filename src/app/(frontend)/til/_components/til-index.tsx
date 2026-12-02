'use client'

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Rss } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  IconLink,
  ListingEmpty,
  ListingStatus,
  ListingToolbar,
  MetaDot,
  type ListingSort,
} from '@/components/listing'

export type TilEntry = {
  id: number
  slug: string
  title: string
  isoDate: string
  /** e.g. "27 November 2026", already formatted in the site's time zone. */
  dateLabel: string
  tags: string[]
  excerpt: string
  coverUrl: string | null
  /** Lowercased title + body + tags. */
  searchText: string
}

/** Rows shown before "Show more". */
const PAGE_SIZE = 20
const TAGS_PER_ROW = 3

/** Tags keep their admin capitalization, so compare them case-insensitively. */
function sameTag(a: string | null, b: string) {
  return a !== null && a.toLowerCase() === b.toLowerCase()
}

function syncUrl(query: string, tag: string | null, sort: ListingSort) {
  const params = new URLSearchParams()
  if (query.trim()) params.set('q', query.trim())
  if (tag) params.set('tag', tag)
  if (sort === 'oldest') params.set('sort', 'oldest')
  const qs = params.toString()
  window.history.replaceState(null, '', qs ? `/til?${qs}` : '/til')
}

export default function TilIndex({ entries }: { entries: TilEntry[] }) {
  const [query, setQuery] = useState('')
  const [activeTag, setActiveTag] = useState<string | null>(null)
  const [sort, setSort] = useState<ListingSort>('newest')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  // Filters are read from the URL after mount rather than with useSearchParams,
  // so every row stays in the statically rendered HTML.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const q = params.get('q')
    const tag = params.get('tag')
    if (q) setQuery(q)
    if (tag) setActiveTag(tag)
    if (params.get('sort') === 'oldest') setSort('oldest')
  }, [])

  const updateQuery = (value: string) => {
    setQuery(value)
    setVisibleCount(PAGE_SIZE)
    syncUrl(value, activeTag, sort)
  }

  const toggleTag = (tag: string) => {
    const next = sameTag(activeTag, tag) ? null : tag
    setActiveTag(next)
    setVisibleCount(PAGE_SIZE)
    syncUrl(query, next, sort)
  }

  const updateSort = (next: ListingSort) => {
    setSort(next)
    syncUrl(query, activeTag, next)
  }

  const clearAll = () => {
    setQuery('')
    setActiveTag(null)
    setVisibleCount(PAGE_SIZE)
    syncUrl('', null, sort)
  }

  const filtered = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const matches = entries.filter((entry) => {
      if (activeTag && !entry.tags.some((tag) => sameTag(activeTag, tag))) return false
      return terms.every((term) => entry.searchText.includes(term))
    })
    // The server hands them over newest first.
    return sort === 'oldest' ? matches.reverse() : matches
  }, [entries, query, activeTag, sort])

  const remaining = filtered.length - visibleCount

  return (
    <div className="mt-6 max-w-4xl">
      <ListingToolbar
        query={query}
        onQueryChange={updateQuery}
        searchPlaceholder="Search notes"
        sort={sort}
        onSortChange={updateSort}
        actions={
          <IconLink label="RSS feed" href="/til/feed.xml">
            <Rss aria-hidden />
          </IconLink>
        }
      />

      <ListingStatus
        count={filtered.length}
        noun={['note', 'notes']}
        tag={activeTag}
        query={query}
        onClear={clearAll}
      />

      {filtered.length === 0 ? (
        <ListingEmpty title="Haven't learned that one yet." onClear={clearAll} />
      ) : (
        <>
          <ul>
            {filtered.map((entry, index) => (
              // Rows past the fold are hidden, not unrendered, so crawlers still see them.
              <li
                key={entry.slug}
                className={cn(
                  'border-b border-border last:border-b-0',
                  index >= visibleCount && 'hidden',
                )}
              >
                <TilRow
                  entry={entry}
                  activeTag={activeTag}
                  onTagClick={toggleTag}
                  eager={index < 4}
                />
              </li>
            ))}
          </ul>

          {remaining > 0 && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                className="cursor-pointer rounded-full border border-border px-5 py-2 text-sm text-muted-foreground transition-[color,border-color,transform] duration-150 ease-out hover:border-foreground/40 hover:text-foreground active:scale-[0.97]"
              >
                Show more <span className="text-muted-foreground/60">· {remaining} left</span>
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function TilRow({
  entry,
  activeTag,
  onTagClick,
  eager,
}: {
  entry: TilEntry
  activeTag: string | null
  onTagClick: (tag: string) => void
  eager: boolean
}) {
  const shownTags = entry.tags.slice(0, TAGS_PER_ROW)
  const extraTags = entry.tags.length - shownTags.length

  return (
    <article
      id={entry.slug}
      className="group relative flex scroll-mt-24 items-start gap-5 py-6 sm:gap-8"
    >
      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-medium leading-snug tracking-tight text-balance transition-colors duration-150 group-hover:text-foreground/70 sm:text-xl">
          {/* Stretched over the whole row; the tag buttons sit above it. */}
          <Link
            href={`/til/${entry.slug}`}
            className="outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring/60"
          >
            {entry.title}
          </Link>
        </h2>

        {entry.excerpt && (
          <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-muted-foreground">
            {entry.excerpt}
          </p>
        )}

        <div className="mt-3 flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
          <time dateTime={entry.isoDate} className="shrink-0">
            {entry.dateLabel}
          </time>
          {shownTags.length > 0 && (
            <>
              <MetaDot />
              <span className="relative z-10 flex min-w-0 items-center gap-2.5">
                {shownTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onTagClick(tag)}
                    aria-pressed={sameTag(activeTag, tag)}
                    aria-label={`${sameTag(activeTag, tag) ? 'Stop filtering by' : 'Filter by'} tag ${tag}`}
                    className={cn(
                      'cursor-pointer truncate transition-colors duration-150 hover:text-foreground',
                      sameTag(activeTag, tag) && 'text-foreground',
                    )}
                  >
                    {tag}
                  </button>
                ))}
                {extraTags > 0 && <span className="text-muted-foreground/60">+{extraTags}</span>}
              </span>
            </>
          )}
        </div>
      </div>

      {entry.coverUrl && (
        <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-md border border-border/60 bg-muted/40 sm:w-44">
          {/* Decorative: the title beside it already names the note. */}
          <Image
            src={entry.coverUrl}
            alt=""
            fill
            loading={eager ? 'eager' : 'lazy'}
            sizes="(min-width: 640px) 176px, 112px"
            className="object-cover transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:group-hover:scale-[1.03]"
          />
        </div>
      )}
    </article>
  )
}
