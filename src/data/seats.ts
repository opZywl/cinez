import type { SeatKind } from '../three/layout'

export interface SeatKindInfo {
  label: string
  legend: string
  color: string
  title?: string
  description?: string
}

export const SEAT_KINDS: Record<SeatKind, SeatKindInfo> = {
  comum: { label: '', legend: 'Livre', color: '#dc2a13' },
  casal: { label: 'Namoradeira', legend: 'Namoradeira · 1 ingresso por pessoa', color: '#cf3f86' },
  vip: { label: 'Poltrona VIP', legend: 'VIP', color: '#a9741a' },
  movimento: { label: 'Simulador de movimento', legend: 'Simulador de movimento', color: '#7a52e6' },
  duplo: {
    label: 'Assento duplo',
    legend: 'Duplo · 2 pessoas, 1 ingresso',
    color: '#b3591c',
    title: 'Assento duplo',
    description: 'Este assento acomoda até duas pessoas com apenas um ingresso.',
  },
  cadeirante: {
    label: 'Espaço para cadeirante',
    legend: 'Cadeirante',
    color: '#2a6fdb',
    title: 'Espaço para cadeirante',
    description: 'Este é um espaço para cadeira de rodas. Não é um assento físico.',
  },
  acompanhante: {
    label: 'Acompanhante de cadeirante',
    legend: 'Acompanhante',
    color: '#3a86d4',
    title: 'Assento para acompanhante',
    description: 'Este assento é preferencial para quem acompanha uma pessoa em cadeira de rodas.',
  },
  obeso: {
    label: 'Assento para pessoa obesa',
    legend: 'Pessoa obesa',
    color: '#1b877c',
    title: 'Assento para pessoa obesa',
    description: 'Este assento é mais largo e preferencial para pessoas obesas.',
  },
  mobilidade: {
    label: 'Mobilidade reduzida',
    legend: 'Mobilidade reduzida',
    color: '#1b877c',
    title: 'Assento para mobilidade reduzida',
    description: 'Este assento é preferencial para pessoas com mobilidade reduzida.',
  },
}

export function seatKindLabel(seat: { kind: SeatKind; note?: string }) {
  if (seat.kind === 'comum') return ''
  if (seat.kind === 'duplo' && seat.note) return seat.note
  return SEAT_KINDS[seat.kind].label
}

export const needsConfirmation = (kind: SeatKind) => !!SEAT_KINDS[kind].description
