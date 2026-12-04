import type { Book } from '@/payload-types'
import { queryPayload } from '@/lib/payload'
import { SITE_TIME_ZONE } from '@/lib/dates'

export type BookStatus = Book['status']
export type SpineTone = Exclude<NonNullable<Book['spineColor']>, 'auto'>

/** Placeholder cover colors; see the Bookshelf section of globals.css. */
const SPINE_TONES: SpineTone[] = ['stone', 'ash', 'charcoal', 'slate', 'sage', 'sand']

export const STATUS_LABEL: Record<BookStatus, string> = {
  'to-read': 'Up next',
  reading: 'Reading',
  finished: 'Finished',
  abandoned: "Didn't finish",
}

export async function getBooks() {
  const { docs } = await queryPayload((payload) =>
    payload.find({
      collection: 'books',
      limit: 0,
      pagination: false,
      depth: 1,
      sort: '-updatedAt',
    }),
  )
  return docs
}

export async function getBookBySlug(slug: string) {
  const { docs } = await queryPayload((payload) =>
    payload.find({
      collection: 'books',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 1,
    }),
  )
  return docs[0] ?? null
}

const time = (date?: string | null) => (date ? new Date(date).getTime() : 0)

const yearFormat = new Intl.DateTimeFormat('en-GB', { timeZone: SITE_TIME_ZONE, year: 'numeric' })

export type YearShelf = {
  key: string
  label: string
  /** Finished books in the order they were finished, then the ones put down. */
  books: Book[]
  finished: number
  abandoned: number
}

/** Splits the library into what's being read, the pile, and one shelf per year finished. */
export function arrangeShelves(books: Book[]) {
  const reading = books
    .filter((book) => book.status === 'reading')
    .sort((a, b) => time(b.startedAt) - time(a.startedAt))

  // Like a real pile, the most recently added book sits on top.
  const upNext = books
    .filter((book) => book.status === 'to-read')
    .sort((a, b) => time(b.createdAt) - time(a.createdAt))

  const byYear = new Map<string, Book[]>()
  for (const book of books) {
    if (book.status !== 'finished' && book.status !== 'abandoned') continue
    const key = book.finishedAt ? yearFormat.format(new Date(book.finishedAt)) : 'undated'
    byYear.set(key, [...(byYear.get(key) ?? []), book])
  }

  const shelves: YearShelf[] = [...byYear.entries()]
    .sort(([a], [b]) => {
      if (a === 'undated') return 1
      if (b === 'undated') return -1
      return Number(b) - Number(a)
    })
    .map(([key, shelfBooks]) => {
      const inOrder = (status: BookStatus) =>
        shelfBooks
          .filter((book) => book.status === status)
          .sort((a, b) => time(a.finishedAt) - time(b.finishedAt))
      const finished = inOrder('finished')
      const abandoned = inOrder('abandoned')

      return {
        key,
        label: key === 'undated' ? 'Earlier' : key,
        books: [...finished, ...abandoned],
        finished: finished.length,
        abandoned: abandoned.length,
      }
    })

  return { reading, upNext, shelves }
}

/** FNV-1a, so a book without a chosen color always gets the same one. */
function hash(input: string) {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** The color of the cover drawn for a book that has no cover image. */
export function placeholderToneOf(book: Pick<Book, 'slug' | 'title' | 'spineColor'>): SpineTone {
  if (book.spineColor && book.spineColor !== 'auto') return book.spineColor
  return SPINE_TONES[hash(book.slug || book.title) % SPINE_TONES.length]
}

export type BookCoverImage = {
  url: string
  alt: string
  width: number | null
  height: number | null
}

export function coverOf(book: Pick<Book, 'cover' | 'title'>): BookCoverImage | null {
  const media = book.cover
  if (!media || typeof media !== 'object' || !media.url) return null

  return {
    url: media.url,
    alt: media.alt?.trim() || `Cover of ${book.title}`,
    width: media.width ?? null,
    height: media.height ?? null,
  }
}

/** A whole number from 1 to 5, only for books that were read (or put down). */
export function ratingOf(book: Pick<Book, 'status' | 'rating'>) {
  if (book.status !== 'finished' && book.status !== 'abandoned') return null
  if (!book.rating) return null
  return Math.min(5, Math.max(1, Math.round(book.rating)))
}

export function progressOf(book: Pick<Book, 'status' | 'pages' | 'currentPage'>) {
  if (book.status !== 'reading' || !book.pages || !book.currentPage) return null

  const page = Math.min(book.currentPage, book.pages)
  return { page, pages: book.pages, percent: Math.round((page / book.pages) * 100) }
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`
}

/** "12 books", or "11 finished, 1 put down" when some were abandoned. */
export function shelfCount(finished: number, abandoned: number) {
  if (abandoned === 0) return plural(finished, 'book')
  return `${finished} finished, ${abandoned} put down`
}
