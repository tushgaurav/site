import Link from 'next/link'
import { cn } from '@/lib/utils'
import { formatLongDate } from '@/lib/dates'
import type { Book } from '@/payload-types'
import { progressOf } from '../_lib/books'
import { BookCover } from './book-cover'

export function ReadingCard({ book, eager = false }: { book: Book; eager?: boolean }) {
  const progress = progressOf(book)

  return (
    <Link
      href={`/bookshelf/${book.slug}`}
      className="group grid grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-4 focus-visible:ring-offset-background sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-6"
    >
      <BookCover book={book} sizes="(min-width: 640px) 112px, 88px" eager={eager} />

      <div className="min-w-0">
        <h3 className="text-lg leading-snug font-medium tracking-tight text-balance transition-colors duration-150 group-hover:text-foreground/70 sm:text-xl">
          {book.title}
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">{book.author}</p>

        {progress && <ReadingProgress {...progress} className="mt-4" />}

        {book.startedAt && (
          <p className="mt-3 font-mono text-xs tracking-wider text-muted-foreground uppercase">
            Started <time dateTime={book.startedAt}>{formatLongDate(book.startedAt)}</time>
          </p>
        )}
      </div>
    </Link>
  )
}

/** The bar is decorative; the line under it says the same thing in words. */
export function ReadingProgress({
  page,
  pages,
  percent,
  className,
}: {
  page: number
  pages: number
  percent: number
  className?: string
}) {
  return (
    <div className={cn('max-w-xs', className)}>
      <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-foreground/70" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 flex justify-between gap-3 font-mono text-xs text-muted-foreground">
        <span>
          Page {page.toLocaleString('en-US')} of {pages.toLocaleString('en-US')}
        </span>
        <span>{percent}%</span>
      </p>
    </div>
  )
}
