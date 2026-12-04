import Image from 'next/image'
import { cn } from '@/lib/utils'
import type { Book } from '@/payload-types'
import { coverOf, spineOf } from '../_lib/books'

type CoverBook = Pick<Book, 'slug' | 'title' | 'author' | 'pages' | 'spineColor' | 'cover'>

/**
 * The uploaded cover, or one drawn in the book's spine tone and band so a book
 * looks like itself on the shelf and on its own page. Decorative: the title is
 * always printed right next to it.
 */
export function BookCover({
  book,
  sizes,
  eager = false,
  className,
}: {
  book: CoverBook
  sizes: string
  eager?: boolean
  className?: string
}) {
  const frame = 'relative aspect-[2/3] overflow-hidden rounded-[4px] border border-foreground/15 shadow-sm'
  const image = coverOf(book)

  if (image) {
    return (
      <div className={cn(frame, 'bg-muted', className)}>
        <Image
          src={image.url}
          alt=""
          fill
          sizes={sizes}
          loading={eager ? 'eager' : 'lazy'}
          className="object-cover"
        />
      </div>
    )
  }

  const look = spineOf(book)

  return (
    <div aria-hidden data-spine={look.tone} className={cn(frame, '@container flex flex-col', className)}>
      {look.band === 'cap' && <div className="h-[12%] shrink-0 bg-current opacity-80" />}
      {look.band === 'rules' && (
        <div className="mt-[8cqi] flex shrink-0 flex-col gap-[2.5cqi] opacity-50">
          <div className="border-t-2 border-current" />
          <div className="border-t-2 border-current" />
        </div>
      )}
      <div className="flex min-h-0 flex-1 flex-col p-[9cqi]">
        <p className="line-clamp-5 text-[12cqi] leading-[1.05] font-semibold tracking-tight text-balance">
          {book.title}
        </p>
        <p className="mt-auto font-mono text-[5cqi] leading-tight tracking-wider uppercase opacity-70">
          {book.author}
        </p>
      </div>
    </div>
  )
}
