import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { cn } from '@/lib/utils'
import type { TilCover } from '../_lib/til'
import { TilBody } from './til-body'

type Neighbour = { slug: string; title: string }

export type TilArticleProps = {
  slug: string
  title: string
  cover?: TilCover | null
  content: SerializedEditorState
  publishedAt: string
  /** Only passed when the note changed meaningfully after publishing. */
  updatedAt?: string | null
  /** Pre-formatted in the site's time zone. */
  publishedLabel: string
  updatedLabel?: string | null
  tags: string[]
  source: { url: string; host: string; label: string } | null
  older: Neighbour | null
  newer: Neighbour | null
}

export function TilArticle({
  slug,
  title,
  cover,
  content,
  publishedAt,
  updatedAt,
  publishedLabel,
  updatedLabel,
  tags,
  source,
  older,
  newer,
}: TilArticleProps) {
  return (
    <article className="mx-auto mt-6 max-w-3xl md:mt-10">
      <Link
        href={`/til#${slug}`}
        className="group inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft
          aria-hidden
          className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:-translate-x-0.5"
        />
        Today I Learned
      </Link>

      <header className="mt-10">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs uppercase tracking-wider text-muted-foreground">
          <time dateTime={publishedAt}>{publishedLabel}</time>
          {updatedAt && updatedLabel && (
            <>
              <span aria-hidden className="text-muted-foreground/40">
                /
              </span>
              <span>
                Updated <time dateTime={updatedAt}>{updatedLabel}</time>
              </span>
            </>
          )}
        </div>
        <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-balance sm:text-4xl">
          {title}
        </h1>
      </header>

      {cover && <Cover {...cover} />}

      <TilBody data={content} className="mt-8 sm:prose-lg" />

      {(source || tags.length > 0) && (
        <footer className="mt-12 flex flex-col gap-5 border-t border-border pt-6">
          {source && (
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-6">
              <span className="w-28 shrink-0 font-mono text-xs uppercase tracking-wider text-muted-foreground">
                Learned from
              </span>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-w-0 items-baseline gap-2 font-medium"
              >
                <span className="truncate underline decoration-foreground/25 underline-offset-4 transition-[text-decoration-color] duration-150 group-hover:decoration-foreground">
                  {source.label}
                </span>
                {source.label !== source.host && (
                  <span className="shrink-0 font-mono text-xs font-normal text-muted-foreground">
                    {source.host}
                  </span>
                )}
                <ArrowUpRight
                  aria-hidden
                  className="h-3.5 w-3.5 shrink-0 self-center text-muted-foreground transition-transform duration-150 ease-out group-hover:-translate-y-px group-hover:translate-x-px"
                />
              </a>
            </div>
          )}

          {tags.length > 0 && (
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-6">
              <span className="w-28 shrink-0 font-mono text-xs uppercase tracking-wider text-muted-foreground">
                Tagged
              </span>
              {/* Same pill as the filters on /til, which is where each one leads. */}
              <ul className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <li key={tag} className="flex">
                    <Link
                      href={`/til?tag=${encodeURIComponent(tag)}`}
                      className={cn(
                        'inline-flex items-center rounded-full border border-border bg-card/50 px-3 py-1 font-mono text-xs text-muted-foreground',
                        'transition-[color,border-color,transform] duration-150 ease-out hover:border-foreground/40 hover:text-foreground active:scale-[0.97]',
                      )}
                    >
                      {tag}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </footer>
      )}

      {(older || newer) && (
        <nav aria-label="More TILs" className="mt-16 grid gap-3 sm:grid-cols-2">
          {older ? (
            <NeighbourLink direction="older" {...older} />
          ) : (
            <span aria-hidden className="hidden sm:block" />
          )}
          {newer && <NeighbourLink direction="newer" {...newer} />}
        </nav>
      )}
    </article>
  )
}

/** The article column is max-w-3xl (48rem), so the image never needs to be wider than that. */
const COVER_SIZES = '(min-width: 48rem) 48rem, 100vw'

/**
 * Keeps the image's own shape so screenshots aren't cropped, but caps very
 * tall ones so the note doesn't start a full screen below the title.
 */
function Cover({ url, alt, width, height }: TilCover) {
  const frame = 'mt-8 overflow-hidden rounded-xl border border-border bg-muted/40'

  if (width && height) {
    return (
      <figure className={frame}>
        <Image
          src={url}
          alt={alt}
          width={width}
          height={height}
          sizes={COVER_SIZES}
          preload
          className="h-auto max-h-[32rem] w-full object-cover"
        />
      </figure>
    )
  }

  return (
    <figure className={cn(frame, 'relative aspect-video')}>
      <Image src={url} alt={alt} fill sizes={COVER_SIZES} preload className="object-cover" />
    </figure>
  )
}

function NeighbourLink({
  direction,
  slug,
  title,
}: Neighbour & { direction: 'older' | 'newer' }) {
  const isNewer = direction === 'newer'
  const Arrow = isNewer ? ArrowRight : ArrowLeft

  return (
    <Link
      href={`/til/${slug}`}
      className={cn(
        'group flex flex-col gap-2 rounded-lg border border-border p-4',
        'transition-[border-color,background-color,transform] duration-150 ease-out hover:border-foreground/30 hover:bg-card active:scale-[0.99]',
        isNewer && 'sm:items-end sm:text-right',
      )}
    >
      <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-muted-foreground">
        {isNewer ? (
          <>
            Newer
            <Arrow
              aria-hidden
              className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-0.5"
            />
          </>
        ) : (
          <>
            <Arrow
              aria-hidden
              className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:-translate-x-0.5"
            />
            Older
          </>
        )}
      </span>
      <span className="font-medium leading-snug text-balance">{title}</span>
    </Link>
  )
}
