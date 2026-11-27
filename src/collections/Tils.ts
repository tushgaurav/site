import type { CollectionConfig } from 'payload'
import { BlocksFeature, FixedToolbarFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import { revalidatePath } from 'next/cache'
import { Code } from '@/blocks/Code/config'

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

function revalidateTil(...slugs: (string | null | undefined)[]) {
  revalidatePath('/til')
  revalidatePath('/til/feed.xml')
  for (const slug of new Set(slugs)) {
    if (slug) revalidatePath(`/til/${slug}`)
  }
}

export const Tils: CollectionConfig = {
  slug: 'tils',
  labels: {
    singular: 'TIL',
    plural: 'TILs',
  },
  typescript: {
    interface: 'Til',
  },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'status', 'publishedAt', 'tags'],
    description:
      'Small things learned, written down fast. A few paragraphs and a code block. If it needs editing, it is an article.',
  },
  access: {
    // Drafts stay private over the REST/GraphQL API; frontend queries filter on status too.
    read: ({ req }) => (req.user ? true : { status: { equals: 'published' } }),
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      admin: {
        description: 'Usually "How to …". Write it as the thing you would search for next time.',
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
        description: 'Generated from the title when left empty.',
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
      defaultValue: 'draft',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Published', value: 'published' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'publishedAt',
      type: 'date',
      index: true,
      admin: {
        position: 'sidebar',
        date: {
          pickerAppearance: 'dayAndTime',
        },
        description: 'Set automatically the first time this is published.',
      },
      hooks: {
        beforeChange: [
          ({ siblingData, value }) => {
            if (siblingData.status === 'published' && !value) {
              return new Date()
            }
            return value
          },
        ],
      },
    },
    {
      name: 'tags',
      type: 'text',
      hasMany: true,
      admin: {
        position: 'sidebar',
        description: 'Lowercase, short: linux, git, css…',
      },
      hooks: {
        beforeValidate: [
          ({ value }) => {
            if (!Array.isArray(value)) return value
            const cleaned = value
              .map((tag) => (typeof tag === 'string' ? tag.trim().toLowerCase() : tag))
              .filter(Boolean)
            return Array.from(new Set(cleaned))
          },
        ],
      },
    },
    {
      name: 'content',
      type: 'richText',
      required: true,
      editor: lexicalEditor({
        features: ({ defaultFeatures }) => [
          ...defaultFeatures,
          FixedToolbarFeature(),
          BlocksFeature({
            blocks: [Code],
          }),
        ],
      }),
    },
    {
      name: 'source',
      label: 'Learned from',
      type: 'group',
      admin: {
        description: 'Credit where you picked this up. Shown at the end of the post.',
      },
      fields: [
        {
          name: 'url',
          type: 'text',
          validate: (value: string | null | undefined) => {
            if (!value) return true
            return /^https?:\/\/\S+$/i.test(value) || 'Must be a full http(s) URL'
          },
        },
        {
          name: 'label',
          type: 'text',
          admin: {
            description: 'Optional, e.g. "a toot by @someone". Falls back to the domain.',
          },
        },
      ],
    },
  ],
  hooks: {
    afterChange: [
      ({ doc, previousDoc }) => {
        revalidateTil(doc?.slug, previousDoc?.slug)
      },
    ],
    afterDelete: [
      ({ doc }) => {
        revalidateTil(doc?.slug)
      },
    ],
  },
}
