import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchArtworks, isAbortError } from '../api/artic'
import type { ArtworkWithImage } from '../types'
import { ArtworkCard } from './ArtworkCard'
import { CardSkeleton } from './CardSkeleton'

const PAGE_SIZE = 12
const MORE_SKELETONS = 4

export function Gallery() {
  const [items, setItems] = useState<ArtworkWithImage[]>([])
  const [iiifUrl, setIiifUrl] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(Infinity)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryKey, setRetryKey] = useState(0)
  const [failedImages, setFailedImages] = useState(0)
  const controllerRef = useRef<AbortController | null>(null)

  const loadPage = useCallback(async (nextPage: number) => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    setLoading(true)
    setError(null)
    try {
      const result = await fetchArtworks(nextPage, PAGE_SIZE, controller.signal)
      setItems((current) => {
        const seen = new Set(current.map((item) => item.id))
        return [...current, ...result.items.filter((item) => !seen.has(item.id))]
      })
      setIiifUrl(result.iiifUrl)
      setTotalPages(result.totalPages)
      setPage(nextPage)
    } catch (err) {
      if (isAbortError(err)) return
      setError('The artworks could not be loaded. Please check your connection and try again.')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadPage(1)
    return () => controllerRef.current?.abort()
  }, [loadPage])

  const handleImageError = useCallback(() => setFailedImages((count) => count + 1), [])

  function retryImages() {
    setFailedImages(0)
    setRetryKey((key) => key + 1)
  }

  const hasMore = page < totalPages
  const isInitialLoad = loading && items.length === 0

  let status = ''
  if (error) status = error
  else if (loading) status = isInitialLoad ? 'Loading artworks…' : 'Loading more artworks…'
  else status = `Showing ${items.length} artworks.`

  return (
    <main id="main" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-8 focus:outline-none sm:px-6 lg:px-8">
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>

      {failedImages > 0 && (
        <div
          role="status"
          className="mb-6 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 sm:flex-row sm:items-center sm:justify-between dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100"
        >
          <p>
            Full-size images are blocked by the image host&apos;s security check. Showing previews.
            <span className="block text-sm opacity-90">
              Use &ldquo;View on artic.edu&rdquo; on a card to see the full image.
            </span>
          </p>
          <button
            type="button"
            onClick={retryImages}
            className="shrink-0 rounded-full bg-amber-900 px-4 py-2 text-sm font-medium text-white hover:bg-amber-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-600 dark:bg-amber-200 dark:text-amber-950 dark:hover:bg-amber-100 dark:focus-visible:outline-amber-400"
          >
            Retry images
          </button>
        </div>
      )}

      <ul
        aria-busy={loading}
        aria-label="Artworks"
        className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        {items.map((artwork) => (
          <ArtworkCard
            key={artwork.id}
            artwork={artwork}
            iiifUrl={iiifUrl}
            retryKey={retryKey}
            onImageError={handleImageError}
          />
        ))}
        {loading &&
          Array.from({ length: isInitialLoad ? PAGE_SIZE : MORE_SKELETONS }, (_, index) => <CardSkeleton key={`skeleton-${index}`} />)}
      </ul>

      {error && (
        <div role="alert" className="mt-8 rounded-xl border border-red-300 bg-red-50 p-4 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void loadPage(page + 1)}
            className="mt-3 rounded-full bg-red-800 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:bg-red-200 dark:text-red-950 dark:hover:bg-red-100"
          >
            Try again
          </button>
        </div>
      )}

      {!error && items.length > 0 && hasMore && (
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => void loadPage(page + 1)}
            disabled={loading}
            className="rounded-full bg-stone-900 px-6 py-3 font-medium text-white transition-colors hover:bg-stone-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-600 disabled:cursor-wait disabled:opacity-60 dark:bg-amber-200 dark:text-stone-900 dark:hover:bg-amber-100 dark:focus-visible:outline-amber-400"
          >
            {loading ? 'Loading…' : 'Load more'}
          </button>
        </div>
      )}
    </main>
  )
}
