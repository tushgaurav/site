import type { Metadata } from 'next'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { Page, PageTitle } from '@/components/page'
import { arrangeShelves, getBooks, plural, shelfCount } from './_lib/books'
import { ReadingCard } from './_components/reading'
import { Shelf } from './_components/shelf'

export const metadata: Metadata = {
  title: 'Bookshelf',
  description:
    'Books Tushar Gaurav is reading, has finished, and wants to read next, with notes and highlights from each.',
}

export default async function BookshelfPage() {
  const books = await getBooks()
  const { reading, upNext, shelves } = arrangeShelves(books)

  const finished = shelves.reduce((sum, shelf) => sum + shelf.finished, 0)
  const abandoned = shelves.reduce((sum, shelf) => sum + shelf.abandoned, 0)
  const both = reading.length > 0 && upNext.length > 0

  return (
    <Page>
      <header className="mt-10">
        <PageTitle>Bookshelf</PageTitle>
        <p className="max-w-[60ch] leading-relaxed text-muted-foreground">
          What I&apos;m reading, what I&apos;ve finished, and the pile waiting for me. Pick any book
          to read my notes on it.
        </p>
      </header>

      {books.length === 0 ? (
        <div className="mt-10 max-w-4xl border-t border-border py-24 text-center">
          <p className="text-lg font-medium">The shelf is empty for now.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Books show up here as I read them. Until then, there&apos;s plenty in the{' '}
            <Link href="/articles" className="underline underline-offset-4 hover:text-foreground">
              articles
            </Link>
            .
          </p>
        </div>
      ) : (
        <>
          {(reading.length > 0 || upNext.length > 0) && (
            <div
              className={cn(
                'mt-12 grid gap-14',
                both && 'lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-16',
              )}
            >
              {reading.length > 0 && (
                <section aria-labelledby="reading-now">
                  <SectionHeading id="reading-now" title="Reading now" />
                  <ul className={cn('mt-6 grid gap-8', !both && 'lg:grid-cols-2')}>
                    {reading.map((book, index) => (
                      <li key={book.id}>
                        <ReadingCard book={book} eager={index < 2} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {upNext.length > 0 && (
                <section aria-labelledby="up-next">
                  <SectionHeading id="up-next" title="Up next" note={plural(upNext.length, 'book')} />
                  <Shelf books={upNext} size="small" className="mt-2" />
                </section>
              )}
            </div>
          )}

          {shelves.length > 0 && (
            <section aria-labelledby="finished" className="mt-20">
              <SectionHeading id="finished" title="Finished" note={shelfCount(finished, abandoned)} />

              {shelves.map((shelf) => (
                <section key={shelf.key} aria-labelledby={`shelf-${shelf.key}`} className="mt-8">
                  <div className="flex items-baseline gap-3">
                    <h3 id={`shelf-${shelf.key}`} className="text-base font-semibold tabular-nums">
                      {shelf.label}
                    </h3>
                    {/* With a single shelf, the section heading already gives the count. */}
                    {shelves.length > 1 && (
                      <p className="font-mono text-xs tracking-wider text-muted-foreground uppercase">
                        {shelfCount(shelf.finished, shelf.abandoned)}
                      </p>
                    )}
                  </div>
                  <Shelf books={shelf.books} />
                </section>
              ))}
            </section>
          )}
        </>
      )}
    </Page>
  )
}

function SectionHeading({ id, title, note }: { id: string; title: string; note?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
      <h2 id={id} className="text-xl font-semibold tracking-tight">
        {title}
      </h2>
      {note && (
        <p className="text-right font-mono text-xs tracking-wider text-muted-foreground uppercase">
          {note}
        </p>
      )}
    </div>
  )
}
