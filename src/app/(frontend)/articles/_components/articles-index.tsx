'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { categoryLabel } from '@/lib/taxonomy'
import {
  CardCover,
  CardCoverImage,
  CardCoverPlaceholder,
  ListingEmpty,
  ListingGrid,
  ListingStatus,
  ListingToolbar,
  MetaDot,
  cardExcerptClass,
  cardMetaClass,
  cardTitleClass,
  type ListingSort,
} from '@/components/listing'

export type IndexedArticle = {
  slug: string
  title: string
  excerpt: string | null
  publishedAt: string | null
  /** e.g. "5 July 2026", formatted on the server. */
  dateLabel: string | null
  readingTime: number | null
  categories: string[]
  tags: string[]
  image: { url: string; alt: string } | null
}

type Filters = {
  query: string
  category: string | null
  tag: string | null
  sort: ListingSort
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

export default function ArticlesIndex({ articles }: { articles: IndexedArticle[] }) {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)
  const [searchOpen, setSearchOpen] = useState(false)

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

  const update = (patch: Partial<Filters>) => {
    const next = { ...filters, ...patch }
    setFilters(next)
    syncUrl(next)
  }

  const clearAll = () => {
    setSearchOpen(false)
    update({ query: '', category: null, tag: null })
  }

  const categoryTabs = useMemo(
    () =>
      Array.from(new Set(articles.flatMap((article) => article.categories)))
        .sort()
        .map((category) => ({ value: category, label: categoryLabel(category) })),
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

  return (
    <div className="mt-6">
      <ListingToolbar
        tabsLabel="Filter by topic"
        tabs={categoryTabs}
        active={filters.category}
        onSelect={(category) => update({ category })}
        query={filters.query}
        onQueryChange={(query) => update({ query })}
        searchOpen={searchOpen}
        onSearchOpenChange={setSearchOpen}
        searchPlaceholder={
          filters.category ? `Search ${categoryLabel(filters.category)}` : 'Search articles'
        }
        sort={filters.sort}
        onSortChange={(sort) => update({ sort })}
      />

      <ListingStatus
        count={visible.length}
        noun={['article', 'articles']}
        tag={filters.tag}
        query={filters.query}
        onClear={clearAll}
      />

      {visible.length === 0 ? (
        <ListingEmpty title="Nothing matches that." onClear={clearAll} />
      ) : (
        <ListingGrid>
          {visible.map((article, index) => (
            <li key={article.slug} className="min-w-0">
              <ArticleCard article={article} eager={index < 3} />
            </li>
          ))}
        </ListingGrid>
      )}
    </div>
  )
}

function ArticleCard({ article, eager }: { article: IndexedArticle; eager: boolean }) {
  const primaryCategory = article.categories[0]

  return (
    <Link
      href={`/article/${article.slug}`}
      className="group flex h-full flex-col rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      <CardCover>
        {article.image ? (
          <CardCoverImage src={article.image.url} eager={eager} />
        ) : (
          <CardCoverPlaceholder
            label={primaryCategory ? categoryLabel(primaryCategory) : 'Article'}
          />
        )}
      </CardCover>

      <h2 className={cardTitleClass}>{article.title}</h2>

      {article.excerpt && <p className={cardExcerptClass}>{article.excerpt}</p>}

      {(article.dateLabel || article.readingTime) && (
        <p className={cardMetaClass}>
          {article.dateLabel && (
            <time dateTime={article.publishedAt ?? undefined}>{article.dateLabel}</time>
          )}
          {article.dateLabel && article.readingTime ? <MetaDot /> : null}
          {article.readingTime ? <span>{article.readingTime} min read</span> : null}
        </p>
      )}
    </Link>
  )
}
