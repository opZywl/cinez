import type { Session } from '../data/catalog'
import { isIngressoSession } from '../data/ingresso'
import { cinemaById } from '../data/program'
import { snackStep } from './snacks'

export const STEPS = [
  { slug: 'assentos', label: 'Poltronas' },
  { slug: 'bomboniere', label: 'Bomboniere' },
  { slug: 'pagamento', label: 'Pagamento' },
] as const

export type StepSlug = (typeof STEPS)[number]['slug']

export function checkoutSteps(session: Pick<Session, 'id' | 'cinemaId' | 'bomboniere'>) {
  const hide = snackStep(isIngressoSession(session.id), session.bomboniere ?? cinemaById(session.cinemaId)?.bomboniere) === 'skip'
  return hide ? STEPS.filter((step) => step.slug !== 'bomboniere') : [...STEPS]
}
