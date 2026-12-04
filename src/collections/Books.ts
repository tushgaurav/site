import type { CollectionConfig } from 'payload'
import { FixedToolbarFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import { revalidatePath } from 'next/cache'
import { slugify } from '@/lib/slugify'

function revalidateBooks(...slugs: (string | null | undefined)[]) {
  revalidatePath('/bookshelf')
  for (const slug of new Set(slugs)) {
    if (slug) revalidatePath(`/bookshelf/${slug}`)
  }
}

/** Quiet tones that sit with the site's grey theme. Defined as --spine-* in globals.css. */
export const SPINE_COLORS = ['stone', 'ash', 'charcoal', 'slate', 'sage', 'sand'] as const

/** Words left lowercase in a genre unless they come first, as in "History of Science". */
const MINOR_WORDS = new Set('a an and as at by for in of on or the to'.split(' '))

/** "self-help" becomes "Self-Help". Only first letters change, so "AI" stays "AI". */
const titleCase = (text: string) =>
  text.replace(/[\p{L}\p{N}']+/gu, (word, offset: number) =>
    offset > 0 && MINOR_WORDS.has(word.toLowerCase())
      ? word.toLowerCase()
      : word.charAt(0).toUpperCase() + word.slice(1),
  )

const isDone = (status?: string) => status === 'finished' || status === 'abandoned'

/**
 * Only date-stamp a book when it moves into a status, e.g. from Reading to Finished.
 * A book added straight as Finished could have been read years ago, so it stays
 * undated (and sits on the "Earlier" shelf) until a date is filled in.
 */
const movedInto = (
  matches: (status?: string) => boolean,
  { operation, siblingData, originalDoc }: { operation?: string; siblingData: { status?: string }; originalDoc?: { status?: string } },
) => operation === 'update' && matches(siblingData.status) && !matches(originalDoc?.status)

export const Books: CollectionConfig = {
  slug: 'books',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'author', 'status', 'finishedAt', 'rating'],
    description:
      'Everything on the bookshelf: what you are reading, what you finished, and the pile up next.',
  },
  access: {
    read: () => true,
  },
  defaultSort: '-updatedAt',
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'author',
      type: 'text',
      required: true,
      admin: {
        description: 'As it should read on the page, e.g. "Ursula K. Le Guin".',
      },
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Filled in from the title if left empty.',
      },
      hooks: {
        beforeValidate: [
          ({ value, data }) => {
            if (typeof value === 'string' && value.trim()) return slugify(value)
            if (data?.title) return slugify(data.title)
            return value
          },
        ],
      },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'to-read',
      options: [
        { label: 'Up next', value: 'to-read' },
        { label: 'Reading', value: 'reading' },
        { label: 'Finished', value: 'finished' },
        { label: "Didn't finish", value: 'abandoned' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'startedAt',
      label: 'Started',
      type: 'date',
      admin: {
        position: 'sidebar',
        condition: (data) => data?.status !== 'to-read',
        date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' },
      },
      hooks: {
        beforeChange: [
          ({ value, ...args }) => {
            if (!value && movedInto((status) => status === 'reading', args)) return new Date()
            return value
          },
        ],
      },
    },
    {
      name: 'finishedAt',
      label: 'Finished',
      type: 'date',
      admin: {
        position: 'sidebar',
        condition: (data) => isDone(data?.status),
        description:
          'Decides which year shelf the book sits on. Left empty, it goes on the "Earlier" shelf.',
        date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' },
      },
      hooks: {
        beforeChange: [
          ({ value, ...args }) => {
            if (!value && movedInto(isDone, args)) return new Date()
            return value
          },
        ],
      },
    },
    {
      name: 'rating',
      type: 'number',
      min: 1,
      max: 5,
      admin: {
        position: 'sidebar',
        step: 1,
        condition: (data) => isDone(data?.status),
        description:
          'Out of 5, whole numbers only. Shows as dots under the cover on the shelf and on the book page.',
      },
    },
    {
      name: 'favorite',
      label: 'All-time favourite',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'pages',
          type: 'number',
          min: 1,
          admin: {
            width: '50%',
            description: 'Total pages. Used for the progress bar while reading.',
          },
        },
        {
          name: 'currentPage',
          label: 'Current page',
          type: 'number',
          min: 0,
          admin: {
            width: '50%',
            condition: (data) => data?.status === 'reading',
            description: 'Shows as a progress bar while reading.',
          },
        },
      ],
    },
    {
      name: 'shortTake',
      label: 'Short take',
      type: 'textarea',
      maxLength: 280,
      admin: {
        description:
          'Your verdict in a line or two. Opens the review on the book page and is used as the link preview text.',
      },
    },
    {
      name: 'genres',
      type: 'text',
      hasMany: true,
      admin: {
        description: 'Saved in Title Case, so "personal finance" becomes "Personal Finance".',
      },
      hooks: {
        beforeValidate: [
          ({ value }) => {
            if (!Array.isArray(value)) return value
            const seen = new Set<string>()
            return value
              .map((genre) => (typeof genre === 'string' ? titleCase(genre.trim()) : genre))
              .filter((genre) => {
                if (!genre) return false
                const key = String(genre).toLowerCase()
                if (seen.has(key)) return false
                seen.add(key)
                return true
              })
          },
        ],
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'cover',
          type: 'upload',
          relationTo: 'media',
          filterOptions: {
            mimeType: { contains: 'image' },
          },
          admin: {
            width: '50%',
            description: 'Shown on the shelf and the book page. Without one, a plain cover is drawn from the title.',
          },
        },
        {
          name: 'spineColor',
          label: 'Placeholder color',
          type: 'select',
          defaultValue: 'auto',
          options: [
            { label: 'Auto', value: 'auto' },
            ...SPINE_COLORS.map((color) => ({
              label: color.charAt(0).toUpperCase() + color.slice(1),
              value: color,
            })),
          ],
          admin: {
            width: '50%',
            description:
              'Only used when there is no cover image, for the plain cover drawn instead. Auto picks one from the title.',
          },
        },
      ],
    },
    {
      name: 'notes',
      label: 'Review',
      type: 'richText',
      admin: {
        description: 'What you thought of it. Leave empty until you have something to say.',
      },
      editor: lexicalEditor({
        features: ({ defaultFeatures }) => [...defaultFeatures, FixedToolbarFeature()],
      }),
    },
    {
      name: 'highlights',
      type: 'array',
      labels: { singular: 'Highlight', plural: 'Highlights' },
      admin: {
        description: 'Passages worth keeping.',
        initCollapsed: true,
      },
      fields: [
        {
          name: 'quote',
          type: 'textarea',
          required: true,
        },
        {
          name: 'page',
          type: 'number',
          min: 1,
        },
      ],
    },
  ],
  hooks: {
    // Scripts run outside a Next.js request, where revalidatePath throws; they pass
    // `context: { disableRevalidate: true }` to skip it.
    afterChange: [
      ({ doc, previousDoc, context }) => {
        if (context.disableRevalidate) return
        revalidateBooks(doc?.slug, previousDoc?.slug)
      },
    ],
    afterDelete: [
      ({ doc, context }) => {
        if (context.disableRevalidate) return
        revalidateBooks(doc?.slug)
      },
    ],
  },
}
