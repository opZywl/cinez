/**
 * object-fit: cover da imagem na tela do cinema.
 * PosterHorizontal do Ingresso costuma ser 4:1; a tela ~2.39:1 — precisa
 * encaixar pela altura e recortar as laterais (não esticar o UV no Y).
 */
export function coverUV(u: number, v: number, imageAspect: number, screenAspect: number, faceBias = 0) {
  if (imageAspect > screenAspect) {
    const scale = screenAspect / imageAspect
    return { u: u * scale + (1 - scale) * 0.5, v }
  }
  const scale = imageAspect / screenAspect
  const pad = (1 - scale) * 0.5
  const bias = imageAspect < 1 && faceBias ? Math.min(Math.max(pad - faceBias, 0), 1 - scale) : pad
  return { u, v: v * scale + bias }
}
