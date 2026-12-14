import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { initials, useAccount } from '../store/account'
import { Button, Logo } from './ui'

export function AccountButton({ compact = false }: { compact?: boolean }) {
  const user = useAccount((s) => s.user)
  const openAuth = useAccount((s) => s.openAuth)
  const logout = useAccount((s) => s.logout)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('pointerdown', close)
    window.addEventListener('keydown', esc)
    return () => {
      window.removeEventListener('pointerdown', close)
      window.removeEventListener('keydown', esc)
    }
  }, [open])

  if (!user) {
    return (
      <button onClick={openAuth} className="flex items-center gap-1.5 text-[0.8rem] text-fg/80 transition hover:text-fg">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" strokeLinecap="round" />
        </svg>
        {!compact && 'Entrar'}
      </button>
    )
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Conta de ${user.name}`}
        className="grid h-7 w-7 place-items-center rounded-full bg-accent text-[0.68rem] font-bold text-black ring-2 ring-transparent transition hover:ring-white/20"
      >
        {initials(user.name)}
      </button>
      <div
        role="menu"
        className={`glass absolute top-10 right-0 w-56 origin-top-right rounded-2xl border border-line p-2 shadow-2xl transition duration-200 ${
          open ? 'scale-100 opacity-100' : 'pointer-events-none scale-95 opacity-0'
        }`}
      >
        <div className="px-3 py-2">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-muted">{user.email}</p>
        </div>
        <div className="my-1 h-px bg-line" />
        <Link viewTransition role="menuitem" to="/meus-ingressos" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-white/5">
          Meus ingressos
        </Link>
        <button
          role="menuitem"
          onClick={() => {
            logout()
            setOpen(false)
          }}
          className="block w-full rounded-lg px-3 py-2 text-left text-sm text-fg/80 hover:bg-white/5"
        >
          Sair
        </button>
      </div>
    </div>
  )
}

export function AuthDialog() {
  const open = useAccount((s) => s.authOpen)
  const close = useAccount((s) => s.closeAuth)
  const login = useAccount((s) => s.login)
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const uid = useId()

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (open && !d.open) {
      setError(null)
      setLoading(false)
      d.showModal()
    } else if (!open && d.open) d.close()
  }, [open])

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const email = String(data.get('email') ?? '').trim()
    const password = String(data.get('password') ?? '')
    const name = String(data.get('name') ?? '').trim() || email.split('@')[0].replace(/[._-]+/g, ' ')
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Digite um e-mail válido.')
    if (password.length < 6) return setError('A senha precisa ter pelo menos 6 caracteres.')
    setError(null)
    setLoading(true)
    window.setTimeout(() => login({ name: name.replace(/\b\w/g, (c) => c.toUpperCase()), email }), 700)
  }

  const input =
    'h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[0.95rem] text-fg placeholder:text-subtle outline-none transition focus:border-accent focus:bg-white/[0.06]'

  return (
    <dialog
      ref={dialog}
      onClose={close}
      onClick={(e) => e.target === dialog.current && close()}
      aria-labelledby={`${uid}-title`}
      className="m-auto w-[calc(100%-2rem)] max-w-[400px] rounded-3xl border border-line bg-surface p-0 text-fg shadow-[0_40px_120px_-20px_rgba(0,0,0,1)] backdrop:bg-black/70 backdrop:backdrop-blur-md open:animate-[dialog-in_.35s_var(--ease-apple)]"
    >
      <form onSubmit={submit} className="p-8" noValidate>
        <div className="flex items-start justify-between">
          <Logo className="text-[0.8rem]" />
          <button type="button" onClick={close} aria-label="Fechar" className="-mt-1 -mr-2 grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-white/5 hover:text-fg">
            ✕
          </button>
        </div>
        <h2 id={`${uid}-title`} className="headline mt-8 text-3xl">
          {mode === 'login' ? 'Entre na sua conta.' : 'Crie sua conta.'}
        </h2>
        <p className="mt-2 text-sm text-muted">
          {mode === 'login' ? 'Seus ingressos ficam salvos aqui.' : 'Leva menos de um minuto.'}
        </p>

        <div className="mt-7 space-y-3">
          {mode === 'signup' && (
            <input name="name" autoComplete="name" placeholder="Nome" aria-label="Nome" className={input} />
          )}
          <input name="email" type="email" autoComplete="email" placeholder="E-mail" aria-label="E-mail" className={input} required />
          <input
            name="password"
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            placeholder="Senha"
            aria-label="Senha"
            className={input}
            required
          />
        </div>
        {error && (
          <p role="alert" className="mt-3 text-sm text-[#ff6b5e]">
            {error}
          </p>
        )}

        <Button type="submit" variant="accent" className="mt-6 w-full" disabled={loading}>
          {loading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/20 border-t-black" /> : mode === 'login' ? 'Entrar' : 'Criar conta'}
        </Button>

        <p className="mt-6 text-center text-sm text-muted">
          {mode === 'login' ? 'Ainda não tem conta? ' : 'Já tem conta? '}
          <button type="button" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')} className="text-accent hover:underline">
            {mode === 'login' ? 'Criar agora' : 'Entrar'}
          </button>
        </p>
        <p className="mt-6 text-center text-[0.7rem] leading-relaxed text-subtle">
          Conta de demonstração: os dados ficam só neste navegador e a senha não é guardada.
        </p>
      </form>
    </dialog>
  )
}
