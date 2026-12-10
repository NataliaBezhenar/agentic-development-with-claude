import { useEffect, useState } from 'react'
import { artworkPageUrl, fetchCollage, imageUrl, isAbortError, type CollageData } from '../api/artic'
import { ExternalLink } from './ExternalLink'
import { ThemeToggle } from './ThemeToggle'

/** Grid placement for the five collage tiles on medium screens and up. */
const TILE_CLASSES = [
  'col-span-2 row-span-2',
  'col-span-1 row-span-1',
  'col-span-1 row-span-1',
  'col-span-1 row-span-1',
  'col-span-1 row-span-1',
]

interface CollageTileProps {
  id: number
  src: string
  preview: string | null
  alt: string
  title: string
  className: string
}

function CollageTile({ id, src, preview, alt, title, className }: CollageTileProps) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  return (
    <div className={`relative overflow-hidden rounded-xl bg-stone-200 dark:bg-stone-800 ${className}`}>
      {!loaded && !failed && <div aria-hidden="true" className="absolute inset-0 animate-pulse bg-stone-300 dark:bg-stone-700" />}
      {failed ? (
        <>
          {preview ? (
            // Tiny blurred preview from the API, used when the full image can't load.
            <img src={preview} alt={alt} className="h-full w-full scale-110 object-cover blur-md" />
          ) : (
            <div className="flex h-full items-center justify-center p-2 text-center text-sm text-stone-700 dark:text-stone-300">
              Image unavailable
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 flex justify-end bg-linear-to-t from-black/70 to-transparent px-3 pt-8 pb-3">
            <ExternalLink href={artworkPageUrl(id)} label={`View ${title} on artic.edu`}>
              View on artic.edu
            </ExternalLink>
          </div>
        </>
      ) : (
        <img
          src={src}
          alt={alt}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover transition-opacity duration-500 motion-reduce:transition-none ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </div>
  )
}

export function Header() {
  const [collage, setCollage] = useState<CollageData | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetchCollage(controller.signal)
      .then(setCollage)
      .catch((error: unknown) => {
        if (!isAbortError(error)) setFailed(true)
      })
    return () => controller.abort()
  }, [])

  return (
    <header className="border-b border-stone-200 bg-stone-50 dark:border-stone-800 dark:bg-stone-900">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl dark:text-stone-50">
              Art Gallery
            </h1>
            <p className="mt-1 text-stone-700 dark:text-stone-300">
              Works from the collection of the Art Institute of Chicago
            </p>
          </div>
          <ThemeToggle />
        </div>

        {!failed && (
          <section aria-label="Featured artworks" className="mt-6">
            <div className="grid h-72 grid-cols-2 grid-rows-2 gap-3 sm:h-80 md:grid-cols-4">
              {collage
                ? collage.items.map((item, index) => (
                    <CollageTile
                      key={item.id}
                      id={item.id}
                      title={item.title || 'Untitled'}
                      src={imageUrl(collage.iiifUrl, item.image_id)}
                      preview={item.thumbnail?.lqip ?? null}
                      alt={item.thumbnail?.alt_text || item.title || 'Artwork from the collection'}
                      className={`${TILE_CLASSES[index] ?? ''} ${index > 2 ? 'hidden md:block' : ''}`}
                    />
                  ))
                : TILE_CLASSES.map((tile, index) => (
                    <div
                      key={index}
                      aria-hidden="true"
                      className={`animate-pulse rounded-xl bg-stone-300 dark:bg-stone-700 ${tile} ${index > 2 ? 'hidden md:block' : ''}`}
                    />
                  ))}
            </div>
          </section>
        )}
      </div>
    </header>
  )
}
