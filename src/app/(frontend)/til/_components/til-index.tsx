'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { CodeSnippet } from '../_lib/til'
import { CodeTeaser } from './code-teaser'

export type TilEntry = {
  id: number
  slug: string
  title: string
  isoDate: string
  /** e.g. "Nov 27, 2026", already formatted in the site's time zone. */
  dateLabel: string
  tags: string[]
  excerpt: string
  snippet: CodeSnippet | null
  /** Shown in place of the code teaser when set. */
  coverUrl: string | null
  /** Lowercased title + body + tags. */
  searchText: string
}

/** Cards shown before "Show more". Divisible by 2 and 3 so the last row is always full. */
const PAGE_SIZE = 12
const VISIBLE_TAGS = 10
const TAGS_PER_CARD = 2

/** Tags keep their admin capitalization, so compare them case-insensitively. */
function sameTag(a: string | null, b: string) {
  return a !== null && a.toLowerCase() === b.toLowerCase()
}

function syncUrl(query: string, tag: string | null) {
  const params = new URLSearchParams()
  if (query.trim()) params.set('q', query.trim())
  if (tag) params.set('tag', tag)
  const qs = params.toString()
  window.history.replaceState(null, '', qs ? `/til?${qs}` : '/til')
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

export default function TilIndex({ entries }: { entries: TilEntry[] }) {
  const [query, setQuery] = useState('')
  const [activeTag, setActiveTag] = useState<string | null>(null)
  const [showAllTags, setShowAllTags] = useState(false)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const inputRef = useRef<HTMLInputElement>(null)

  // Filters are read from the URL after mount rather than with useSearchParams,
  // so every card stays in the statically rendered HTML.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const q = params.get('q')
    const tag = params.get('tag')
    if (q) setQuery(q)
    if (tag) setActiveTag(tag)
  }, [])

  // "/" jumps to search from anywhere on the page.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
      if (isTypingTarget(event.target)) return
      event.preventDefault()
      inputRef.current?.focus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const updateQuery = (value: string) => {
    setQuery(value)
    setVisibleCount(PAGE_SIZE)
    syncUrl(value, activeTag)
  }

  const toggleTag = (tag: string) => {
    const next = sameTag(activeTag, tag) ? null : tag
    setActiveTag(next)
    setVisibleCount(PAGE_SIZE)
    syncUrl(query, next)
  }

  const clearAll = () => {
    setQuery('')
    setActiveTag(null)
    setVisibleCount(PAGE_SIZE)
    syncUrl('', null)
  }

  const tags = useMemo(() => {
    // Keyed by lowercase so "Linux" on one note and "linux" on another are a single filter.
    const counts = new Map<string, [label: string, count: number]>()
    for (const entry of entries) {
      for (const tag of entry.tags) {
        const key = tag.toLowerCase()
        const existing = counts.get(key)
        counts.set(key, [existing?.[0] ?? tag, (existing?.[1] ?? 0) + 1])
      }
    }
    return Array.from(counts.values()).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], undefined, { sensitivity: 'base' }),
    )
  }, [entries])

  const filtered = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    return entries.filter((entry) => {
      if (activeTag && !entry.tags.some((tag) => sameTag(activeTag, tag))) return false
      return terms.every((term) => entry.searchText.includes(term))
    })
  }, [entries, query, activeTag])

  const isFiltering = Boolean(query.trim() || activeTag)
  const remaining = filtered.length - visibleCount

  // Keep the active tag visible even when it falls outside the collapsed set.
  const visibleTags = showAllTags
    ? tags
    : tags.filter(([tag], index) => index < VISIBLE_TAGS || sameTag(activeTag, tag))
  const hiddenTagCount = tags.length - visibleTags.length

  return (
    <div className="mt-10">
      <div className="flex flex-col gap-x-12 gap-y-5 lg:flex-row lg:items-baseline">
        <label className="flex w-full items-baseline border-b border-border transition-colors duration-150 focus-within:border-foreground/60 sm:max-w-xs lg:shrink-0">
          <span className="sr-only">Search TILs</span>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => updateQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                if (query) updateQuery('')
                else event.currentTarget.blur()
              }
            }}
            placeholder="Search notes"
            autoComplete="off"
            spellCheck={false}
            className="w-full min-w-0 bg-transparent py-2 text-base outline-none placeholder:text-muted-foreground/60 [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                updateQuery('')
                inputRef.current?.focus()
              }}
              aria-label="Clear search"
              className="-mr-1 shrink-0 cursor-pointer self-center p-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <X aria-hidden className="h-3.5 w-3.5" />
            </button>
          )}
        </label>

        {tags.length > 0 && (
          <div
            role="group"
            aria-label="Filter by tag"
            className="flex flex-wrap items-baseline gap-x-5 gap-y-2 text-sm"
          >
            <TagFilter active={activeTag === null} onClick={() => activeTag && toggleTag(activeTag)}>
              All
            </TagFilter>
            {visibleTags.map(([tag]) => (
              <TagFilter
                key={tag}
                active={sameTag(activeTag, tag)}
                onClick={() => toggleTag(tag)}
              >
                {tag}
              </TagFilter>
            ))}
            {tags.length > VISIBLE_TAGS && (hiddenTagCount > 0 || showAllTags) && (
              <button
                type="button"
                onClick={() => setShowAllTags((value) => !value)}
                className="cursor-pointer text-muted-foreground/60 transition-colors hover:text-foreground"
              >
                {showAllTags ? 'fewer' : `${hiddenTagCount} more`}
              </button>
            )}
          </div>
        )}
      </div>

      <div
        aria-live="polite"
        className={cn(
          'mt-8 flex items-baseline justify-between gap-4 font-mono text-xs uppercase tracking-wider text-muted-foreground',
          !isFiltering && 'sr-only',
        )}
      >
        <p>
          {filtered.length} of {entries.length} {entries.length === 1 ? 'note' : 'notes'}
          {activeTag && (
            <>
              {' '}
              tagged <span className="normal-case text-foreground">{activeTag}</span>
            </>
          )}
          {query.trim() && (
            <>
              {' '}
              matching <span className="normal-case text-foreground">“{query.trim()}”</span>
            </>
          )}
        </p>
        {isFiltering && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 uppercase transition-colors hover:text-foreground"
          >
            <X aria-hidden className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-border py-24 text-center">
          <p className="text-lg font-medium">Haven&apos;t learned that one yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try another search, or{' '}
            <button
              type="button"
              onClick={clearAll}
              className="cursor-pointer underline underline-offset-4 transition-colors hover:text-foreground"
            >
              clear the filters
            </button>
            .
          </p>
        </div>
      ) : (
        <>
          {/* Each card spans four rows (meta, title, excerpt, visual) and subgrids them, so
              titles, excerpts and cover/code previews line up across every card in a row. */}
          <ul className="mt-6 grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((entry, index) => (
              // Cards past the fold are hidden, not unrendered, so crawlers still see them.
              <li
                key={entry.slug}
                className={cn(
                  'row-span-4 grid min-w-0 grid-rows-subgrid gap-y-0',
                  index >= visibleCount && 'hidden',
                )}
              >
                <TilCard entry={entry} activeTag={activeTag} onTagClick={toggleTag} />
              </li>
            ))}
          </ul>

          {remaining > 0 && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                className="cursor-pointer rounded-full border border-border px-5 py-2 font-mono text-xs uppercase tracking-wider text-muted-foreground transition-[color,border-color,transform] duration-150 ease-out hover:border-foreground/40 hover:text-foreground active:scale-[0.97]"
              >
                Show more · {remaining} left
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function TagFilter({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'cursor-pointer underline-offset-[6px] transition-colors duration-150',
        active
          ? 'text-foreground underline decoration-foreground/40'
          : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
    </button>
  )
}

function TilCard({
  entry,
  activeTag,
  onTagClick,
}: {
  entry: TilEntry
  activeTag: string | null
  onTagClick: (tag: string) => void
}) {
  const shownTags = entry.tags.slice(0, TAGS_PER_CARD)
  const extraTags = entry.tags.length - shownTags.length
  // A cover wins over the code teaser: it's the picture the note was given on purpose.
  const hasVisual = Boolean(entry.coverUrl || entry.snippet)

  return (
    <article
      id={entry.slug}
      className={cn(
        'group relative row-span-4 grid min-w-0 scroll-mt-24 grid-rows-subgrid gap-y-0 rounded-xl border border-border bg-card/50 p-5',
        'transition-[border-color,background-color,transform] duration-200 ease-out',
        'hover:border-foreground/25 hover:bg-card has-[a:active]:scale-[0.99]',
      )}
    >
      <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
        <time dateTime={entry.isoDate} className="shrink-0 tabular-nums">
          {entry.dateLabel}
        </time>
        {shownTags.length > 0 && (
          <>
            <span aria-hidden className="text-muted-foreground/40">
              ·
            </span>
            {/* Above the stretched link so tags stay clickable as filters. */}
            <span className="relative z-10 flex min-w-0 items-center gap-2 normal-case">
              {shownTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onTagClick(tag)}
                  aria-pressed={sameTag(activeTag, tag)}
                  aria-label={`${sameTag(activeTag, tag) ? 'Stop filtering by' : 'Filter by'} tag ${tag}`}
                  className={cn(
                    'cursor-pointer truncate transition-colors hover:text-foreground',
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

      <h3 className="pt-3 text-lg font-semibold leading-snug tracking-tight text-balance">
        <Link
          href={`/til/${entry.slug}`}
          className="outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring/60"
        >
          {entry.title}
        </Link>
      </h3>

      {/* Without a visual, the excerpt takes that row too instead of stretching the excerpt row. */}
      <div className={cn('min-w-0 pt-2', !hasVisual && 'row-span-2')}>
        {entry.excerpt && (
          <p
            className={cn(
              'text-sm leading-relaxed text-muted-foreground',
              hasVisual ? 'line-clamp-2' : 'line-clamp-6',
            )}
          >
            {entry.excerpt}
          </p>
        )}
      </div>

      {entry.coverUrl ? (
        <div className="min-w-0 pt-4">
          <div className="relative aspect-[2/1] overflow-hidden rounded-lg border border-border/70 bg-muted/40 transition-colors duration-200 group-hover:border-border">
            {/* Decorative here: the title link right above already names the note. */}
            <Image
              src={entry.coverUrl}
              alt=""
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:group-hover:scale-[1.02]"
            />
          </div>
        </div>
      ) : (
        entry.snippet && (
          <div className="min-w-0 pt-4">
            <CodeTeaser {...entry.snippet} />
          </div>
        )
      )}
    </article>
  )
}
