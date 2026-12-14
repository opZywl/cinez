import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { LogOut, Ticket, UserRound, X } from 'lucide-react'
import { Link } from 'react-router'
import { BASE_URL } from '../lib/base'
import { initials, useAccount } from '../store/account'
import { Button, Logo } from './ui'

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
      <button onClick={openAuth} aria-label="Entrar" className="flex min-h-10 items-center justify-center gap-1.5 text-sm text-fg/85 transition hover:text-accent">
        <UserRound size={compact ? 18 : 16} />
        {!compact && 'Entrar'}
      </button>
    )
  }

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
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={uid}
        aria-label={`Conta de ${user.name}`}
        className="gold-button grid size-8 place-items-center rounded-full text-xs font-bold text-ink transition hover:brightness-110"
      >
        {initials(user.name)}
      </button>
      <div
        id={uid}
        hidden={!open}
        className={`panel enter absolute top-11 z-50 w-60 p-2 text-left text-sm shadow-2xl ${compact ? 'right-0' : '-right-24 sm:right-0'}`}
      >
        <div className="mx-3 border-b border-line py-3">
          <p className="truncate font-semibold">{user.name}</p>
          <p className="truncate text-xs text-muted">{user.email}</p>
        </div>
        <Link viewTransition to="/meus-ingressos" onClick={() => setOpen(false)} className="mt-2 flex items-center gap-3 rounded-xl px-3 py-3 hover:bg-raised">
          <Ticket size={17} className="text-accent" />Meus ingressos
        </Link>
        <button
          onClick={() => { setOpen(false); logout() }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-muted hover:bg-raised"
        >
          <LogOut size={17} />Sair
        </button>
      </div>
    </div>
  )
}

export function AuthDialog() {
  const open = useAccount((s) => s.authOpen)
  const close = useAccount((s) => s.closeAuth)
  const dialog = useRef<HTMLDialogElement>(null)
  const uid = useId()

  useEffect(() => {
    const d = dialog.current
    if (open && !d?.open) d?.showModal()
    else if (!open && d?.open) d.close()
  }, [open])

  return (
    <dialog
      ref={dialog}
      onClose={close}
      onClick={(e) => e.target === dialog.current && close()}
      aria-labelledby={uid}
      className="m-auto w-[calc(100%-2rem)] max-w-[422px] overflow-y-auto rounded-3xl border border-line bg-surface p-0 text-fg shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm open:animate-[dialog-in_.3s_var(--ease-apple)]"
    >
      {open && <AuthForm titleId={uid} />}
    </dialog>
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

  const input = 'mt-1.5 h-11 w-full rounded-xl border border-fg/15 bg-ink/50 px-4 text-base text-fg outline-none transition focus:border-accent'
  return (
    <form onSubmit={submit} noValidate>
      <div className="relative grid h-24 place-items-center bg-cover bg-center" style={{ backgroundImage: `url("${BASE_URL}sala.webp")` }}>
        <Logo className="text-3xl" />
        <button type="button" onClick={close} aria-label="Fechar" className="glass absolute top-3 right-3 grid size-9 place-items-center rounded-full border border-line hover:text-accent">
          <X size={17} />
        </button>
      </div>
      <div className="p-5 sm:p-8">
        <h2 id={titleId} className="headline text-3xl">{signup ? 'Crie sua conta' : 'Entre na sua conta'}</h2>
        <p className="mt-2 text-sm text-muted">Seus ingressos ficam salvos neste navegador. Use dados fictícios para testar.</p>
        <div className="mt-5 space-y-3 text-sm">
          {signup && <label className="block">Nome<input name="name" autoComplete="off" className={input} required /></label>}
          <label className="block">E-mail<input name="email" type="email" autoComplete="off" className={input} required /></label>
          <label className="block">Senha fictícia<input name="password" type="password" placeholder="6 caracteres ou mais" autoComplete="new-password" className={input} required /></label>
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-[#ff948c]">{error}</p>}
        <Button type="submit" variant="accent" className="mt-6 w-full">{signup ? 'Criar conta' : 'Entrar'}</Button>
        <Button type="button" variant="ghost" className="mt-2 w-full" onClick={() => login({ name: 'Visitante', email: 'visitante@cinez.example' })}>
          Usar conta de demonstração
        </Button>
        <p className="mt-5 text-center text-sm text-muted">
          {signup ? 'Já tem conta? ' : 'Ainda não tem conta? '}
          <button type="button" onClick={() => { setSignup(!signup); setError('') }} className="text-accent hover:underline">
            {signup ? 'Entrar' : 'Criar agora'}
          </button>
        </p>
      </div>
    </form>
  )
}
