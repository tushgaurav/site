import { cn } from '@/lib/utils'

/**
 * A rating as five dots, filled up to the score. Decorative: whatever shows it
 * also says the score in words, in visible text or an accessible label.
 */
export function RatingDots({
  value,
  size = 'regular',
  className,
}: {
  value: number
  size?: 'regular' | 'small'
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn('inline-flex items-center', size === 'small' ? 'gap-1' : 'gap-1.5', className)}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={cn(
            'rounded-full border',
            size === 'small' ? 'size-1.5' : 'size-3',
            n <= value ? 'border-foreground/80 bg-foreground/80' : 'border-foreground/30',
          )}
        />
      ))}
    </span>
  )
}
