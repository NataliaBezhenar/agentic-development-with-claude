import type { Artwork, ArtworksResponse, ArtworkWithImage, CollageItem } from '../types'

// In dev, requests go through the Vite proxy (see vite.config.ts).
const API_BASE = import.meta.env.DEV ? '/api/v1' : 'https://api.artic.edu/api/v1'

const ARTWORK_FIELDS = [
  'id',
  'title',
  'date_display',
  'artist_display',
  'place_of_origin',
  'short_description',
  'description',
  'image_id',
  'thumbnail',
].join(',')

const COLLAGE_FIELDS = ['id', 'title', 'image_id', 'thumbnail'].join(',')

/** Page of the collection used for the header collage. */
const COLLAGE_PAGE = 2
const COLLAGE_SIZE = 5

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  // The API answers 403 to requests with a localhost Referer, and its CORS rules
  // reject the custom AIC-User-Agent header, so send neither.
  const response = await fetch(url, { signal, referrerPolicy: 'no-referrer' })
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`)
  }
  return (await response.json()) as T
}

function hasImage<T extends { image_id: string | null }>(item: T): item is T & { image_id: string } {
  return typeof item.image_id === 'string' && item.image_id.length > 0
}

export interface ArtworksPage {
  items: ArtworkWithImage[]
  iiifUrl: string
  totalPages: number
  /** Number of matching artworks across all pages. */
  total: number
}

export async function fetchArtworks(page: number, limit = 12, signal?: AbortSignal): Promise<ArtworksPage> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    fields: ARTWORK_FIELDS,
  })
  const json = await getJson<ArtworksResponse<Artwork>>(`${API_BASE}/artworks?${params}`, signal)
  return {
    items: json.data.filter(hasImage),
    iiifUrl: json.config.iiif_url,
    totalPages: json.pagination.total_pages,
    total: json.pagination.total,
  }
}

/** The search endpoint can't page past this many results. */
const SEARCH_RESULT_WINDOW = 10_000

/**
 * Finds artworks whose title or artist name matches `query`. Every word must
 * match, and the last one may be partial ("hokus" finds Hokusai). Only
 * artworks with an image are returned.
 */
export async function searchArtworks(
  query: string,
  page: number,
  limit = 12,
  signal?: AbortSignal,
): Promise<ArtworksPage> {
  const match = 'query[bool][must][multi_match]'
  const params = new URLSearchParams([
    [`${match}[query]`, query],
    [`${match}[type]`, 'bool_prefix'],
    [`${match}[operator]`, 'and'],
    [`${match}[fields][]`, 'title'],
    [`${match}[fields][]`, 'artist_title'],
    ['query[bool][filter][exists][field]', 'image_id'],
    ['page', String(page)],
    ['limit', String(limit)],
    ['fields', ARTWORK_FIELDS],
  ])
  const json = await getJson<ArtworksResponse<Artwork>>(`${API_BASE}/artworks/search?${params}`, signal)
  return {
    items: json.data.filter(hasImage),
    iiifUrl: json.config.iiif_url,
    totalPages: Math.min(json.pagination.total_pages, Math.floor(SEARCH_RESULT_WINDOW / limit)),
    total: json.pagination.total,
  }
}

export interface CollageData {
  items: CollageItem[]
  iiifUrl: string
}

export async function fetchCollage(signal?: AbortSignal): Promise<CollageData> {
  const params = new URLSearchParams({
    page: String(COLLAGE_PAGE),
    limit: '20',
    fields: COLLAGE_FIELDS,
  })
  const json = await getJson<ArtworksResponse<Omit<CollageItem, 'image_id'> & { image_id: string | null }>>(
    `${API_BASE}/artworks?${params}`,
    signal,
  )
  return {
    items: json.data.filter(hasImage).slice(0, COLLAGE_SIZE),
    iiifUrl: json.config.iiif_url,
  }
}

/**
 * Builds an IIIF image URL. 843px is the width the AIC docs recommend.
 * The image server blocks images on a localhost page, so in dev the same path
 * goes through the Vite proxy (see vite.config.ts) instead of www.artic.edu.
 */
export function imageUrl(iiifUrl: string, imageId: string, width = 843): string {
  const base = import.meta.env.DEV ? iiifUrl.replace(/^https:\/\/www\.artic\.edu/, '') : iiifUrl
  return `${base}/${imageId}/full/${width},/0/default.jpg`
}

/** The artwork's page on the museum website. */
export function artworkPageUrl(id: number): string {
  return `https://www.artic.edu/artworks/${id}`
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}
