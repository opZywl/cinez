const FACE_BIAS = 0.24

export function coverUV(u: number, v: number, imageAspect: number, screenAspect: number, faceBias = 0) {
  if (imageAspect > screenAspect) {
    const scale = screenAspect / imageAspect
    return { u: u * scale + (1 - scale) * 0.5, v }
  }
  const scale = imageAspect / screenAspect
  const pad = (1 - scale) * 0.5
  const base = imageAspect < 1 ? Math.min(pad + faceBias, 1 - scale) : pad
  return { u, v: v * scale + base }
}

export function coverFrame(imageAspect: number, screenAspect: number) {
  const low = coverUV(0, 0, imageAspect, screenAspect, FACE_BIAS)
  const high = coverUV(1, 1, imageAspect, screenAspect, FACE_BIAS)
  return { u: low.u, v: low.v, width: high.u - low.u, height: high.v - low.v }
}
