import type { Book } from '@/payload-types'
import { queryPayload } from '@/lib/payload'
import { SITE_TIME_ZONE } from '@/lib/dates'

export type BookStatus = Book['status']
export type SpineTone = Exclude<NonNullable<Book['spineColor']>, 'auto'>

/** See the Bookshelf section of globals.css. Greys from the theme plus three faint tints. */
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

/** FNV-1a. Gives every book the same look on every render without storing one. */
function hash(input: string) {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export type SpineBand = 'cap' | 'rules' | 'plain'

export type SpineLook = {
  tone: SpineTone
  /** rem */
  height: number
  /** rem. Thicker books get wider spines. */
  width: number
  band: SpineBand
}

type LookInput = Pick<Book, 'slug' | 'title' | 'pages' | 'spineColor'>

export function spineOf(book: LookInput): SpineLook {
  const h = hash(book.slug || book.title)

  const tone =
    book.spineColor && book.spineColor !== 'auto'
      ? book.spineColor
      : SPINE_TONES[h % SPINE_TONES.length]

  const height = 10.5 + ((h >>> 4) % 8) * 0.5

  const width = book.pages
    ? 2.25 + (Math.min(Math.max(book.pages, 80), 900) / 900) * 2.25
    : 2.5 + ((h >>> 8) % 4) * 0.25

  const bands: SpineBand[] = ['cap', 'rules', 'plain']

  return {
    tone,
    height,
    width: Math.round(width * 8) / 8,
    band: bands[(h >>> 12) % bands.length],
  }
}

/** The same book lying on its side: spine width becomes thickness, spine height becomes length. */
export function pileOf(book: LookInput) {
  const look = spineOf(book)
  const h = hash(`${book.slug}:pile`)

  return {
    ...look,
    thickness: Math.max(2.25, look.width * 0.85),
    /** Percent of the pile's width. Capped below 100 so the offset can't push past the column. */
    length: 66 + ((look.height - 10.5) / 3.5) * 28,
    /** rem, so the pile looks stacked by hand rather than aligned. */
    offset: ((h % 5) - 2) * 0.375,
    tilt: (((h >>> 5) % 5) - 2) * 0.35,
  }
}

const PARTICLES = new Set(['le', 'la', 'de', 'du', 'da', 'di', 'del', 'van', 'von', 'der', 'bin', 'al'])

/** "Ursula K. Le Guin" → "Le Guin", for the narrow space on a spine. Only the first author. */
export function shortAuthor(author: string) {
  const first = author.split(/,|&| and /)[0].trim()
  const words = first.split(/\s+/)
  if (words.length < 2) return first

  const last = words[words.length - 1]
  const before = words[words.length - 2]
  return PARTICLES.has(before.toLowerCase()) ? `${before} ${last}` : last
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
