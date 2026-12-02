'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpDown, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { categoryLabel } from '@/lib/taxonomy'

export type IndexedArticle = {
  slug: string
  title: string
  excerpt: string | null
  publishedAt: string | null
  /** e.g. "5 July 2026", formatted on the server so it can't shift with the reader's time zone. */
  dateLabel: string | null
  readingTime: number | null
  categories: string[]
  tags: string[]
  image: { url: string; alt: string } | null
}

type Sort = 'newest' | 'oldest'

type Filters = {
  query: string
  category: string | null
  tag: string | null
  sort: Sort
}

const DEFAULT_FILTERS: Filters = { query: '', category: null, tag: null, sort: 'newest' }

/** Tags keep their admin capitalization, so compare them case-insensitively. */
function sameTag(a: string | null, b: string) {
  return a !== null && a.toLowerCase() === b.toLowerCase()
}

function syncUrl({ query, category, tag, sort }: Filters) {
  const params = new URLSearchParams()
  if (query.trim()) params.set('q', query.trim())
  if (category) params.set('category', category)
  if (tag) params.set('tag', tag)
  if (sort === 'oldest') params.set('sort', 'oldest')
  const qs = params.toString()
  window.history.replaceState(null, '', qs ? `/articles?${qs}` : '/articles')
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

export default function ArticlesIndex({ articles }: { articles: IndexedArticle[] }) {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)
  const [searchOpen, setSearchOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Filters are read from the URL after mount rather than with useSearchParams,
  // so every card stays in the statically rendered HTML.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const query = params.get('q') ?? ''
    setFilters({
      query,
      category: params.get('category'),
      tag: params.get('tag'),
      sort: params.get('sort') === 'oldest' ? 'oldest' : 'newest',
    })
    if (query) setSearchOpen(true)
  }, [])

  // "/" opens search from anywhere on the page.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
      if (isTypingTarget(event.target)) return
      event.preventDefault()
      setSearchOpen(true)
      inputRef.current?.focus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const update = (patch: Partial<Filters>) => {
    const next = { ...filters, ...patch }
    setFilters(next)
    syncUrl(next)
  }

  const closeSearch = () => {
    setSearchOpen(false)
    if (filters.query) update({ query: '' })
  }

  const clearAll = () => {
    setSearchOpen(false)
    update({ query: '', category: null, tag: null })
  }

  const categories = useMemo(
    () => Array.from(new Set(articles.flatMap((article) => article.categories))).sort(),
    [articles],
  )

  const visible = useMemo(() => {
    const terms = filters.query.trim().toLowerCase().split(/\s+/).filter(Boolean)

    const matches = articles.filter((article) => {
      if (filters.category && !article.categories.includes(filters.category)) return false
      if (filters.tag && !article.tags.some((tag) => sameTag(filters.tag, tag))) return false
      if (terms.length === 0) return true

      const haystack = [article.title, article.excerpt ?? '', ...article.tags]
        .join(' ')
        .toLowerCase()
      return terms.every((term) => haystack.includes(term))
    })

    // The server hands them over newest first.
    return filters.sort === 'oldest' ? matches.reverse() : matches
  }, [articles, filters])

  const query = filters.query.trim()
  const isNarrowed = Boolean(query || filters.tag)

  return (
    <div className="mt-6">
      <div className="flex items-center gap-4 border-b border-border">
        <div className="min-w-0 flex-1">
          {searchOpen ? (
            <label className="flex items-center gap-2.5 py-3">
              <span className="sr-only">Search articles</span>
              <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              <input
                ref={inputRef}
                autoFocus
                type="search"
                value={filters.query}
                onChange={(event) => update({ query: event.target.value })}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') closeSearch()
                }}
                placeholder={
                  filters.category
                    ? `Search ${categoryLabel(filters.category)}`
                    : 'Search articles'
                }
                autoComplete="off"
                spellCheck={false}
                className="h-6 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground/60 [&::-webkit-search-cancel-button]:appearance-none"
              />
            </label>
          ) : (
            <div
              role="group"
              aria-label="Filter by topic"
              className="flex gap-6 overflow-x-auto py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <Tab active={filters.category === null} onClick={() => update({ category: null })}>
                All
              </Tab>
              {categories.map((category) => (
                <Tab
                  key={category}
                  active={filters.category === category}
                  onClick={() => update({ category })}
                >
                  {categoryLabel(category)}
                </Tab>
              ))}
            </div>
          )}
        </div>

        <div className="-mr-2 flex shrink-0 items-center gap-1">
          <IconButton
            label={searchOpen ? 'Close search' : 'Search articles'}
            onClick={searchOpen ? closeSearch : () => setSearchOpen(true)}
          >
            {searchOpen ? <X aria-hidden /> : <Search aria-hidden />}
          </IconButton>
          <IconButton
            label={filters.sort === 'newest' ? 'Sorted newest first' : 'Sorted oldest first'}
            active={filters.sort === 'oldest'}
            onClick={() => update({ sort: filters.sort === 'newest' ? 'oldest' : 'newest' })}
          >
            <ArrowUpDown aria-hidden />
          </IconButton>
        </div>
      </div>

      <div
        aria-live="polite"
        className={cn(
          'mt-4 flex items-baseline justify-between gap-4 text-sm text-muted-foreground',
          !isNarrowed && 'sr-only',
        )}
      >
        <p>
          {visible.length} {visible.length === 1 ? 'article' : 'articles'}
          {filters.tag && (
            <>
              {' '}
              tagged <span className="text-foreground">{filters.tag}</span>
            </>
          )}
          {query && (
            <>
              {' '}
              matching <span className="text-foreground">“{query}”</span>
            </>
          )}
        </p>
        {isNarrowed && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 transition-colors duration-150 hover:text-foreground"
          >
            <X aria-hidden className="size-3.5" />
            Clear
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="py-24 text-center">
          <p className="text-lg font-medium">Nothing matches that.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try another search, or{' '}
            <button
              type="button"
              onClick={clearAll}
              className="cursor-pointer underline underline-offset-4 transition-colors duration-150 hover:text-foreground"
            >
              see everything
            </button>
            .
          </p>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((article, index) => (
            <li key={article.slug} className="min-w-0">
              <ArticleCard article={article} eager={index < 3} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Tab({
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
        'shrink-0 cursor-pointer whitespace-nowrap text-base leading-6 transition-colors duration-150',
        active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
    </button>
  )
}

function IconButton({
  label,
  active = false,
  onClick,
  children,
}: {
  label: string
  active?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        'grid size-8 cursor-pointer place-items-center rounded-md [&_svg]:size-4',
        'transition-[color,background-color,transform] duration-150 ease-out',
        'hover:bg-muted/60 hover:text-foreground active:scale-[0.97]',
        active ? 'text-foreground' : 'text-muted-foreground',
      )}
    >
      {children}
    </button>
  )
}

function ArticleCard({ article, eager }: { article: IndexedArticle; eager: boolean }) {
  const primaryCategory = article.categories[0]

  return (
    <Link
      href={`/article/${article.slug}`}
      className="group flex h-full flex-col rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      <div className="relative aspect-[16/9] overflow-hidden rounded-lg border border-border/60 bg-muted/40">
        {article.image ? (
          // Decorative here: the title right below already names the article.
          <Image
            src={article.image.url}
            alt=""
            fill
            loading={eager ? 'eager' : 'lazy'}
            sizes="(min-width: 1280px) 400px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:group-hover:scale-[1.02]"
          />
        ) : (
          <div
            aria-hidden
            className="absolute inset-0 grid place-items-center bg-[radial-gradient(var(--color-border)_1px,transparent_1px)] bg-center [background-size:14px_14px]"
          >
            <span className="rounded-full border border-border bg-background px-3 py-1 text-xs text-muted-foreground">
              {primaryCategory ? categoryLabel(primaryCategory) : 'Article'}
            </span>
          </div>
        )}
      </div>

      <h2 className="mt-5 text-xl font-medium leading-snug tracking-tight text-balance transition-colors duration-150 group-hover:text-foreground/70">
        {article.title}
      </h2>

      {article.excerpt && (
        <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-muted-foreground">
          {article.excerpt}
        </p>
      )}

      {(article.dateLabel || article.readingTime) && (
        <p className="mt-auto flex items-center gap-2 pt-6 text-sm text-muted-foreground">
          {article.dateLabel && (
            <time dateTime={article.publishedAt ?? undefined}>{article.dateLabel}</time>
          )}
          {article.dateLabel && article.readingTime ? (
            <span aria-hidden className="text-muted-foreground/50">
              ·
            </span>
          ) : null}
          {article.readingTime ? <span>{article.readingTime} min read</span> : null}
        </p>
      )}
    </Link>
  )
}
