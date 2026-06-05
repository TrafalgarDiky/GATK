const BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') ?? ''

export function getImageUrl(gambarUrl) {
  if (!gambarUrl) return null
  return `${BASE}/uploads/${gambarUrl}`
}
