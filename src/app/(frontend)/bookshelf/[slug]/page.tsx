import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Star } from 'lucide-react'
import { RichText as RichTextConverter } from '@payloadcms/richtext-lexical/react'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { Page } from '@/components/page'
import { jsxConverter } from '@/components/richtext/converters'
import { formatLongDate } from '@/lib/dates'
import { absoluteUrl, cn } from '@/lib/utils'
import type { Book } from '@/payload-types'
import { STATUS_LABEL, coverOf, getBookBySlug, progressOf } from '../_lib/books'
import { BookCover } from '../_components/book-cover'
import { ReadingProgress } from '../_components/reading'

type Params = { params: Promise<{ slug: string }> }

const toAbsolute = (url: string) => (/^https?:\/\//.test(url) ? url : absoluteUrl(url))

function describe(book: Book) {
  const shortTake = book.shortTake?.trim()
  if (shortTake) return shortTake

  const name = `${book.title} by ${book.author}`
  switch (book.status) {
    case 'reading':
      return `Tushar Gaurav is reading ${name}.`
    case 'to-read':
      return `${name}, next on Tushar Gaurav's reading pile.`
    case 'abandoned':
      return `${name}: Tushar Gaurav started it but didn't finish.`
    default:
      return `Tushar Gaurav's notes on ${name}.`
  }
}

/** Lexical stores an empty editor as a single empty paragraph. */
function hasContent(notes: Book['notes']) {
  const children = notes?.root?.children ?? []
  return children.some(
    (node) => node.type !== 'paragraph' || ((node.children as unknown[] | undefined)?.length ?? 0) > 0,
  )
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const book = await getBookBySlug(slug)

  if (!book) return { title: 'Book not found' }

  const title = `${book.title} by ${book.author}`
  const description = describe(book)
  const cover = coverOf(book)
  const image = cover
    ? { url: toAbsolute(cover.url), alt: cover.alt }
    : {
        url: `/og?title=${encodeURIComponent(book.title)}&description=${encodeURIComponent(description)}`,
      }

  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(`/bookshelf/${slug}`) },
    openGraph: {
      title,
      description,
      type: 'article',
      url: absoluteUrl(`/bookshelf/${slug}`),
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
      creator: '@tushgaurav',
    },
  }
}

