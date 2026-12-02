'use client'

import { Highlight } from 'prism-react-renderer'
import { quietTheme } from '@/blocks/Code/Component.client'
import type { CodeSnippet } from '../_lib/til'

/**
 * A read-only peek at a note's first code block. Long lines fade out at the
 * right edge instead of wrapping, so every card's teaser keeps the same shape.
 */
export function CodeTeaser({ code, language, filename, truncated }: CodeSnippet) {
  return (
    <div className="overflow-hidden rounded-lg border border-border/70 bg-background/60 transition-colors duration-200 group-hover:border-border">
      <div className="flex items-center gap-2 border-b border-border/60 px-3 py-1.5">
        <span className="flex gap-1" aria-hidden>
          <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/25" />
          <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/25" />
          <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/25" />
        </span>
        <span className="truncate font-mono text-[11px] text-muted-foreground">
          {filename ?? language ?? 'snippet'}
        </span>
      </div>

      <Highlight theme={quietTheme} code={code} language={language ?? 'markup'}>
        {({ className, style, tokens, getLineProps, getTokenProps }) => (
          <pre
            className={`${className} overflow-hidden whitespace-pre px-3 py-2.5 font-mono text-[0.71875rem] leading-[1.65] [mask-image:linear-gradient(to_right,black_82%,transparent)] [tab-size:2]`}
            style={style}
          >
            {tokens.map((line, i) => (
              <span key={i} {...getLineProps({ line })} className="block">
                {line.map((token, key) => (
                  <span key={key} {...getTokenProps({ token })} />
                ))}
                {line.length === 1 && line[0].empty ? ' ' : null}
              </span>
            ))}
            {truncated && (
              <span aria-hidden className="block text-muted-foreground/50">
                ⋯
              </span>
            )}
          </pre>
        )}
      </Highlight>
    </div>
  )
}
