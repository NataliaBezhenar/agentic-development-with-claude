export interface Thumbnail {
  lqip: string | null
  width: number | null
  height: number | null
  alt_text: string | null
}

export interface Artwork {
  id: number
  title: string | null
  date_display: string | null
  artist_display: string | null
  place_of_origin: string | null
  short_description: string | null
  description: string | null
  image_id: string | null
  thumbnail: Thumbnail | null
}

export interface ArtworksResponse<T = Artwork> {
  data: T[]
  pagination: {
    total: number
    limit: number
    offset: number
    total_pages: number
    current_page: number
  }
  config: {
    iiif_url: string
    website_url: string
  }
}

/** An artwork that is known to have an image. */
export type ArtworkWithImage = Artwork & { image_id: string }

export type CollageItem = Pick<Artwork, 'id' | 'title' | 'thumbnail'> & { image_id: string }

export type Theme = 'light' | 'dark'
