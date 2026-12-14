// Uma escolha explícita prevalece sobre a economia de dados do navegador.
export function prefersMap() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  try {
    const saved = sessionStorage.getItem('cinez-view')
    if (saved) return saved === 'map'
  } catch { /* O navegador pode restringir o armazenamento. */ }
  return !!connection?.saveData
}

export function rememberView(flat: boolean) {
  try {
    sessionStorage.setItem('cinez-view', flat ? 'map' : '3d')
  } catch { /* A escolha ainda vale para a sala aberta. */ }
}
