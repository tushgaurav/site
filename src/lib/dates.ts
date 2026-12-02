export const SITE_TIME_ZONE = 'Asia/Kolkata'

/** "5 July 2026", in the site's time zone. Format on the server so it can't drift per reader. */
export function formatLongDate(date: string) {
  return new Date(date).toLocaleDateString('en-GB', {
    timeZone: SITE_TIME_ZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}
