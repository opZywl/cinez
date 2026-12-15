export interface Point {
  x: number
  y: number
}

export function frameBox(points: Point[]) {
  const xs = points.map((point) => point.x)
  const ys = points.map((point) => point.y)
  const left = Math.min(...xs)
  const top = Math.min(...ys)
  const width = Math.max(...xs) - left
  const height = Math.max(...ys) - top
  const clip = `polygon(${points.map((point) => `${point.x - left}px ${point.y - top}px`).join(', ')})`
  return { left, top, width, height, clip }
}

export function frameUsable(points: Point[], viewW: number, viewH: number) {
  if (points.length !== 4) return false
  const box = frameBox(points)
  if (box.width < 80 || box.height < 40) return false
  return points.some((point) => point.x > 0 && point.x < viewW && point.y > 0 && point.y < viewH)
}
