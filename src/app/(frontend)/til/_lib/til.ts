import { getPayload, type Where } from 'payload'
import config from '@/payload.config'
import type { Til } from '@/payload-types'

/**
 * Dates are formatted on the server in a fixed zone so a note written late at
 * night in India doesn't show up dated the day before on a UTC server, and so
 * server and client never disagree during hydration.
 */
const SITE_TIME_ZONE = 'Asia/Kolkata'

const DAY_IN_MS = 24 * 60 * 60 * 1000

const published: Where = {
  status: { equals: 'published' },
  publishedAt: { exists: true },
}

async function payloadClient() {
  return getPayload({ config: await config })
}

export async function getPublishedTils() {
  const payload = await payloadClient()
  const { docs } = await payload.find({
    collection: 'tils',
    where: published,
    sort: '-publishedAt',
    limit: 0,
    pagination: false,
    depth: 1,
  })
  return docs
}

export async function getTilBySlug(slug: string) {
  const payload = await payloadClient()
  const { docs } = await payload.find({
    collection: 'tils',
    where: { and: [published, { slug: { equals: slug } }] },
    limit: 1,
    depth: 1,
  })
  return docs[0] ?? null
}

type Neighbour = Pick<Til, 'slug' | 'title'>

/** The notes published immediately before and after this one. */
export async function getAdjacentTils(til: Til) {
  if (!til.publishedAt) return { older: null, newer: null }

  const payload = await payloadClient()
  const select = { slug: true, title: true } as const

  const [older, newer] = await Promise.all([
    payload.find({
      collection: 'tils',
      where: { and: [published, { publishedAt: { less_than: til.publishedAt } }] },
      sort: '-publishedAt',
      limit: 1,
      select,
    }),
    payload.find({
      collection: 'tils',
      where: { and: [published, { publishedAt: { greater_than: til.publishedAt } }] },
      sort: 'publishedAt',
      limit: 1,
      select,
    }),
  ])

  return {
    older: (older.docs[0] as Neighbour | undefined) ?? null,
    newer: (newer.docs[0] as Neighbour | undefined) ?? null,
  }
}

export function formatTilDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', {
    timeZone: SITE_TIME_ZONE,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

/** Only call it an update when the edit came well after publishing, not a quick typo fix. */
export function wasMeaningfullyUpdated(til: Pick<Til, 'publishedAt' | 'updatedAt'>) {
  if (!til.publishedAt) return false
  return new Date(til.updatedAt).getTime() - new Date(til.publishedAt).getTime() > DAY_IN_MS
}

export type TilCover = {
  /** As stored by Payload, usually a site-relative /api/media/file/… path. */
  url: string
  alt: string
  width: number | null
  height: number | null
}

/** The note's cover image, if it has one and it was populated (depth ≥ 1). */
export function coverOf(til: Pick<Til, 'coverImage' | 'title'>): TilCover | null {
  const media = til.coverImage
  if (!media || typeof media !== 'object' || !media.url) return null

  return {
    url: media.url,
    alt: media.alt?.trim() || til.title,
    width: media.width ?? null,
    height: media.height ?? null,
  }
}

export function sourceOf(til: Pick<Til, 'source'>) {
  const url = til.source?.url?.trim()
  if (!url) return null

  let host = url
  try {
    host = new URL(url).hostname.replace(/^www\./, '')
  } catch {
    // Validation should prevent this; fall back to the raw value.
  }

  return { url, host, label: til.source?.label?.trim() || host }
}

type LexicalNode = {
  type?: string
  text?: string
  children?: LexicalNode[]
  fields?: { blockType?: string; code?: string; language?: string; filename?: string }
}

export type CodeSnippet = {
  code: string
  language: string | null
  filename: string | null
  /** True when the block had more lines than the snippet shows. */
  truncated: boolean
}

/** The opening lines of the note's first code block, used as the card teaser. */
export function firstCodeSnippet(
  content: Til['content'] | null | undefined,
  maxLines = 5,
): CodeSnippet | null {
  const find = (node: LexicalNode): LexicalNode['fields'] | null => {
    if (node.type === 'block' && node.fields?.blockType === 'code' && node.fields.code?.trim()) {
      return node.fields
    }
    for (const child of node.children ?? []) {
      const found = find(child)
      if (found) return found
    }
    return null
  }

  const block = content?.root ? find(content.root as LexicalNode) : null
  if (!block?.code) return null

  const lines = block.code.replace(/\s+$/, '').split('\n')
  return {
    code: lines.slice(0, maxLines).join('\n'),
    language: block.language && block.language !== 'other' ? block.language : null,
    filename: block.filename?.trim() || null,
    truncated: lines.length > maxLines,
  }
}

const BLOCK_NODES = new Set(['paragraph', 'heading', 'listitem', 'quote', 'block'])

/** Flattens Lexical content to text for search and meta descriptions. Code blocks are included. */
export function lexicalToPlainText(content: Til['content'] | null | undefined): string {
  const walk = (node: LexicalNode): string => {
    if (node.type === 'text') return node.text ?? ''
    if (node.type === 'linebreak') return '\n'
    if (node.type === 'block') return node.fields?.code ?? ''

    const inner = (node.children ?? []).map(walk).join('')
    return BLOCK_NODES.has(node.type ?? '') ? `${inner}\n` : inner
  }

  if (!content?.root) return ''
  return walk(content.root as LexicalNode).trim()
}

/** First sentence-ish chunk of prose (code excluded), for meta descriptions. */
export function summarize(content: Til['content'], max = 160) {
  const prose = (content?.root?.children ?? [])
    .filter((node) => (node as LexicalNode).type === 'paragraph')
    .map((node) => lexicalToPlainText({ root: { ...content.root, children: [node] } }))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (prose.length <= max) return prose
  const cut = prose.slice(0, max)
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,.;:]$/, '')}…`
}
