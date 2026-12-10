import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchArtworks, isAbortError, searchArtworks } from '../api/artic'
import type { ArtworkWithImage } from '../types'
import { ArtworkCard } from './ArtworkCard'
import { CardSkeleton } from './CardSkeleton'
import { SearchBar } from './SearchBar'

const PAGE_SIZE = 12
const MORE_SKELETONS = 4
const SEARCH_DELAY_MS = 400

export function Gallery() {
  const [items, setItems] = useState<ArtworkWithImage[]>([])
  const [iiifUrl, setIiifUrl] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(Infinity)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryKey, setRetryKey] = useState(0)
  const [failedImages, setFailedImages] = useState(0)
  const controllerRef = useRef<AbortController | null>(null)

  // `query` is what the input holds; `activeQuery` is what the gallery shows.
  // Typing applies the query after a pause; Enter and "Clear" apply it at once.
  const [query, setQuery] = useState('')
  const [activeQuery, setActiveQuery] = useState('')
  const searchTimerRef = useRef<number | undefined>(undefined)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const loadPage = useCallback(async (nextPage: number, searchQuery: string) => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    setLoading(true)
    setError(null)
    try {
      const result = searchQuery
        ? await searchArtworks(searchQuery, nextPage, PAGE_SIZE, controller.signal)
        : await fetchArtworks(nextPage, PAGE_SIZE, controller.signal)
      setItems((current) => {
        const seen = new Set(current.map((item) => item.id))
        return [...current, ...result.items.filter((item) => !seen.has(item.id))]
      })
      setIiifUrl(result.iiifUrl)
      setTotalPages(result.totalPages)
      setTotal(result.total)
      setPage(nextPage)
    } catch (err) {
      if (isAbortError(err)) return
      setError('The artworks could not be loaded. Please check your connection and try again.')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadPage(1, '')
    return () => {
      controllerRef.current?.abort()
      window.clearTimeout(searchTimerRef.current)
    }
  }, [loadPage])

  /** Shows the results for `nextQuery` from page 1, unless they are already shown. */
  function applyQuery(nextQuery: string) {
    window.clearTimeout(searchTimerRef.current)
    if (nextQuery === activeQuery && !error) return
    setActiveQuery(nextQuery)
    setItems([])
    setPage(0)
    setTotalPages(Infinity)
    setTotal(0)
    setFailedImages(0)
    void loadPage(1, nextQuery)
  }

  function changeQuery(value: string) {
    setQuery(value)
    window.clearTimeout(searchTimerRef.current)
    const nextQuery = value.trim()
    if (nextQuery === activeQuery) return
    searchTimerRef.current = window.setTimeout(() => applyQuery(nextQuery), SEARCH_DELAY_MS)
  }

  function clearSearch() {
    setQuery('')
    applyQuery('')
    // The button that was pressed may disappear, so keep focus in a sensible place.
    searchInputRef.current?.focus()
  }

  const handleImageError = useCallback(() => setFailedImages((count) => count + 1), [])

  function retryImages() {
    setFailedImages(0)
    setRetryKey((key) => key + 1)
  }

  const hasMore = page < totalPages
  const isInitialLoad = loading && items.length === 0

  const noResults = Boolean(activeQuery) && !loading && !error && items.length === 0 && !hasMore

  let status = ''
  if (error) status = error
  else if (loading && activeQuery) status = isInitialLoad ? 'Searching…' : 'Loading more results…'
  else if (loading) status = isInitialLoad ? 'Loading artworks…' : 'Loading more artworks…'
  else if (noResults) status = `No artworks match “${activeQuery}”.`
  else if (activeQuery)
    status = `Showing ${items.length} of ${total.toLocaleString('en-US')} results for “${activeQuery}”.`
  else status = `Showing ${items.length} artworks.`

  return (
    <main id="main" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-8 focus:outline-none sm:px-6 lg:px-8">
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>

      <div className="mb-8">
        <SearchBar
          inputRef={searchInputRef}
          value={query}
          onChange={changeQuery}
          onSubmit={() => applyQuery(query.trim())}
          onClear={clearSearch}
        />
        {activeQuery && !error && !noResults && (
          <p aria-hidden="true" className="mt-3 text-center text-sm text-stone-700 dark:text-stone-300">
            {status}
          </p>
        )}
      </div>

      {noResults && (
        <div className="mb-8 rounded-xl border border-stone-200 bg-white p-8 text-center dark:border-stone-700 dark:bg-stone-800">
          <p className="text-lg text-stone-900 dark:text-stone-50">
            No artworks match &ldquo;{activeQuery}&rdquo;.
          </p>
          <p className="mt-1 text-sm text-stone-700 dark:text-stone-300">Try another title or artist name.</p>
          <button
            type="button"
            onClick={clearSearch}
            className="mt-4 rounded-full bg-stone-900 px-5 py-2 text-sm font-medium text-white hover:bg-stone-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-600 dark:bg-amber-200 dark:text-stone-900 dark:hover:bg-amber-100 dark:focus-visible:outline-amber-400"
          >
            Clear search
          </button>
        </div>
      )}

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
            onClick={() => void loadPage(page + 1, activeQuery)}
            className="mt-3 rounded-full bg-red-800 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:bg-red-200 dark:text-red-950 dark:hover:bg-red-100"
          >
            Try again
          </button>
        </div>
      )}

      {!error && page > 0 && hasMore && (
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => void loadPage(page + 1, activeQuery)}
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
