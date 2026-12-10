import DOMPurify from 'dompurify'
import { useEffect, useId, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { artworkPageUrl, imageUrl } from '../api/artic'
import type { ArtworkWithImage } from '../types'
import { ExternalLink } from './ExternalLink'
import { ImageModal } from './ImageModal'
import { Value } from './Value'

interface ArtworkCardProps {
  artwork: ArtworkWithImage
  iiifUrl: string
  /** Bumped by the gallery's "Retry images" button. */
  retryKey?: number
  /** Called when the full-size image fails to load. */
  onImageError?: () => void
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-line text-stone-800 dark:text-stone-200">{children}</dd>
    </div>
  )
}

const buttonClass =
  'inline-flex items-center gap-1 rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-stone-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-600 dark:bg-amber-200 dark:text-stone-900 dark:hover:bg-amber-100 dark:focus-visible:outline-amber-400'

interface CardImageProps {
  artwork: ArtworkWithImage
  iiifUrl: string
  alt: string
  title: string
  retryKey: number
  onError?: () => void
  onEnlarge: () => void
}

function CardImage({ artwork, iiifUrl, alt, title, retryKey, onError, onEnlarge }: CardImageProps) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  // A changed query string makes the browser request the image again instead of reusing the failure.
  const src = imageUrl(iiifUrl, artwork.image_id) + (retryKey > 0 ? `?r=${retryKey}` : '')

  return (
    <div className="relative h-64 shrink-0 bg-stone-200 dark:bg-stone-700">
      {!loaded && !failed && (
        <div aria-hidden="true" className="absolute inset-0 animate-pulse bg-stone-300 dark:bg-stone-600" />
      )}
      {failed ? (
        // The API ships a tiny blurred preview (lqip); show it when the full image can't load.
        <div className="relative h-full overflow-hidden">
          {artwork.thumbnail?.lqip && (
            <img src={artwork.thumbnail.lqip} alt={alt} className="h-full w-full scale-110 object-cover blur-md" />
          )}
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-linear-to-t from-black/80 to-transparent px-3 pt-10 pb-3">
            <span className="text-xs font-medium text-white">Preview only</span>
            <ExternalLink href={artworkPageUrl(artwork.id)} label={`View ${title} on artic.edu`}>
              View on artic.edu
            </ExternalLink>
          </div>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => {
            setFailed(true)
            onError?.()
          }}
          className={`h-full w-full object-cover transition-opacity duration-500 motion-reduce:transition-none ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
      {!failed && (
        <button
          type="button"
          aria-label={`Enlarge image of ${title}`}
          aria-haspopup="dialog"
          onClick={(event) => {
            // Open the modal without flipping the card.
            event.stopPropagation()
            onEnlarge()
          }}
          className="absolute top-2 right-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
          </svg>
        </button>
      )}
    </div>
  )
}

const faceClass =
  'absolute inset-0 flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-md backface-hidden dark:border-stone-700 dark:bg-stone-800'

export function ArtworkCard({ artwork, iiifUrl, retryKey = 0, onImageError }: ArtworkCardProps) {
  const [flipped, setFlipped] = useState(false)
  const [zoomOpen, setZoomOpen] = useState(false)
  const frontButtonRef = useRef<HTMLButtonElement>(null)
  const backButtonRef = useRef<HTMLButtonElement>(null)
  const hasFlipped = useRef(false)
  const id = useId()
  const frontId = `${id}-front`
  const backId = `${id}-back`
  const titleId = `${id}-title`

  const title = artwork.title?.trim() || 'Untitled'
  const alt = artwork.thumbnail?.alt_text?.trim() || `Artwork: ${title}`

  const descriptionHtml = useMemo(
    () => (artwork.description ? DOMPurify.sanitize(artwork.description) : ''),
    [artwork.description],
  )

  // After a flip, move focus to the control on the side that is now visible.
  useEffect(() => {
    if (!hasFlipped.current) return
    ;(flipped ? backButtonRef : frontButtonRef).current?.focus({ preventScroll: true })
  }, [flipped])

  function toggle() {
    hasFlipped.current = true
    setFlipped((value) => !value)
  }

  function handleCardClick(event: MouseEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement
    // Let links in the description work, and don't flip while the user selects text.
    if (target.closest('a')) return
    if (!target.closest('button') && window.getSelection()?.toString()) return
    toggle()
  }

  const details = (
    <>
      <Field label="Date">
        <Value>{artwork.date_display}</Value>
      </Field>
      <Field label="Artist">
        <Value>{artwork.artist_display}</Value>
      </Field>
      <Field label="Place of origin">
        <Value>{artwork.place_of_origin}</Value>
      </Field>
    </>
  )

  return (
    <li className="h-[38rem] perspective-distant">
      <article aria-labelledby={titleId} className="h-full">
        {/* Clicking the card flips it; the buttons on each face do the same for keyboard users. */}
        <div
          onClick={handleCardClick}
          className={`relative h-full cursor-pointer transition-transform duration-700 ease-in-out transform-3d motion-reduce:transition-none ${flipped ? 'rotate-y-180' : ''}`}
        >
          {/* Front */}
          <div id={frontId} className={faceClass} inert={flipped} aria-hidden={flipped}>
            {/* Keyed by retryKey so "Retry images" remounts it with fresh load state. */}
            <CardImage
              key={retryKey}
              artwork={artwork}
              iiifUrl={iiifUrl}
              alt={alt}
              title={title}
              retryKey={retryKey}
              onError={onImageError}
              onEnlarge={() => setZoomOpen(true)}
            />
            <div className="flex min-h-0 flex-1 flex-col p-5">
              <dl className="min-h-0 flex-1 space-y-2 overflow-y-auto text-sm">
                <Field label="Title">
                  <h2 id={titleId} className="font-serif text-xl font-semibold leading-snug text-stone-900 dark:text-stone-50">
                    {title}
                  </h2>
                </Field>
                {details}
                <Field label="Summary">
                  <Value>{artwork.short_description}</Value>
                </Field>
              </dl>
              <div className="mt-4">
                <button
                  ref={frontButtonRef}
                  type="button"
                  aria-controls={backId}
                  aria-label={`Show details for ${title}`}
                  className={buttonClass}
                >
                  Show details <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </div>

          {/* Back */}
          <div id={backId} className={`${faceClass} rotate-y-180`} inert={!flipped} aria-hidden={!flipped}>
            <div className="flex min-h-0 flex-1 flex-col p-5">
              <dl className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 text-sm" tabIndex={0} aria-label={`Details for ${title}`}>
                <Field label="Title">
                  <span className="font-serif text-xl font-semibold leading-snug text-stone-900 dark:text-stone-50">{title}</span>
                </Field>
                {details}
                <Field label="Description">
                  {descriptionHtml ? (
                    <div className="artwork-description whitespace-normal" dangerouslySetInnerHTML={{ __html: descriptionHtml }} />
                  ) : (
                    <Value>{null}</Value>
                  )}
                </Field>
              </dl>
              <div className="mt-4">
                <button
                  ref={backButtonRef}
                  type="button"
                  aria-controls={frontId}
                  aria-label={`Back to image of ${title}`}
                  className={buttonClass}
                >
                  <span aria-hidden="true">←</span> Back to image
                </button>
              </div>
            </div>
          </div>
        </div>
        {/* Outside the flipping element, so clicks in the modal don't flip the card. */}
        <ImageModal
          artwork={artwork}
          iiifUrl={iiifUrl}
          title={title}
          alt={alt}
          retryKey={retryKey}
          open={zoomOpen}
          onClose={() => setZoomOpen(false)}
        />
      </article>
    </li>
  )
}
