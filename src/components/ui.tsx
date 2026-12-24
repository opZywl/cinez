import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react'
import { Minus, Plus, X } from 'lucide-react'
import { Link } from 'react-router'
import { buttonClass, type ButtonStyle } from './buttonClass'

export function Button({ variant, size, className = '', type = 'button', ...rest }: ComponentProps<'button'> & ButtonStyle) {
  return <button type={type} className={`${buttonClass({ variant, size })} ${className}`} {...rest} />
}

export function ButtonLink({ variant, size, className = '', ...rest }: ComponentProps<typeof Link> & ButtonStyle) {
  return <Link viewTransition className={`${buttonClass({ variant, size })} ${className}`} {...rest} />
}

export function Stepper({ value, onChange, min = 0, max = 10, label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; label: string }) {
  const btn = 'grid size-10 place-items-center rounded-[7px] transition-colors enabled:hover:bg-fg enabled:hover:text-ink disabled:opacity-35'
  return (
    <div className="flex shrink-0 items-center rounded-control bg-fg/10 p-0.5" role="group" aria-label={label}>
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Remover ${label}`}>
        <Minus size={17} strokeWidth={2.4} />
      </button>
      <span className="clock w-7 text-center text-2xl" aria-live="polite">
        {value}
      </span>
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`Adicionar ${label}`}>
        <Plus size={17} strokeWidth={2.4} />
      </button>
    </div>
  )
}

export function Section({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`w-full px-(--side) ${className}`}>
      {children}
    </section>
  )
}

export function Dialog({ open, onClose, className = '', children, ...rest }: Omit<ComponentProps<'dialog'>, 'open' | 'onClose'> & { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || open === el.open) return
    if (open) el.showModal()
    else el.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      data-light="on"
      onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close() }}
      className={`sheet ${className}`}
      {...rest}
    >
      {children}
    </dialog>
  )
}

export function CloseButton({ className = '', label = 'Fechar', onClick }: { className?: string; label?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className={`grid size-11 shrink-0 place-items-center rounded-control bg-fg/10 transition-colors hover:bg-fg hover:text-ink ${className}`}>
      <X size={20} strokeWidth={2.2} />
    </button>
  )
}
