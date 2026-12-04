import Link from 'next/link'
import { cn } from '@/lib/utils'
import type { Book } from '@/payload-types'
import { pileOf, shortAuthor } from '../_lib/books'

type PileBook = Pick<Book, 'id' | 'slug' | 'title' | 'author' | 'pages' | 'spineColor'>

/** Books not started yet, lying flat in a stack. Same tones and bands they'll have on the shelf. */
export function Pile({ books, className }: { books: PileBook[]; className?: string }) {
  return (
    <div className={className}>
      <ol className="flex flex-col items-center">
        {books.map((book) => {
          const look = pileOf(book)
          const label = `${book.title} by ${book.author}`

          return (
            // Overlap by one border width so stacked books share an edge.
            <li key={book.id} className="flex w-full justify-center not-first:-mt-px">
              <Link
                href={`/bookshelf/${book.slug}`}
                aria-label={label}
                title={label}
                data-spine={look.tone}
                style={{
                  width: `${look.length}%`,
                  height: `${look.thickness}rem`,
                  left: `${look.offset}rem`,
                  rotate: `${look.tilt}deg`,
                }}
                className={cn(
                  'relative flex items-center gap-4 overflow-hidden rounded-[3px] border border-foreground/15 pr-4 outline-none',
                  'focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                  // Slid out of the stack on hover.
                  'transition-[translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:translate-x-3 focus-visible:translate-x-3 motion-reduce:transition-none',
                  look.band === 'cap' ? 'pl-[2.2rem]' : look.band === 'rules' ? 'pl-[2.4rem]' : 'pl-4',
                )}
              >
                {look.band === 'cap' && (
                  <span aria-hidden className="absolute inset-y-0 left-0 w-[1.6rem] bg-current opacity-80" />
                )}
                {look.band === 'rules' && (
                  <span aria-hidden className="absolute inset-y-0 left-[1.4rem] flex gap-[0.3rem] opacity-50">
                    <span className="border-l-2 border-current" />
                    <span className="border-l-2 border-current" />
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate text-[0.95rem] leading-none font-semibold tracking-tight">
                  {book.title}
                </span>
                <span className="shrink-0 font-mono text-[0.62rem] leading-none tracking-wider uppercase opacity-70">
                  {shortAuthor(book.author)}
                </span>
              </Link>
            </li>
          )
        })}
      </ol>
      <div aria-hidden className="h-1 rounded-full bg-[var(--shelf-plank)]" />
    </div>
  )
}
