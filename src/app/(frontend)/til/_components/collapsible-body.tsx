'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Height a note is clamped to on the index. */
const COLLAPSED_PX = 300
/**
 * Notes only a little taller than the clamp are shown in full. Hiding two
 * lines behind a "show more" button is worse than just showing them.
 */
const TOLERANCE_PX = 120

type Phase = 'measuring' | 'fits' | 'overflows'

export function CollapsibleBody({ children, label }: { children: ReactNode; label: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<Phase>('measuring')
  const [expanded, setExpanded] = useState(false)
  const regionId = useId()

  useEffect(() => {
    const content = contentRef.current
    if (!content) return

    const measure = () => {
      setPhase(content.offsetHeight > COLLAPSED_PX + TOLERANCE_PX ? 'overflows' : 'fits')
    }

    measure()
    // Code blocks and fonts can settle after hydration and change the height.
    const observer = new ResizeObserver(measure)
    observer.observe(content)
    return () => observer.disconnect()
  }, [])

  const clamped = phase === 'overflows' && !expanded

  const toggle = () => {
    const next = !expanded
    setExpanded(next)

    // Collapsing a long note can leave the reader far below it. Bring its top back into view.
    if (!next) {
      const top = containerRef.current?.closest('article')?.getBoundingClientRect().top ?? 0
      if (top < 0) {
        containerRef.current?.closest('article')?.scrollIntoView({ block: 'start' })
      }
    }
  }

  return (
    <div ref={containerRef}>
      <div
        id={regionId}
        className={cn(
          'relative overflow-hidden',
          clamped && '[mask-image:linear-gradient(to_bottom,black_55%,transparent)]',
        )}
        style={{
          // Before measuring (and without JS) clamp generously, so long notes don't
          // render in full and then jump shorter after hydration.
          maxHeight:
            phase === 'measuring'
              ? COLLAPSED_PX + TOLERANCE_PX
              : clamped
                ? COLLAPSED_PX
                : undefined,
        }}
      >
        <div ref={contentRef}>{children}</div>
      </div>

      {phase === 'overflows' && (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={expanded}
          aria-controls={regionId}
          aria-label={`${expanded ? 'Collapse' : 'Show all of'} “${label}”`}
          className={cn(
            'group/toggle mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-md py-1 font-mono text-xs uppercase tracking-wider text-muted-foreground',
            'transition-[color,transform] duration-150 ease-out hover:text-foreground active:scale-[0.97]',
            'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring',
          )}
        >
          {expanded ? 'Collapse' : 'Show the rest'}
          <ChevronDown
            aria-hidden
            className={cn(
              'h-3.5 w-3.5 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]',
              expanded && 'rotate-180',
            )}
          />
        </button>
      )}
    </div>
  )
}
