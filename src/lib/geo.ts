export interface LatLng {
  lat: number
  lng: number
}

export function cityPoints<T extends LatLng>(points: T[], radius = 0.8): T[] {
  if (points.length < 3) return points
  const mid = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]
  const lat = mid(points.map((point) => point.lat))
  const lng = mid(points.map((point) => point.lng))
  const near = points.filter((point) => Math.abs(point.lat - lat) <= radius && Math.abs(point.lng - lng) <= radius)
  return near.length ? near : points
}

export function inBrazil(lat: number, lng: number) {
  return lat < -5 && lat > -35 && lng < -32 && lng > -75
}

export function worldPoint(lat: number, lng: number, zoom: number) {
  const scale = 256 * 2 ** zoom
  const x = ((lng + 180) / 360) * scale
  const sine = Math.sin((lat * Math.PI) / 180)
  const y = (0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)) * scale
  return { x, y }
}

export function chooseZoom(points: LatLng[], width: number, height: number, pad = 36) {
  let zoom = 4
  for (let z = 16; z >= 4; z--) {
    const projected = points.map((point) => worldPoint(point.lat, point.lng, z))
    const xs = projected.map((point) => point.x)
    const ys = projected.map((point) => point.y)
    const spanX = Math.max(...xs) - Math.min(...xs)
    const spanY = Math.max(...ys) - Math.min(...ys)
    if (spanX <= width - pad * 2 && spanY <= height - pad * 2) return z
    zoom = z
  }
  return zoom
}
