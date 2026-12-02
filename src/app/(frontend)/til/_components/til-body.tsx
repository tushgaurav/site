import type { ElementType } from 'react'
import {
  RichText as RichTextConverter,
  type JSXConverters,
  type JSXConvertersFunction,
} from '@payloadcms/richtext-lexical/react'
import type { DefaultNodeTypes, SerializedHeadingNode } from '@payloadcms/richtext-lexical'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { jsxConverter } from '@/components/richtext/converters'
import { cn } from '@/lib/utils'

// Article headings are sized for long-form pages. A TIL is a few paragraphs,
// so headings step down to stay subordinate to the note's own title.
const HEADING_SIZES: Record<string, string> = {
  h1: 'text-xl sm:text-2xl',
  h2: 'text-lg sm:text-xl',
  h3: 'text-base sm:text-lg',
}

const compactHeadings: JSXConverters<SerializedHeadingNode> = {
  heading: ({ node, nodesToJSX }) => {
    const Tag = node.tag as ElementType
    return (
      <Tag
        className={cn(
          'mt-8 mb-3 font-semibold tracking-tight text-foreground first:mt-0',
          HEADING_SIZES[node.tag] ?? 'text-base',
        )}
      >
        {nodesToJSX({ nodes: node.children })}
      </Tag>
    )
  },
}

const tilConverters: JSXConvertersFunction<DefaultNodeTypes> = (args) => ({
  ...jsxConverter(args),
  ...compactHeadings,
})

export function TilBody({ data, className }: { data: SerializedEditorState; className?: string }) {
  return (
    <div
      className={cn(
        'prose prose-neutral dark:prose-invert max-w-none',
        'prose-p:leading-relaxed prose-a:underline-offset-4 prose-a:decoration-foreground/30 hover:prose-a:decoration-foreground',
        // Paragraph converter adds mb-6 everywhere; the last one shouldn't push the footer away.
        '[&>*:last-child]:mb-0 [&_figure:last-child]:mb-0',
        className,
      )}
    >
      <RichTextConverter data={data} converters={tilConverters} disableContainer />
    </div>
  )
}
