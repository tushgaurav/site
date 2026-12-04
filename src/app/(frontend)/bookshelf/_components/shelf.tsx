import Link from 'next/link'
import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Book } from '@/payload-types'
import { shortAuthor, spineOf, type SpineBand } from '../_lib/books'

type ShelfBook = Pick<
  Book,
  'id' | 'slug' | 'title' | 'author' | 'pages' | 'spineColor' | 'status' | 'favorite'
>

/**
 * One year's books standing on planks. Rows are a fixed height so the planks can
 * be a single repeating background (see .shelf in globals.css) that runs the
 * full width however the spines wrap.
 */
export function Shelf({ books }: { books: ShelfBook[] }) {
  return (
    <ul className="shelf">
      {books.map((book) => (
        // A book put down leans on its neighbour, so it needs room to tip into.
        <li key={book.id} className={cn(book.status === 'abandoned' && 'pl-8')}>
          <Spine book={book} />
        </li>
      ))}
    </ul>
  )
}

/** How far the title starts below the top of the spine, clearing the band and the favourite star. */
const TITLE_START: Record<SpineBand, string> = {
  cap: 'pt-[2.2rem]',
  rules: 'pt-[2.4rem]',
  plain: 'pt-3',
}

function Spine({ book }: { book: ShelfBook }) {
  const look = spineOf(book)
  const leaning = book.status === 'abandoned'
  const label = [
    `${book.title} by ${book.author}`,
    leaning && "didn't finish",
    book.favorite && 'one of my favourites',
  ]
    .filter(Boolean)
    .join(', ')

  const titleSize =
    look.width < 2.75 ? 'text-[0.85rem]' : look.width < 3.75 ? 'text-[0.95rem]' : 'text-[1.1rem]'

  return (
    <Link
      href={`/bookshelf/${book.slug}`}
      aria-label={label}
      title={label}
      data-spine={look.tone}
      style={{ height: `${look.height}rem`, width: `${look.width}rem` }}
      className={cn(
        'relative flex flex-col items-center overflow-hidden rounded-[3px] border border-foreground/15 pb-2.5 shadow-xs outline-none',
        'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        // Pulled partway off the shelf on hover, the way you'd check a spine.
        'transition-[translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-2 focus-visible:-translate-y-2 motion-reduce:transition-none',
        leaning && 'origin-bottom-left -rotate-[7deg]',
        look.band === 'plain' && book.favorite ? 'pt-[1.5rem]' : TITLE_START[look.band],
      )}
    >
      {look.band === 'cap' && (
        <span aria-hidden className="absolute inset-x-0 top-0 h-[1.6rem] bg-current opacity-80" />
      )}
      {look.band === 'rules' && (
        <span aria-hidden className="absolute inset-x-0 top-[1.4rem] flex flex-col gap-[0.3rem] opacity-50">
          <span className="border-t-2 border-current" />
          <span className="border-t-2 border-current" />
        </span>
      )}
      {book.favorite && (
        <Star
          aria-hidden
          className={cn(
            'absolute top-[0.4rem] left-1/2 size-[0.8rem] -translate-x-1/2 fill-current',
            // On the cap the star is cut out of it, in the spine's own color.
            look.band === 'cap' && 'text-[var(--spine-fill)]',
          )}
        />
      )}

      <span
        className={cn(
          'min-h-0 flex-1 overflow-hidden leading-none font-semibold tracking-tight text-ellipsis whitespace-nowrap [writing-mode:vertical-rl]',
          titleSize,
        )}
      >
        {book.title}
      </span>
      <span className="mt-2.5 max-h-[4.5rem] shrink-0 overflow-hidden font-mono text-[0.58rem] leading-none tracking-wider text-ellipsis whitespace-nowrap uppercase opacity-70 [writing-mode:vertical-rl]">
        {shortAuthor(book.author)}
      </span>
    </Link>
  )
}