export default async function BookPage({ params }: Params) {
  const { slug } = await params
  const book = await getBookBySlug(slug)

  if (!book) notFound()

  const url = absoluteUrl(`/bookshelf/${slug}`)
  const cover = coverOf(book)
  const progress = progressOf(book)
  const done = book.status === 'finished' || book.status === 'abandoned'
  const notes = hasContent(book.notes) ? (book.notes as unknown as SerializedEditorState) : null
  const highlights = book.highlights ?? []
  const genres = book.genres ?? []
  const rating = done && book.rating ? Math.round(book.rating) : null

  const author = { '@type': 'Person', name: 'Tushar Gaurav', url: absoluteUrl('/about') }
  const bookLd = {
    '@type': 'Book',
    name: book.title,
    author: { '@type': 'Person', name: book.author },
    ...(book.pages ? { numberOfPages: book.pages } : {}),
    ...(cover ? { image: toAbsolute(cover.url) } : {}),
    ...(genres.length > 0 ? { genre: genres } : {}),
  }
  const jsonLd =
    rating || (done && notes)
      ? {
          '@context': 'https://schema.org',
          '@type': 'Review',
          url,
          author,
          itemReviewed: bookLd,
          ...(rating
            ? { reviewRating: { '@type': 'Rating', ratingValue: rating, bestRating: 5, worstRating: 1 } }
            : {}),
          ...(book.shortTake ? { reviewBody: book.shortTake } : {}),
          ...(book.finishedAt ? { datePublished: book.finishedAt } : {}),
        }
      : { '@context': 'https://schema.org', ...bookLd, url }

  const details: { label: string; value: React.ReactNode }[] = []
  if (book.startedAt) {
    details.push({
      label: 'Started',
      value: <time dateTime={book.startedAt}>{formatLongDate(book.startedAt)}</time>,
    })
  }
  if (done && book.finishedAt) {
    details.push({
      label: book.status === 'abandoned' ? 'Put down' : 'Finished',
      value: <time dateTime={book.finishedAt}>{formatLongDate(book.finishedAt)}</time>,
    })
  }
  if (book.pages) details.push({ label: 'Pages', value: book.pages.toLocaleString('en-US') })
  if (rating) details.push({ label: 'Rating', value: <Rating value={rating} /> })
  if (genres.length > 0) {
    details.push({
      label: genres.length === 1 ? 'Genre' : 'Genres',
      value: (
        <ul className="flex flex-wrap gap-2">
          {genres.map((genre) => (
            <li
              key={genre}
              className="inline-flex items-center rounded-full border border-border bg-card/50 px-3 py-1 font-mono text-xs text-muted-foreground"
            >
              {genre}
            </li>
          ))}
        </ul>
      ),
    })
  }

  const emptyNote =
    book.status === 'to-read'
      ? "Still on the pile. Notes come once I've read it."
      : book.status === 'reading'
        ? 'Still reading. Notes come when I finish.'
        : null

  return (
    <Page>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <article className="mx-auto mt-6 max-w-4xl md:mt-10">
        <Link
          href="/bookshelf"
          className="group inline-flex items-center gap-1.5 font-mono text-xs tracking-wider text-muted-foreground uppercase transition-colors hover:text-foreground"
        >
          <ArrowLeft
            aria-hidden
            className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:-translate-x-0.5"
          />
          Bookshelf
        </Link>

        <div className="mt-10 grid gap-10 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-12">
          <div className="md:sticky md:top-24 md:self-start">
            <BookCover
              book={book}
              sizes="(min-width: 768px) 208px, 160px"
              eager
              className="w-40 md:w-full"
            />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs tracking-wider text-muted-foreground uppercase">
              <span>{STATUS_LABEL[book.status]}</span>
              {book.favorite && (
                <>
                  <span aria-hidden className="text-muted-foreground/40">
                    /
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Star aria-hidden className="size-3 fill-current" />
                    All-time favourite
                  </span>
                </>
              )}
            </div>

            <h1 className="mt-3 text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
              {book.title}
            </h1>
            <p className="mt-2 text-lg text-muted-foreground">{book.author}</p>

            {book.shortTake && (
              <p className="mt-6 max-w-[60ch] text-lg leading-relaxed text-pretty">{book.shortTake}</p>
            )}

            {progress && <ReadingProgress {...progress} className="mt-6" />}

            {details.length > 0 && (
              <dl className="mt-8 flex flex-col gap-4 border-t border-border pt-6">
                {details.map((detail) => (
                  <div
                    key={detail.label}
                    className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-6"
                  >
                    <dt className="w-28 shrink-0 font-mono text-xs tracking-wider text-muted-foreground uppercase">
                      {detail.label}
                    </dt>
                    <dd className="min-w-0 text-sm">{detail.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {notes && (
              <section aria-labelledby="notes" className="mt-12">
                <h2 id="notes" className="text-xl font-semibold tracking-tight">
                  Notes
                </h2>
                <div className="prose mt-4 dark:prose-invert sm:prose-lg">
                  <RichTextConverter data={notes} converters={jsxConverter} />
                </div>
              </section>
            )}

            {highlights.length > 0 && (
              <section aria-labelledby="highlights" className="mt-12">
                <h2 id="highlights" className="text-xl font-semibold tracking-tight">
                  Highlights
                </h2>
                <ul className="mt-5 space-y-6">
                  {highlights.map((highlight, index) => (
                    <li key={highlight.id ?? index}>
                      <figure className="border-l-2 border-border pl-5">
                        <blockquote className="text-lg leading-relaxed text-pretty whitespace-pre-line">
                          “{highlight.quote.trim()}”
                        </blockquote>
                        {highlight.page && (
                          <figcaption className="mt-2 font-mono text-xs tracking-wider text-muted-foreground uppercase">
                            Page {highlight.page}
                          </figcaption>
                        )}
                      </figure>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {!notes && highlights.length === 0 && emptyNote && (
              <p className="mt-12 border-t border-border pt-6 text-sm text-muted-foreground">
                {emptyNote}
              </p>
            )}
          </div>
        </div>
      </article>
    </Page>
  )
}

function Rating({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 align-middle">
      <span className="sr-only">{value} out of 5</span>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          aria-hidden
          className={cn(
            'size-2.5 rounded-full border border-foreground/40',
            n <= value && 'border-foreground/80 bg-foreground/80',
          )}
        />
      ))}
    </span>
  )
}
