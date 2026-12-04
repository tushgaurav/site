import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Star } from 'lucide-react'
import { RichText as RichTextConverter } from '@payloadcms/richtext-lexical/react'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { Page } from '@/components/page'
import { jsxConverter } from '@/components/richtext/converters'
import { formatLongDate } from '@/lib/dates'
import { absoluteUrl } from '@/lib/utils'
import type { Book } from '@/payload-types'
import { STATUS_LABEL, coverOf, getBookBySlug, progressOf, ratingOf } from '../_lib/books'
import { BookCover } from '../_components/book-cover'
import { RatingDots } from '../_components/rating'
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
      return `Tushar Gaurav's review of ${name}.`
  }
}

/** Lexical stores an empty editor as a single empty paragraph. */
function hasContent(richText: Book['notes']) {
  const children = richText?.root?.children ?? []
  return children.some(
    (node) =>
      node.type !== 'paragraph' || ((node.children as unknown[] | undefined)?.length ?? 0) > 0,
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
  const review = hasContent(book.notes) ? (book.notes as unknown as SerializedEditorState) : null
  const highlights = book.highlights ?? []
  const genres = book.genres ?? []
  const rating = ratingOf(book)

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
    rating || (done && review)
      ? {
          '@context': 'https://schema.org',
          '@type': 'Review',
          url,
          author,
          itemReviewed: bookLd,
          ...(rating
            ? {
                reviewRating: {
                  '@type': 'Rating',
                  ratingValue: rating,
                  bestRating: 5,
                  worstRating: 1,
                },
              }
            : {}),
          ...(book.shortTake ? { reviewBody: book.shortTake } : {}),
          ...(book.finishedAt ? { datePublished: book.finishedAt } : {}),
        }
      : { '@context': 'https://schema.org', ...bookLd, url }

  const details: { label: string; value: React.ReactNode }[] = [
    {
      label: 'Status',
      value: book.favorite ? (
        <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
          {STATUS_LABEL[book.status]}
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Star aria-hidden className="size-3.5 fill-current" />
            All-time favourite
          </span>
        </span>
      ) : (
        STATUS_LABEL[book.status]
      ),
    },
  ]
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
  if (genres.length > 0) {
    details.push({ label: genres.length === 1 ? 'Genre' : 'Genres', value: genres.join(', ') })
  }

  const emptyNote =
    book.status === 'to-read'
      ? "Still on the pile. The review comes once I've read it."
      : book.status === 'reading'
        ? 'Still reading. The review comes when I finish.'
        : null

  const showBody = review || highlights.length > 0 || emptyNote

  return (
    <Page>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <article className="mx-auto mt-6 max-w-4xl md:mt-10">
        <Link
          href="/bookshelf"
          className="group inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft
            aria-hidden
            className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:-translate-x-0.5"
          />
          Bookshelf
        </Link>

        {/*
          Two columns from md up: the cover with the book's details under it, kept in
          view while the review scrolls past. The left column spans both rows, and the
          second row is 1fr so a long left column never pushes the review down.
          Below md the left column dissolves (display: contents) so the page reads
          cover, title, details, then the review.
        */}
        <div className="mt-10 grid gap-10 md:grid-cols-[13rem_minmax(0,1fr)] md:grid-rows-[auto_1fr] md:gap-x-12 md:gap-y-12">
          <header className="min-w-0 md:col-start-2 md:row-start-1">
            <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
              {book.title}
            </h1>
            <p className="mt-2 text-lg text-muted-foreground">{book.author}</p>

            {rating && (
              <p className="mt-6 flex items-center gap-3 text-sm text-muted-foreground tabular-nums">
                <RatingDots value={rating} />
                {rating} out of 5
              </p>
            )}

            {book.shortTake && (
              <p className="mt-6 max-w-[52ch] text-xl leading-snug tracking-tight text-pretty sm:text-[1.375rem]">
                {book.shortTake}
              </p>
            )}

            {progress && <ReadingProgress {...progress} className="mt-6" />}
          </header>

          <div className="contents md:sticky md:top-24 md:col-start-1 md:row-span-2 md:row-start-1 md:block md:self-start">
            <BookCover
              book={book}
              sizes="(min-width: 768px) 208px, 160px"
              eager
              className="order-first w-40 md:w-full"
            />

            <dl className="flex flex-col gap-4 border-t border-border pt-6 text-sm md:mt-8 md:border-t-0 md:pt-0">
              {details.map((detail) => (
                <div
                  key={detail.label}
                  className="grid grid-cols-[6rem_minmax(0,1fr)] items-baseline gap-x-6 gap-y-1 md:grid-cols-1"
                >
                  <dt className="text-muted-foreground">{detail.label}</dt>
                  <dd className="min-w-0">{detail.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {showBody && (
            <div className="flex min-w-0 flex-col gap-12 md:col-start-2 md:row-start-2">
              {review && (
                <section aria-labelledby="review">
                  <h2 id="review" className="text-xl font-semibold tracking-tight">
                    Review
                  </h2>
                  <div className="prose mt-4 dark:prose-invert sm:prose-lg [&_.payload-richtext>:last-child]:mb-0">
                    <RichTextConverter data={review} converters={jsxConverter} />
                  </div>
                </section>
              )}

              {highlights.length > 0 && (
                <section aria-labelledby="highlights">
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
                            <figcaption className="mt-2 text-sm text-muted-foreground">
                              Page {highlight.page}
                            </figcaption>
                          )}
                        </figure>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {!review && highlights.length === 0 && emptyNote && (
                <p className="border-t border-border pt-6 text-sm text-muted-foreground">
                  {emptyNote}
                </p>
              )}
            </div>
          )}
        </div>
      </article>
    </Page>
  )
}
