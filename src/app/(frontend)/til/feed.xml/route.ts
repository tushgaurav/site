import RSS from 'rss'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { coverOf, getPublishedTils, sourceOf } from '../_lib/til'
import { SITE_URL, escapeHtml, tilToFeedHtml } from '../_lib/feed-html'

export async function GET() {
  const tils = await getPublishedTils()

  const feed = new RSS({
    title: 'TIL · Tushar Gaurav',
    description: 'Today I Learned: short notes on fixes, commands, and small discoveries.',
    generator: 'Payload CMS',
    feed_url: `${SITE_URL}/til/feed.xml`,
    site_url: `${SITE_URL}/til`,
    managingEditor: 'iamtushgaurav@gmail.com (Tushar Gaurav)',
    webMaster: 'iamtushgaurav@gmail.com (Tushar Gaurav)',
    copyright: `Copyright ${new Date().getFullYear()}, Tushar Gaurav`,
    language: 'en-US',
    pubDate: tils[0]?.publishedAt ?? new Date().toISOString(),
    ttl: 60,
  })

  for (const til of tils.slice(0, 30)) {
    const url = `${SITE_URL}/til/${til.slug}`
    const source = sourceOf(til)

    const cover = coverOf(til)

    let html = tilToFeedHtml(til.content as unknown as SerializedEditorState)

    if (cover) {
      const src = cover.url.startsWith('/') ? `${SITE_URL}${cover.url}` : cover.url
      html = `<p><img src="${escapeHtml(src)}" alt="${escapeHtml(cover.alt)}" /></p>${html}`
    }

    if (source) {
      html += `<p><em>Learned from <a href="${escapeHtml(source.url)}">${escapeHtml(source.label)}</a>.</em></p>`
    }

    feed.item({
      title: til.title,
      description: html,
      url,
      guid: url,
      categories: til.tags ?? [],
      author: 'Tushar Gaurav',
      date: til.publishedAt!,
    })
  }

  return new Response(feed.xml(), {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
    },
  })
}
