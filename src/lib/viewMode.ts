export function prefersMap() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  try {
    const saved = sessionStorage.getItem('cinez-view')
    if (saved) return saved === 'map'
  } catch {}
  return !!connection?.saveData
}

export function rememberView(flat: boolean) {
  try {
    sessionStorage.setItem('cinez-view', flat ? 'map' : '3d')
  } catch {}
}
