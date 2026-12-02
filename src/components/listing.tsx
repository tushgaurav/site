'use client'

/**
 * Shared building blocks for the index pages: a toolbar with tabs, search and sort
 * (Articles, TIL), a filter status line, and the card grid with its 16:9 cover (Articles).
 */

import { useEffect, useRef, type ReactNode } from 'react'
import Image from 'next/image'
import { ArrowUpDown, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export type ListingSort = 'newest' | 'oldest'

export type ListingTab = { value: string; label: string }

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

const iconButtonClass = cn(
  'grid size-8 cursor-pointer place-items-center rounded-md [&_svg]:size-4',
  'transition-[color,background-color,transform] duration-150 ease-out',
  'hover:bg-muted/60 hover:text-foreground active:scale-[0.97]',
)

export function IconButton({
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
      className={cn(iconButtonClass, active ? 'text-foreground' : 'text-muted-foreground')}
    >
      {children}
    </button>
  )
}

export function IconLink({
  label,
  href,
  children,
}: {
  label: string
  href: string
  children: ReactNode
}) {
  return (
    <a href={href} aria-label={label} title={label} className={cn(iconButtonClass, 'text-muted-foreground')}>
      {children}
    </a>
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

type TabsProps = {
  /** Accessible name for the tab group, e.g. "Filter by topic". */
  tabsLabel: string
  tabs: ListingTab[]
  active: string | null
  onSelect: (value: string | null) => void
  /** With tabs, search is a toggle that swaps in for them. */
  searchOpen: boolean
  onSearchOpenChange: (open: boolean) => void
}

type NoTabsProps = {
  /** Without tabs, the search field is always shown. */
  tabs?: undefined
}

export function ListingToolbar(
  props: {
    query: string
    onQueryChange: (query: string) => void
    searchPlaceholder: string
    sort: ListingSort
    onSortChange: (sort: ListingSort) => void
    /** Extra icon buttons after search and sort. */
    actions?: ReactNode
  } & (TabsProps | NoTabsProps),
) {
  const { query, onQueryChange, searchPlaceholder, sort, onSortChange, actions } = props
  const tabbed = props.tabs !== undefined ? props : null
  const searchShown = !tabbed || tabbed.searchOpen
  const onSearchOpenChange = tabbed?.onSearchOpenChange
  const inputRef = useRef<HTMLInputElement>(null)

  // "/" jumps to search from anywhere on the page.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
      if (isTypingTarget(event.target)) return
      event.preventDefault()
      onSearchOpenChange?.(true)
      inputRef.current?.focus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onSearchOpenChange])

  const closeSearch = () => {
    if (query) onQueryChange('')
    onSearchOpenChange?.(false)
  }

  return (
    <div className="flex items-center gap-4 border-b border-border">
      <div className="min-w-0 flex-1">
        {searchShown ? (
          <label className="flex items-center gap-2.5 py-3">
            <span className="sr-only">{searchPlaceholder}</span>
            <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <input
              ref={inputRef}
              // Only grab focus when the reader just asked for search, not on page load.
              autoFocus={Boolean(tabbed)}
              type="search"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Escape') return
                if (tabbed) closeSearch()
                else if (query) onQueryChange('')
                else event.currentTarget.blur()
              }}
              placeholder={searchPlaceholder}
              autoComplete="off"
              spellCheck={false}
              className="peer h-6 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground/60 [&::-webkit-search-cancel-button]:appearance-none"
            />
            {!tabbed && !query && (
              <kbd className="hidden shrink-0 rounded border border-border px-1.5 font-mono text-[11px] leading-5 text-muted-foreground/70 peer-focus:invisible sm:block">
                /
              </kbd>
            )}
            {!tabbed && query && (
              <button
                type="button"
                onClick={() => {
                  onQueryChange('')
                  inputRef.current?.focus()
                }}
                aria-label="Clear search"
                className="shrink-0 cursor-pointer p-1 text-muted-foreground transition-colors duration-150 hover:text-foreground"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            )}
          </label>
        ) : (
          tabbed && (
            <div
              role="group"
              aria-label={tabbed.tabsLabel}
              className="flex gap-6 overflow-x-auto py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <Tab active={tabbed.active === null} onClick={() => tabbed.onSelect(null)}>
                All
              </Tab>
              {tabbed.tabs.map((tab) => (
                <Tab
                  key={tab.value}
                  active={tabbed.active === tab.value}
                  onClick={() => tabbed.onSelect(tab.value)}
                >
                  {tab.label}
                </Tab>
              ))}
            </div>
          )
        )}
      </div>

      <div className="-mr-2 flex shrink-0 items-center gap-1">
        {tabbed && (
          <IconButton
            label={tabbed.searchOpen ? 'Close search' : searchPlaceholder}
            onClick={tabbed.searchOpen ? closeSearch : () => tabbed.onSearchOpenChange(true)}
          >
            {tabbed.searchOpen ? <X aria-hidden /> : <Search aria-hidden />}
          </IconButton>
        )}
        <IconButton
          label={sort === 'newest' ? 'Sorted newest first' : 'Sorted oldest first'}
          active={sort === 'oldest'}
          onClick={() => onSortChange(sort === 'newest' ? 'oldest' : 'newest')}
        >
          <ArrowUpDown aria-hidden />
        </IconButton>
        {actions}
      </div>
    </div>
  )
}

