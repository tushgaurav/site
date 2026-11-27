'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { CollapsibleBody } from './collapsible-body'

export type TilEntry = {
  id: number
  slug: string
  title: string
  isoDate: string
  /** e.g. "Nov 27", already formatted in the site's time zone. */
  dateLabel: string
  year: string
  tags: string[]
  source: { url: string; host: string; label: string } | null
  /** Lowercased title + body + tags. */
  searchText: string
  body: ReactNode
}

const VISIBLE_TAGS = 14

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
  const inputRef = useRef<HTMLInputElement>(null)

  // Filters are read from the URL after mount rather than with useSearchParams,
  // so the full list stays in the statically rendered HTML.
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
    syncUrl(value, activeTag)
  }

  const toggleTag = (tag: string) => {
    const next = activeTag === tag ? null : tag
    setActiveTag(next)
    syncUrl(query, next)
  }

  const clearAll = () => {
    setQuery('')
    setActiveTag(null)
    syncUrl('', null)
  }

  const tags = useMemo(() => {
    const counts = new Map<string, number>()
    for (const entry of entries) {
      for (const tag of entry.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  }, [entries])

  const filtered = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    return entries.filter((entry) => {
      if (activeTag && !entry.tags.includes(activeTag)) return false
      return terms.every((term) => entry.searchText.includes(term))
    })
  }, [entries, query, activeTag])

  const years = useMemo(() => {
    const groups = new Map<string, TilEntry[]>()
    for (const entry of filtered) {
      const group = groups.get(entry.year)
      if (group) group.push(entry)
      else groups.set(entry.year, [entry])
    }
    return Array.from(groups.entries())
  }, [filtered])

  const isFiltering = Boolean(query.trim() || activeTag)

  // Keep the active tag visible even when it falls outside the collapsed set.
  const visibleTags = showAllTags
    ? tags
    : tags.filter(([tag], index) => index < VISIBLE_TAGS || tag === activeTag)
  const hiddenTagCount = tags.length - visibleTags.length

  return (
    // 5.5rem date gutter + 2.5rem gap + 48rem note column: the year rules end where the notes do.
    <div className="mt-10 max-w-[56rem]">
      <div className="flex flex-col gap-5">
        <div className="relative w-full max-w-md">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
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
            placeholder="Search notes, commands, tags…"
            aria-label="Search TILs"
            className="peer pl-9 pr-10 [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                updateQuery('')
                inputRef.current?.focus()
              }}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-muted-foreground transition-[color,transform] duration-150 ease-out hover:text-foreground active:scale-[0.9]"
            >
              <X aria-hidden className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd
              aria-hidden
              className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border px-1.5 py-px font-mono text-[10px] leading-4 text-muted-foreground transition-opacity duration-150 peer-focus:opacity-0 sm:block"
            >
              /
            </kbd>
          )}
        </div>

        {tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by tag">
            {visibleTags.map(([tag, count]) => {
              const active = activeTag === tag
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  aria-pressed={active}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs',
                    'transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.97]',
                    active
                      ? 'border-transparent bg-primary text-primary-foreground'
                      : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground',
                  )}
                >
                  <span>
                    <span className={cn(!active && 'text-muted-foreground/60')}>#</span>
                    {tag}
                  </span>
                  <span
                    className={cn(
                      'tabular-nums',
                      active ? 'text-primary-foreground/60' : 'text-muted-foreground/60',
                    )}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
            {(hiddenTagCount > 0 || showAllTags) && tags.length > VISIBLE_TAGS && (
              <button
                type="button"
                onClick={() => setShowAllTags((value) => !value)}
                className="cursor-pointer px-2 py-1 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                {showAllTags ? 'Fewer' : `+${hiddenTagCount} more`}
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
              tagged <span className="text-foreground normal-case">#{activeTag}</span>
            </>
          )}
          {query.trim() && (
            <>
              {' '}
              matching <span className="text-foreground normal-case">“{query.trim()}”</span>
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
        <div className="py-24 text-center">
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
        <div>
        {years.map(([year, notes]) => (
          <section
            key={year}
            aria-labelledby={`til-year-${year}`}
            className="mt-16 first:mt-8"
          >
            <div className="flex items-end justify-between gap-4 border-b border-border pb-3">
              <h2
                id={`til-year-${year}`}
                className="text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl"
              >
                {year}
              </h2>
              <span className="pb-1 font-mono text-xs uppercase tracking-wider text-muted-foreground">
                {notes.length} {notes.length === 1 ? 'note' : 'notes'}
              </span>
            </div>

            <div className="divide-y divide-border/70">
              {notes.map((entry) => (
                <TilRow
                  key={entry.slug}
                  entry={entry}
                  activeTag={activeTag}
                  onTagClick={toggleTag}
                />
              ))}
            </div>
          </section>
        ))}
        </div>
      )}
    </div>
  )
}

function TilRow({
  entry,
  activeTag,
  onTagClick,
}: {
  entry: TilEntry
  activeTag: string | null
  onTagClick: (tag: string) => void
}) {
  const href = `/til/${entry.slug}`

  return (
    <article
      id={entry.slug}
      className="grid scroll-mt-24 gap-x-10 gap-y-2 py-10 sm:grid-cols-[5.5rem_minmax(0,1fr)]"
    >
      <div className="sm:pt-[0.4rem]">
        <time
          dateTime={entry.isoDate}
          className="font-mono text-xs uppercase tracking-wider text-muted-foreground tabular-nums"
        >
          {entry.dateLabel}
        </time>
      </div>

      <div className="min-w-0 max-w-3xl">
        <h3 className="text-xl font-semibold leading-snug tracking-tight sm:text-[1.375rem]">
          <Link
            href={href}
            className="decoration-foreground/25 decoration-1 underline-offset-[6px] transition-[text-decoration-color] duration-150 hover:underline hover:decoration-foreground/60"
          >
            {entry.title}
          </Link>
        </h3>

        <div className="mt-4">
          <CollapsibleBody label={entry.title}>{entry.body}</CollapsibleBody>
        </div>

        {(entry.tags.length > 0 || entry.source) && (
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-xs text-muted-foreground">
            {entry.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onTagClick(tag)}
                aria-pressed={activeTag === tag}
                aria-label={`${activeTag === tag ? 'Stop filtering by' : 'Filter by'} tag ${tag}`}
                className={cn(
                  'cursor-pointer transition-colors hover:text-foreground',
                  activeTag === tag && 'text-foreground',
                )}
              >
                <span className="text-muted-foreground/50">#</span>
                {tag}
              </button>
            ))}

            {entry.source && (
              <a
                href={entry.source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group/source inline-flex min-w-0 items-center gap-1 transition-colors hover:text-foreground"
              >
                <span className="text-muted-foreground/50">via</span>
                <span className="truncate">{entry.source.label}</span>
                <ArrowUpRight
                  aria-hidden
                  className="h-3 w-3 shrink-0 transition-transform duration-150 ease-out group-hover/source:-translate-y-px group-hover/source:translate-x-px"
                />
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
