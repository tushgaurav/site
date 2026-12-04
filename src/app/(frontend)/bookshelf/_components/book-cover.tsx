import Image from 'next/image'
import { cn } from '@/lib/utils'
import type { Book } from '@/payload-types'
import { coverOf, placeholderToneOf } from '../_lib/books'

type CoverBook = Pick<Book, 'slug' | 'title' | 'author' | 'spineColor' | 'cover'>

/**
 * A book's cover at its real proportions, with a shadow and a crease down the
 * spine edge so it reads as a physical book. Books without a cover image get a
 * plain one drawn from the title. Decorative: the title is always named nearby.
 *
 * Size it by width (`w-40`) or, inside a box of fixed height, by `h-full`.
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
  const image = coverOf(book)
  const ratio = image?.width && image.height ? image.width / image.height : 2 / 3
  const frame = cn(
    'book-cover relative shrink-0 overflow-hidden rounded-[3px]',
    className,
  )

  if (image) {
    return (
      <div className={cn(frame, 'bg-muted')} style={{ aspectRatio: ratio }}>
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

  return (
    <div
      aria-hidden
      data-spine={placeholderToneOf(book)}
      className={cn(frame, '@container flex flex-col justify-between p-[10cqi]')}
      style={{ aspectRatio: ratio }}
    >
      <p className="line-clamp-5 text-[12cqi] leading-[1.05] font-semibold tracking-tight text-balance">
        {book.title}
      </p>
      <p className="font-mono text-[5.5cqi] leading-tight tracking-wider uppercase opacity-70">
        {book.author}
      </p>
    </div>
  )
}
