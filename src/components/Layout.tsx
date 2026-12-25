import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Menu, Ticket, X } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router'
import { REPO_URL, SITE } from '../data/site'
import { useBooking } from '../store/booking'
import { AccountButton } from './Account'
import { Logo, SeatMark } from './Brand'
import { buttonClass } from './buttonClass'
import { Button } from './ui'

const links = [
  ['/#em-cartaz', 'Em cartaz'],
  ['/#a-sala', 'A sala'],
  ['/#bomboniere', 'Bomboniere'],
]
const year = new Date().getFullYear()

function Nav() {
  const { pathname } = useLocation()
  const home = pathname === '/'
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState('')
  const [open, setOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) menu.current?.querySelector('a')?.focus()
  }, [open])

  useEffect(() => {
    const update = () => {
      setScrolled(window.scrollY > 24)
      const current = links.filter(([url]) => {
        const el = document.getElementById(url.slice(2))
        return el && el.getBoundingClientRect().top <= 150
      })
      setActive(current.at(-1)?.[0] ?? '')
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [pathname])

  return (
    <header
      data-light="off"
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color] duration-200 ${home && !scrolled && !open ? 'bg-transparent!' : ''}`}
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
      <nav aria-label="Principal" className="flex h-16 items-center justify-between gap-4 px-(--side) sm:h-19">
        <Link to="/" onClick={() => setOpen(false)} aria-label="Cinez, início">
          <Logo className="text-[1.75rem] sm:text-[2.05rem]" />
        </Link>
        <div
          ref={menu}
          id="menu"
          className={`max-lg:absolute max-lg:inset-x-0 max-lg:top-full max-lg:flex-col max-lg:bg-ink max-lg:px-(--side) max-lg:pt-3 max-lg:pb-8 max-lg:shadow-[0_30px_40px_-10px_rgb(0_0_0/.6)] lg:flex lg:gap-8 ${open ? 'flex' : 'max-lg:hidden'}`}
        >
          {links.map(([to, label]) => (
            <Link key={to} to={to} onClick={() => setOpen(false)} aria-current={active === to ? 'location' : undefined}
              className="font-medium decoration-2 underline-offset-8 hover:underline aria-[current=location]:underline max-lg:headline max-lg:py-2 max-lg:text-[2.6rem] max-lg:font-normal">
              {label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <AccountButton />
          <Link viewTransition to="/meus-ingressos" onClick={() => setOpen(false)} aria-label="Meus ingressos" className={`${buttonClass({ variant: 'quiet' })} max-sm:w-11 max-sm:px-0!`}>
            <Ticket size={19} className="sm:hidden" />
            <span className="max-sm:sr-only">Meus ingressos</span>
          </Link>
          <Button
            ref={menuButton}
            variant="quiet"
            size="icon"
            className="lg:hidden"
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={open}
            aria-controls="menu"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={21} /> : <Menu size={21} />}
          </Button>
        </div>
      </nav>
    </header>
  )
}

const social = (id: string) => SITE.socials.find((s) => s.id === id)!
const out = { target: '_blank', rel: 'noreferrer' }

function Footer() {
  const top = () => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  const email = social('email').href
  const credits = [
    ['Direção e código', SITE.author.portfolio, SITE.author.name],
    ['Sessões e poltronas', 'https://www.ingresso.com', 'Ingresso.com'],
    ['Fichas dos filmes', 'https://www.themoviedb.org', 'TMDB'],
    ['Mapas', 'https://www.openstreetmap.org/copyright', 'OpenStreetMap'],
    ['Código-fonte', REPO_URL, 'GitHub'],
    ['Contato', email, email.replace('mailto:', '')],
  ]
  return (
    <footer data-light="off" className="px-(--side) pt-20 pb-10 sm:pt-28 [&_a]:decoration-2 [&_a]:underline-offset-4 [&_a:hover]:underline">
      <dl className="headline mx-auto grid max-w-[60rem] grid-cols-[minmax(0,1fr)_max-content] gap-x-5 gap-y-3 text-[clamp(1.35rem,2.7vw,2.4rem)] sm:grid-cols-2 sm:gap-x-10">
        {credits.map(([role, href, name]) => (
          <div key={role} className="contents">
            <dt className="text-right text-subtle">{role}</dt>
            <dd><a href={href} {...(href === email ? {} : out)}>{name}</a></dd>
          </div>
        ))}
      </dl>
      <Link to="/" aria-label="Cinez, início" className="mx-auto mt-16 block w-fit no-underline! sm:mt-24"><SeatMark className="size-24 sm:size-32" /></Link>
      <nav aria-label="Rodapé" className="mt-16 flex flex-wrap justify-center gap-x-7 gap-y-3 font-medium sm:mt-20">
        {links.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
        <Link to="/meus-ingressos">Meus ingressos</Link>
        {['linkedin', 'instagram', 'x', 'discord'].map((id) => <a key={id} href={social(id).href} {...out}>{social(id).label}</a>)}
      </nav>
      <div className="mt-12 flex flex-wrap items-end justify-between gap-x-10 gap-y-6 border-t border-line pt-7 text-sm text-muted">
        <div className="max-w-[46rem] space-y-2 leading-relaxed">
          <p>© {year} Cinez. Projeto de demonstração: nada é cobrado e nenhuma poltrona fica reservada.</p>
          <p>Usa a API do TMDB, mas não é endossado nem certificado pelo TMDB. Sem vínculo com o Ingresso.com ou com os cinemas.</p>
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-fg">
            <Link to="/privacidade">Privacidade</Link>
            <Link to="/termos">Termos</Link>
            <Link to="/cookies">Cookies</Link>
          </p>
        </div>
        <Button variant="quiet" onClick={top}>Voltar ao topo <ArrowUp size={17} /></Button>
      </div>
    </footer>
  )
}

export function RootLayout() {
  const { hash, key } = useLocation()

  useEffect(() => {
    const booking = useBooking.getState()
    if (booking.bookingCode) booking.reset()
  }, [])

  useEffect(() => {
    const section = hash && document.getElementById(hash.slice(1))
    if (!section) return
    section.setAttribute('tabindex', '-1')
    section.focus({ preventScroll: true })
  }, [hash, key])

  return (
    <>
      <a href="#conteudo" className="sr-only z-60 rounded-control bg-white px-5 py-3 font-semibold text-carbon focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-5 focus:py-3">Pular para o conteúdo</a>
      <Nav />
      <main id="conteudo" tabIndex={-1} className="outline-none">
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
