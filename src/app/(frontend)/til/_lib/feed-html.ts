import {
  convertLexicalToHTML,
  type HTMLConvertersFunction,
} from '@payloadcms/richtext-lexical/html'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import type { SerializedBlockNode } from '@payloadcms/richtext-lexical'

export const SITE_URL = 'https://www.tushgaurav.com'

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function absolute(href: string) {
  return href.startsWith('/') ? `${SITE_URL}${href}` : href
}

type CodeFields = {
  blockType: 'code'
  code?: string
  language?: string
  filename?: string
}

type LinkFields = {
  linkType?: 'custom' | 'internal'
  url?: string
  doc?: { relationTo?: string; value?: unknown } | null
}

function linkHref(fields: LinkFields) {
  if (fields.linkType === 'internal') {
    const value = fields.doc?.value as { slug?: string } | undefined
    if (!value?.slug) return SITE_URL
    return `${SITE_URL}${fields.doc?.relationTo === 'tils' ? '/til' : '/article'}/${value.slug}`
  }
  return absolute(fields.url ?? '')
}

/**
 * Feed readers get plain, semantic HTML. The stock text converter doesn't
 * escape, which matters a lot for notes full of inline code like `<div>` or `a && b`.
 */
const feedConverters: HTMLConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  text: ({ node }) => {
    const format = (node as { format?: number }).format ?? 0
    let text = escapeHtml((node as { text?: string }).text ?? '')
    if (format & 16) text = `<code>${text}</code>`
    if (format & 1) text = `<strong>${text}</strong>`
    if (format & 2) text = `<em>${text}</em>`
    if (format & 4) text = `<s>${text}</s>`
    if (format & 8) text = `<u>${text}</u>`
    if (format & 32) text = `<sub>${text}</sub>`
    if (format & 64) text = `<sup>${text}</sup>`
    return text
  },
  link: ({ node, nodesToHTML }) => {
    const children = nodesToHTML({ nodes: node.children }).join('')
    return `<a href="${escapeHtml(linkHref(node.fields as LinkFields))}">${children}</a>`
  },
  autolink: ({ node, nodesToHTML }) => {
    const children = nodesToHTML({ nodes: node.children }).join('')
    return `<a href="${escapeHtml(linkHref(node.fields as LinkFields))}">${children}</a>`
  },
  blocks: {
    code: ({ node }: { node: SerializedBlockNode<CodeFields> }) => {
      const { code = '', language, filename } = node.fields ?? {}
      const caption = filename ? `<p><code>${escapeHtml(filename)}</code></p>` : ''
      const lang =
        language && language !== 'other' ? ` class="language-${escapeHtml(language)}"` : ''
      return `${caption}<pre><code${lang}>${escapeHtml(code)}</code></pre>`
    },
  },
})

/** Lexical content as feed-safe HTML. */
export function tilToFeedHtml(content: SerializedEditorState) {
  return convertLexicalToHTML({
    data: content,
    converters: feedConverters,
    disableContainer: true,
    disableIndent: true,
    disableTextAlign: true,
  })
}
