import { useEffect, useRef, useState } from 'react'
import { ArrowUp, ArrowUpRight, Menu, Ticket, X } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router'
import { CINEMA } from '../data/catalog'
import { HAS_API } from '../lib/base'
import { REPO_URL, SITE } from '../data/site'
import { useBooking } from '../store/booking'
import { AccountButton } from './Account'
import { Logo } from './ui'

const links = [
  ['/', 'Início'],
  ['/#em-cartaz', 'Em cartaz'],
  ['/#a-sala', 'A sala'],
  ['/#bomboniere', 'Bomboniere'],
]
const year = new Date().getFullYear()

function Nav() {
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState('/')
  const [open, setOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const update = () => {
      setScrolled(window.scrollY > 16)
      const current = links.slice(1).filter(([url]) => {
        const el = document.getElementById(url.slice(2))
        return el && el.getBoundingClientRect().top <= 150
      })
      setActive(current.at(-1)?.[0] ?? pathname)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [pathname])

  return (
    <header
      style={{ viewTransitionName: 'site-header' }}
      className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${scrolled || open ? 'glass border-line' : 'border-transparent bg-gradient-to-b from-black/45 to-transparent'}`}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          setOpen(false)
          menuButton.current?.focus()
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <nav aria-label="Principal" className="relative mx-auto flex h-16 max-w-[1320px] items-center justify-between px-5 sm:h-[76px] sm:px-8">
        <Link to="/" onClick={() => setOpen(false)} aria-label="Cinez, início" className="flex">
          <Logo className="text-[1.65rem] sm:text-[1.85rem]" />
        </Link>
        <div className="flex items-center gap-3 text-sm sm:gap-6">
          <AccountButton />
          <Link
            viewTransition to="/meus-ingressos"
            onClick={() => setOpen(false)}
            aria-label="Meus ingressos"
            className="flex h-10 items-center gap-2 rounded-full border border-fg/20 bg-white/5 px-3 font-medium transition hover:border-accent/60 hover:text-accent sm:px-4"
          >
            <Ticket size={17} className="text-accent" />
            <span className="hidden sm:inline">Meus ingressos</span>
          </Link>
          <button
            ref={menuButton}
            className="grid size-9 place-items-center lg:hidden"
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={open}
            aria-controls="menu"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
        <div
          id="menu"
          className={`absolute inset-x-0 top-full flex-col rounded-b-3xl bg-surface p-4 shadow-2xl lg:top-1/2 lg:left-1/2 lg:flex lg:w-fit lg:-translate-x-1/2 lg:-translate-y-1/2 lg:flex-row lg:gap-8 lg:bg-transparent lg:p-0 lg:shadow-none ${open ? 'flex' : 'hidden'}`}
        >
          {links.map(([to, label]) => (
            <Link key={to} to={to} onClick={() => setOpen(false)} aria-current={active === to ? 'location' : undefined}
              className="flex items-center px-3 py-3 text-sm font-medium text-fg/75 transition hover:text-fg aria-[current=location]:text-accent lg:px-0">
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  )
}

function Footer() {
  const top = () => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  return (
    <footer className="lamp overflow-hidden border-t border-line bg-[#100c0d]">
      <div className="mx-auto max-w-[1248px] px-5 pt-16 text-sm text-muted sm:px-8 md:pt-20">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4 lg:grid-cols-[1.5fr_1fr_1.4fr_1fr_0.65fr] [&_a:hover]:text-accent [&_a]:transition-colors [&_h2]:mb-5 [&_li+li]:mt-3">
          <div className="col-span-2 md:col-span-4 lg:col-span-1">
            <Link to="/" aria-label="Cinez, início"><Logo className="text-[1.8rem] text-fg" /></Link>
            <p className="mt-4 max-w-56 leading-relaxed">Seu cinema em Hortolândia. Três salas, poltronas reclináveis e projeção a laser.</p>
            <p className="serif-accent mt-4 text-lg text-accent-soft">Até a próxima sessão.</p>
          </div>
          <div>
            <h2 className="eyebrow">Explore</h2>
            <ul>
              {links.slice(1).map(([to, label]) => <li key={to}><Link to={to}>{label}</Link></li>)}
              <li><Link to="/meus-ingressos">Meus ingressos</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="eyebrow">Visite</h2>
            <p className="max-w-44 leading-relaxed">{CINEMA.address}</p>
            <p className="mt-3 max-w-40 leading-relaxed">{CINEMA.hours}</p>
          </div>
          <div>
            <h2 className="eyebrow">Projeto</h2>
            <ul>
              <li><a href={SITE.author.portfolio} target="_blank" rel="noreferrer">{SITE.author.name} <ArrowUpRight className="inline" size={14} /></a></li>
              <li><a href={REPO_URL} target="_blank" rel="noreferrer">Código-fonte <ArrowUpRight className="inline" size={14} /></a></li>
              {SITE.socials.filter((s) => s.id === 'email' || s.id === 'github').map((s) => <li key={s.id}><a href={s.href}>{s.label}</a></li>)}
            </ul>
          </div>
          <div>
            <h2 className="eyebrow">Redes</h2>
            <ul>
              {SITE.socials.filter((s) => s.id !== 'email' && s.id !== 'github').map((s) => (
                <li key={s.id}><a href={s.href} target="_blank" rel="noreferrer">{s.label}</a></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-14 flex flex-wrap items-center justify-between gap-6 border-t border-line pt-7">
          <div className="space-y-1 text-xs leading-relaxed text-subtle">
            <p>© {year} Cinez · {SITE.author.name}. Cinema fictício para portfólio. Nenhuma compra é real.</p>
            <p>Filmes e imagens do <a href="https://www.themoviedb.org/" className="underline underline-offset-2">TMDB</a>. Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.</p>
            {HAS_API && <p>Programação, horários e preços dos cinemas reais via <a href="https://www.ingresso.com/" className="underline underline-offset-2">Ingresso.com</a>. Para comprar de verdade, use o site deles.</p>}
          </div>
          <button onClick={top} className="flex items-center gap-2 rounded-full border border-line bg-white/5 px-4 py-3 text-fg transition hover:bg-white/10">
            Voltar ao topo <ArrowUp size={15} />
          </button>
        </div>
      </div>
      <div className="mt-10 flex justify-center text-[min(25vw,348px)] text-accent-soft/[0.075]" aria-hidden>
        <Logo mono className="-mb-[.22em]" />
      </div>
    </footer>
  )
}

export function RootLayout() {
  useEffect(() => {
    const booking = useBooking.getState()
    if (booking.bookingCode) booking.reset()
  }, [])

  return (
    <>
      <Nav />
      <main>
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
