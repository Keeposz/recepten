/** De breedtes waarin elke foto klaarstaat. */
export const THUMBNAIL_WIDTHS = [160, 750, 1440]

export function imageUrl(filename: string | null | undefined): string | null {
  if (!filename) return null
  return `/api/images/${encodeURIComponent(filename)}`
}
