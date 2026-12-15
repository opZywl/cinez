export type SnackStep = 'menu' | 'counter' | 'skip'

export function snackStep(real: boolean, bomboniere?: boolean): SnackStep {
  if (!real) return 'menu'
  if (bomboniere === false) return 'skip'
  return 'counter'
}
