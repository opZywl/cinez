export type SnackStep = 'menu' | 'counter' | 'skip'

// A API só diz se o cinema tem bomboniere. Sem cardápio, o cinema real não ganha preço inventado.
export function snackStep(real: boolean, bomboniere?: boolean): SnackStep {
  if (!real) return 'menu'
  if (bomboniere === false) return 'skip'
  return 'counter'
}
