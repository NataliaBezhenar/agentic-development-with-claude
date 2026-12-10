import { useEffect, useId, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import { artworkPageUrl, imageUrl } from '../api/artic'
import type { ArtworkWithImage } from '../types'
import { ExternalLink } from './ExternalLink'
import { Value } from './Value'

interface ImageModalProps {
  artwork: ArtworkWithImage
  iiifUrl: string
  title: string
  alt: string
  /** Same cache-busting key the card uses after "Retry images". */
  retryKey: number
  open: boolean
  onClose: () => void
}

/**
 * Larger IIIF size for the modal. The image server refuses it for some works
 * (403), so the card's 843px is the fallback.
 */
const LARGE_WIDTH = 1686
const FALLBACK_WIDTH = 843

type ImageProps = Pick<ImageModalProps, 'artwork' | 'iiifUrl' | 'alt' | 'title' | 'retryKey'>

function ModalImage({ artwork, iiifUrl, alt, title, retryKey }: ImageProps) {
  const [width, setWidth] = useState(LARGE_WIDTH)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const src = imageUrl(iiifUrl, artwork.image_id, width) + (retryKey > 0 ? `?r=${retryKey}` : '')

  // With known dimensions the box gets its final size before the image loads:
  // as wide as fits both 85vw and 80vh at the artwork's aspect ratio.
  const { width: w, height: h } = artwork.thumbnail ?? {}
  const sized = Boolean(w && h)
  const boxStyle: CSSProperties | undefined =
    w && h ? { aspectRatio: `${w} / ${h}`, width: `min(85vw, calc(80vh * ${w} / ${h}))` } : undefined

  if (failed) {
    return (
      <div className="flex min-h-48 w-[min(85vw,32rem)] flex-col items-center justify-center gap-3 rounded-lg bg-stone-200 p-6 text-center dark:bg-stone-800">
        <p className="text-sm">The enlarged image couldn’t be loaded.</p>
        <ExternalLink href={artworkPageUrl(artwork.id)} label={`View ${title} on artic.edu`}>
          View on artic.edu
        </ExternalLink>
      </div>
    )
  }

  return (
    <div className="relative mx-auto" style={boxStyle}>
      {!loaded && (
        <div aria-hidden="true" className="absolute inset-0 min-h-48 animate-pulse rounded-lg bg-stone-300 dark:bg-stone-700" />
      )}
      <img
        src={src}
        alt={alt}
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (width !== FALLBACK_WIDTH) setWidth(FALLBACK_WIDTH)
          else setFailed(true)
        }}
        className={
          sized
            ? 'block h-full w-full rounded-lg object-contain'
            : 'mx-auto block h-auto max-h-[80vh] w-auto max-w-full rounded-lg object-contain'
        }
      />
    </div>
  )
}

export function ImageModal({ artwork, iiifUrl, title, alt, retryKey, open, onClose }: ImageModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const pressedOnBackdrop = useRef(false)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  // The dialog has no padding, so a press whose target is the dialog itself is on the backdrop.
  // Both press and release must be there, so dragging out of a text selection doesn't close it.
  function handlePointerDown(event: PointerEvent<HTMLDialogElement>) {
    pressedOnBackdrop.current = event.target === event.currentTarget
  }

  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (pressedOnBackdrop.current && event.target === event.currentTarget) dialogRef.current?.close()
    pressedOnBackdrop.current = false
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      className="m-auto max-h-[95vh] max-w-[95vw] overflow-visible bg-transparent p-0 backdrop:bg-black/70"
    >
      {open && (
        <div className="relative max-h-[95vh] overflow-y-auto rounded-2xl bg-white p-4 text-stone-900 shadow-2xl sm:p-6 dark:bg-stone-900 dark:text-stone-100">
          <button
            type="button"
            autoFocus
            aria-label="Close"
            onClick={() => dialogRef.current?.close()}
            className="absolute top-2 right-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-stone-900 text-white transition-colors hover:bg-stone-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-600 dark:bg-amber-200 dark:text-stone-900 dark:hover:bg-amber-100 dark:focus-visible:outline-amber-400"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          <ModalImage artwork={artwork} iiifUrl={iiifUrl} alt={alt} title={title} retryKey={retryKey} />
          <div className="mt-4 pr-12 text-sm">
            <h2 id={titleId} className="font-serif text-xl font-semibold leading-snug">
              {title}
            </h2>
            <p className="mt-1 whitespace-pre-line text-stone-700 dark:text-stone-300">
              <Value>{artwork.artist_display}</Value>
            </p>
          </div>
        </div>
      )}
    </dialog>
  )
}
