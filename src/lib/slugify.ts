/**
 * Like `slugify`, but keeps a trailing hyphen so "how-to-" can still become
 * "how-to-x" while someone is typing in the admin slug field.
 */
export function slugifyLoose(value: string) {
  return value
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-/, '')
}

/** "How to: undo a `git push`" → "how-to-undo-a-git-push". Used by the admin field and the save hook. */
export function slugify(value: string) {
  return slugifyLoose(value.trim()).replace(/-$/, '')
}
