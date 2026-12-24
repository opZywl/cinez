import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { LogOut, Ticket, UserRound } from 'lucide-react'
import { Link } from 'react-router'
import { initials, useAccount } from '../store/account'
import { buttonClass } from './buttonClass'
import { Button, CloseButton, Dialog } from './ui'

export function AccountButton({ compact = false }: { compact?: boolean }) {
  const user = useAccount((s) => s.user)
  const openAuth = useAccount((s) => s.openAuth)
  const logout = useAccount((s) => s.logout)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const uid = useId()

  useEffect(() => {
    if (!open) return
    const close = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener('pointerdown', close)
    return () => window.removeEventListener('pointerdown', close)
  }, [open])

  if (!user) {
    return (
      <Button variant="quiet" onClick={openAuth} aria-label="Entrar" className="max-sm:w-11 max-sm:px-0!">
        <UserRound size={19} className={compact ? '' : 'sm:hidden'} />
        <span className="max-sm:sr-only">Entrar</span>
      </Button>
    )
  }

  const row = 'flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-left font-medium transition-colors hover:bg-fg/10'
  return (
    <div
      ref={ref} className="relative"
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setOpen(false)
          button.current?.focus()
        }
      }}
    >
      <button
        ref={button}
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={uid}
        aria-label={`Conta de ${user.name}`}
        className={`${buttonClass({ variant: 'inverse', size: 'icon' })} headline text-[1.35rem]! font-normal!`}
      >
        {initials(user.name)}
      </button>
      <div
        id={uid}
        data-light="on"
        hidden={!open}
        className={`absolute top-13 z-50 w-66 rounded-card bg-surface! p-2 text-left shadow-[0_24px_50px_-12px_rgb(0_0_0/.55)] ${compact ? 'right-0' : '-right-12 sm:right-0'}`}
      >
        <div className="mx-3 border-b border-line pt-2 pb-3.5">
          <p className="headline truncate pb-0.5 text-[1.7rem] text-nowrap!">{user.name}</p>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
        <Link viewTransition to="/meus-ingressos" onClick={() => setOpen(false)} className={`${row} mt-2`}><Ticket size={19} />Meus ingressos</Link>
        <button type="button" onClick={() => { setOpen(false); logout() }} className={row}><LogOut size={19} />Sair</button>
      </div>
    </div>
  )
}

export function AuthDialog() {
  const open = useAccount((s) => s.authOpen)
  const close = useAccount((s) => s.closeAuth)
  const uid = useId()
  return (
    <Dialog open={open} onClose={close} aria-labelledby={uid} className="w-[min(94vw,27.5rem)] overflow-y-auto">
      {open && <AuthForm titleId={uid} />}
    </Dialog>
  )
}

function AuthForm({ titleId }: { titleId: string }) {
  const login = useAccount((s) => s.login)
  const close = useAccount((s) => s.closeAuth)
  const [signup, setSignup] = useState(false)
  const [error, setError] = useState('')

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') ?? '').trim().toLowerCase()
    const name = String(data.get('name') ?? '').trim()
    if (signup && !name) return setError('Digite um nome para sua conta.')
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Digite um e-mail válido.')
    if (String(data.get('password') ?? '').length < 6) return setError('Use pelo menos 6 caracteres na senha fictícia.')
    const alias = email.split('@')[0].replace(/[._-]+/g, ' ').trim()
    login({ name: name || alias.replace(/\b\w/g, (c) => c.toUpperCase()) || 'Visitante', email })
  }

  const input = 'field mt-1.5 text-base font-normal'
  return (
    <form onSubmit={submit} noValidate className="p-6 sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <h2 id={titleId} className="headline text-[2.9rem]">{signup ? 'Crie sua conta' : 'Entre na sua conta'}</h2>
        <CloseButton onClick={close} />
      </div>
      <p className="mt-3 text-muted">Seus ingressos ficam salvos neste navegador. Use dados fictícios para testar.</p>
      <div className="mt-6 space-y-4 font-semibold">
        {signup && <label className="block">Nome<input name="name" autoComplete="off" className={input} required /></label>}
        <label className="block">E-mail<input name="email" type="email" autoComplete="off" className={input} required /></label>
        <label className="block">Senha fictícia<input name="password" type="password" placeholder="6 caracteres ou mais" autoComplete="new-password" className={input} required /></label>
      </div>
      {error && <p role="alert" className="mt-4 font-semibold text-danger">{error}</p>}
      <Button type="submit" size="lg" className="mt-6 w-full">{signup ? 'Criar conta' : 'Entrar'}</Button>
      <Button size="lg" variant="quiet" className="mt-2 w-full" onClick={() => login({ name: 'Visitante', email: 'visitante@cinez.example' })}>Usar conta de demonstração</Button>
      <p className="mt-5 text-center text-muted">
        {signup ? 'Já tem conta? ' : 'Ainda não tem conta? '}
        <button type="button" onClick={() => { setSignup(!signup); setError('') }} className="font-semibold text-fg underline decoration-2 underline-offset-4 hover:text-accent">
          {signup ? 'Entrar' : 'Criar agora'}
        </button>
      </p>
    </form>
  )
}