/** "3 articles tagged x matching “y”" with a Clear button. Stays in the DOM so screen readers hear updates. */
export function ListingStatus({
  count,
  noun,
  tag,
  query,
  onClear,
}: {
  count: number
  noun: [singular: string, plural: string]
  tag?: string | null
  query: string
  onClear: () => void
}) {
  const trimmed = query.trim()
  const visible = Boolean(trimmed || tag)

  return (
    <div
      aria-live="polite"
      className={cn(
        'mt-4 flex items-baseline justify-between gap-4 text-sm text-muted-foreground',
        !visible && 'sr-only',
      )}
    >
      <p>
        {count} {count === 1 ? noun[0] : noun[1]}
        {tag && (
          <>
            {' '}
            tagged <span className="text-foreground">{tag}</span>
          </>
        )}
        {trimmed && (
          <>
            {' '}
            matching <span className="text-foreground">“{trimmed}”</span>
          </>
        )}
      </p>
      {visible && (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1 transition-colors duration-150 hover:text-foreground"
        >
          <X aria-hidden className="size-3.5" />
          Clear
        </button>
      )}
    </div>
  )
}

export function ListingEmpty({ title, onClear }: { title: string; onClear: () => void }) {
  return (
    <div className="py-24 text-center">
      <p className="text-lg font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Try another search, or{' '}
        <button
          type="button"
          onClick={onClear}
          className="cursor-pointer underline underline-offset-4 transition-colors duration-150 hover:text-foreground"
        >
          see everything
        </button>
        .
      </p>
    </div>
  )
}

export function ListingGrid({ children }: { children: ReactNode }) {
  return (
    <ul className="mt-6 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
      {children}
    </ul>
  )
}

/** The 16:9 frame every card leads with: a cover image, a code teaser, or a placeholder. */
export function CardCover({ children }: { children: ReactNode }) {
  return (
    <div className="relative aspect-video overflow-hidden rounded-lg border border-border/60 bg-muted/40">
      {children}
    </div>
  )
}

export function CardCoverImage({ src, eager = false }: { src: string; eager?: boolean }) {
  return (
    // Decorative: the card title right below already names the page.
    <Image
      src={src}
      alt=""
      fill
      loading={eager ? 'eager' : 'lazy'}
      sizes="(min-width: 1280px) 400px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
      className="object-cover transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:group-hover:scale-[1.02]"
    />
  )
}

export function CardCoverPlaceholder({ label }: { label: string }) {
  return (
    <div
      aria-hidden
      className="absolute inset-0 grid place-items-center bg-[radial-gradient(var(--color-border)_1px,transparent_1px)] bg-center [background-size:14px_14px]"
    >
      <span className="rounded-full border border-border bg-background px-3 py-1 text-xs text-muted-foreground">
        {label}
      </span>
    </div>
  )
}

export const cardTitleClass =
  'mt-5 text-xl font-medium leading-snug tracking-tight text-balance transition-colors duration-150 group-hover:text-foreground/70'

export const cardExcerptClass = 'mt-3 line-clamp-3 text-[15px] leading-relaxed text-muted-foreground'

/** Pinned to the bottom of the card so meta lines up across a row. */
export const cardMetaClass = 'mt-auto flex min-w-0 items-center gap-2 pt-6 text-sm text-muted-foreground'

export function MetaDot() {
  return (
    <span aria-hidden className="text-muted-foreground/50">
      ·
    </span>
  )
}
