import type { ComponentProps, ReactNode } from 'react'
import { Minus, Plus } from 'lucide-react'
import { Link } from 'react-router'

const base =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition duration-300 ease-apple disabled:pointer-events-none disabled:opacity-35 active:scale-[0.97]'
const variants = {
  primary: 'bg-fg text-ink hover:bg-white',
  accent: 'gold-button text-ink hover:brightness-110 hover:-translate-y-0.5',
  velvet: 'bg-velvet text-fg hover:bg-velvet-soft',
  ghost: 'border border-fg/20 bg-fg/5 text-fg hover:border-fg/40 hover:bg-fg/10',
  link: 'text-accent hover:underline underline-offset-4',
}
const sizes = { sm: 'h-9 px-4 text-sm', md: 'min-h-11 px-6 text-sm', lg: 'min-h-12 px-7 text-[0.95rem]' }

type Style = { variant?: keyof typeof variants; size?: keyof typeof sizes }

export function Button({ variant = 'primary', size = 'md', className = '', ...rest }: ComponentProps<'button'> & Style) {
  return <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest} />
}

export function ButtonLink({ variant = 'primary', size = 'md', className = '', ...rest }: ComponentProps<typeof Link> & Style) {
  return <Link viewTransition className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest} />
}

export function Stepper({ value, onChange, min = 0, max = 10, label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; label: string }) {
  const btn =
    'grid size-9 place-items-center rounded-full border border-fg/20 text-accent-soft transition enabled:hover:border-accent enabled:hover:bg-accent/10 disabled:opacity-30'
  return (
    <div className="flex items-center gap-3" role="group" aria-label={label}>
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Remover ${label}`}>
        <Minus size={15} />
      </button>
      <span className="w-5 text-center tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`Adicionar ${label}`}>
        <Plus size={15} />
      </button>
    </div>
  )
}

export function Section({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`mx-auto w-full max-w-[1248px] px-5 sm:px-8 ${className}`}>
      {children}
    </section>
  )
}

export function Logo({ className = '', mono = false }: { className?: string; mono?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-[.24em] leading-none font-extrabold tracking-[-.065em] ${className}`}>
      <svg viewBox="0 0 46 44" className={`size-[1.08em] ${mono ? '' : 'text-accent'}`} aria-hidden>
        <path fill="currentColor" fillRule="evenodd" d="M22 2a20 20 0 1 0 0 40h21a2 2 0 0 0 0-4h-9A20 20 0 0 0 22 2Zm0 5a4.6 4.6 0 1 1 0 9.2A4.6 4.6 0 0 1 22 7Zm-10 7.2a4.6 4.6 0 1 1 0 9.2 4.6 4.6 0 0 1 0-9.2Zm20 0a4.6 4.6 0 1 1 0 9.2 4.6 4.6 0 0 1 0-9.2Zm-16.2 11.7a4.6 4.6 0 1 1 0 9.2 4.6 4.6 0 0 1 0-9.2Zm12.4 0a4.6 4.6 0 1 1 0 9.2 4.6 4.6 0 0 1 0-9.2ZM22 20a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z" />
      </svg>
      Cinez
    </span>
  )
}
