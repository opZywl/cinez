import type { SeatKind } from '../three/layout'

export interface SeatKindInfo {
  label: string
  legend: string
  color: string
  title?: string
  description?: string
}

export const SEAT_KINDS: Record<SeatKind, SeatKindInfo> = {
  comum: { label: '', legend: 'Disponível', color: '#bb2339' },
  casal: { label: 'Namoradeira', legend: 'Namoradeira · 1 ingresso por pessoa', color: '#c4316b' },
  vip: { label: 'Poltrona VIP', legend: 'VIP', color: '#b0532c' },
  movimento: { label: 'Simulador de movimento', legend: 'Simulador de movimento', color: '#6e43d6' },
  duplo: {
    label: 'Assento duplo',
    legend: 'Duplo · 2 pessoas, 1 ingresso',
    color: '#a2651f',
    title: 'Assento duplo',
    description: 'Este assento acomoda até duas pessoas com apenas um ingresso.',
  },
  cadeirante: {
    label: 'Espaço para cadeirante',
    legend: 'Cadeirante',
    color: '#2f6fd6',
    title: 'Espaço para cadeirante',
    description: 'Este é um espaço para cadeira de rodas. Não é um assento físico.',
  },
  acompanhante: {
    label: 'Acompanhante de cadeirante',
    legend: 'Acompanhante',
    color: '#4c92da',
    title: 'Assento para acompanhante',
    description: 'Este assento é preferencial para quem acompanha uma pessoa em cadeira de rodas.',
  },
  obeso: {
    label: 'Assento para pessoa obesa',
    legend: 'Pessoa obesa',
    color: '#2b95a6',
    title: 'Assento para pessoa obesa',
    description: 'Este assento é mais largo e preferencial para pessoas obesas.',
  },
  mobilidade: {
    label: 'Mobilidade reduzida',
    legend: 'Mobilidade reduzida',
    color: '#2b95a6',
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
