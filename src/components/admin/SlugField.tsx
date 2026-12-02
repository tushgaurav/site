'use client'

import { useEffect, useState, type ChangeEvent, type CSSProperties, type ReactNode } from 'react'
import type { TextFieldClientComponent } from 'payload'
import { TextInput, useField, useFormFields } from '@payloadcms/ui'
import { slugify, slugifyLoose } from '@/lib/slugify'

const linkButton: CSSProperties = {
  background: 'none',
  border: 0,
  padding: 0,
  color: 'var(--theme-text)',
  font: 'inherit',
  textDecoration: 'underline',
  textUnderlineOffset: '2px',
  cursor: 'pointer',
}

/**
 * Fills the slug from the title as you type it. Typing in the slug field
 * takes over and stops the syncing; "Use title" hands it back.
 *
 * Published notes never follow the title on their own, so renaming one
 * doesn't quietly change a URL that may already be shared.
 */
export const SlugField: TextFieldClientComponent = ({ field, path: pathFromProps, readOnly }) => {
  const path = pathFromProps ?? field.name
  const { value, initialValue, setValue, showError } = useField<string>({ path })
  const title = useFormFields(([fields]) => fields.title?.value) as string | undefined
  const isPublished = useFormFields(([fields]) => fields.status?.initialValue === 'published')

  const titleSlug = slugify(title ?? '')
  const slug = value ?? ''

  const [following, setFollowing] = useState(() => !slug || slug === titleSlug)
  // Re-checked every render so syncing also stops the moment a note is first published.
  const syncing = following && !isPublished && !readOnly

  useEffect(() => {
    if (syncing && titleSlug !== slug) setValue(titleSlug)
  }, [syncing, titleSlug, slug, setValue])

  const preview = slugify(slug) || titleSlug
  const breaksLinks = isPublished && Boolean(initialValue) && slugify(slug) !== initialValue

  let status: ReactNode = null
  if (syncing) {
    status = 'Follows the title. Type here to set your own.'
  } else if (breaksLinks) {
    status = (
      <span style={{ color: 'var(--theme-warning-500)' }}>
        Published at /til/{initialValue}. Changing it breaks existing links.
      </span>
    )
  }

  const canUseTitle = !syncing && !readOnly && Boolean(titleSlug) && slugify(slug) !== titleSlug

  return (
    <TextInput
      path={path}
      label={field.label || 'Slug'}
      required={field.required}
      readOnly={readOnly}
      showError={showError}
      value={slug}
      placeholder={titleSlug || 'generated-from-the-title'}
      onChange={(event: ChangeEvent<HTMLInputElement>) => {
        setFollowing(false)
        setValue(slugifyLoose(event.target.value))
      }}
      Description={
        <div
          className="field-description"
          style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}
        >
          <code style={{ wordBreak: 'break-all' }}>/til/{preview || '…'}</code>
          {(status || canUseTitle) && (
            <span>
              {status}
              {canUseTitle && (
                <>
                  {status && ' '}
                  <button
                    type="button"
                    style={linkButton}
                    onClick={() => {
                      setValue(titleSlug)
                      setFollowing(true)
                    }}
                  >
                    Use title
                  </button>
                </>
              )}
            </span>
          )}
        </div>
      }
    />
  )
}
