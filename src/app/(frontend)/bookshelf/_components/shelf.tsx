import Link from 'next/link'
import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Book } from '@/payload-types'
import { BookCover } from './book-cover'

type ShelfBook = Pick<
  Book,
  'id' | 'slug' | 'title' | 'author' | 'spineColor' | 'cover' | 'status' | 'favorite'
>

/**
 * Covers standing face-out on a ledge, like a bookshop display. Every row is the
 * same height, so the ledges are one repeating background (see .shelf in
 * globals.css) that runs the full width however the covers wrap.
 */
export function Shelf({
  books,
  size = 'regular',
  className,
}: {
  books: ShelfBook[]
  size?: 'regular' | 'small'
  className?: string
}) {
  return (
    <ul className={cn('shelf', size === 'small' && 'shelf-small', className)}>
      {books.map((book, index) => (
        <li key={book.id}>
          <ShelfItem book={book} eager={index < 6} />
        </li>
      ))}
    </ul>
  )
}

function ShelfItem({ book, eager }: { book: ShelfBook; eager: boolean }) {
  const abandoned = book.status === 'abandoned'
  const label = [
    `${book.title} by ${book.author}`,
    abandoned && "didn't finish",
    book.favorite && 'one of my favourites',
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <Link
      href={`/bookshelf/${book.slug}`}
      aria-label={label}
      title={label}
      className={cn(
        'relative block h-[var(--cover-h)] rounded-[3px] outline-none',
        'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background',
        // Lifted off the ledge on hover, the way you'd pick a book up.
        'transition-[translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-1.5 focus-visible:-translate-y-1.5 motion-reduce:transition-none',
      )}
    >
      <BookCover
        book={book}
        sizes="(min-width: 640px) 120px, 96px"
        eager={eager}
        // Books put down before the end are shelved faded.
        className={cn('h-full', abandoned && 'opacity-55 grayscale')}
      />
      {book.favorite && (
        <span className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full border border-border bg-background shadow-sm">
          <Star aria-hidden className="size-3 fill-current" />
        </span>
      )}
    </Link>
  )
}
