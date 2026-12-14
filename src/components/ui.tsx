import type { ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router'

const base =
  'inline-flex items-center justify-center gap-2 rounded-full font-medium transition duration-300 ease-apple disabled:pointer-events-none disabled:opacity-35 active:scale-[0.97]'
const variants = {
  primary: 'bg-fg text-ink hover:bg-white',
  accent: 'bg-accent text-ink shadow-[0_10px_30px_-12px_rgb(242_178_76/0.55)] hover:bg-accent-soft',
  velvet: 'bg-velvet text-fg hover:bg-velvet-soft',
  ghost: 'border border-fg/15 text-fg hover:border-fg/35 hover:bg-fg/5',
  link: 'text-accent hover:underline underline-offset-4',
}
const sizes = { sm: 'h-9 px-4 text-sm', md: 'h-11 px-6 text-[0.95rem]', lg: 'h-13 px-8 text-base' }

type Style = { variant?: keyof typeof variants; size?: keyof typeof sizes }

export function Button({ variant = 'primary', size = 'md', className = '', ...rest }: ComponentProps<'button'> & Style) {
  return <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest} />
}

export function ButtonLink({ variant = 'primary', size = 'md', className = '', ...rest }: ComponentProps<typeof Link> & Style) {
  return <Link viewTransition className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest} />
}

export function Stepper({ value, onChange, min = 0, max = 10, label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; label: string }) {
  const btn =
    'grid h-8 w-8 place-items-center rounded-full border border-white/15 text-lg leading-none transition hover:border-white/40 disabled:opacity-25 disabled:hover:border-white/15'
  return (
    <div className="flex items-center gap-3" role="group" aria-label={label}>
      <button className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Remover ${label}`}>
        −
      </button>
      <span className="w-5 text-center tabular-nums" aria-live="polite">
        {value}
      </span>
      <button className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`Adicionar ${label}`}>
        +
      </button>
    </div>
  )
}

export function Section({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`mx-auto w-full max-w-[1120px] px-5 sm:px-8 ${className}`}>
      {children}
    </section>
  )
}

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 text-[1.15em] font-semibold tracking-tight ${className}`}>
      <svg viewBox="0 0 24 24" className="h-[1.1em] w-[1.1em]" aria-hidden>
        <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
        <circle cx="12" cy="12" r="2.8" fill="var(--color-accent)" />
      </svg>
      <span>
        Cine<span className="serif-accent pl-px pr-0.5 text-[1.12em] text-accent">z</span>
      </span>
    </span>
  )
}
