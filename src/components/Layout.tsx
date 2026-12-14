import { useEffect, useState } from 'react'
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { CINEMA } from '../data/catalog'
import { REPO_URL, SITE } from '../data/site'
import { AccountButton } from './Account'
import { Logo } from './ui'

export function Nav() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  const link = 'text-[0.8rem] text-fg/70 transition-colors hover:text-fg'

  return (
    <header
      style={{ viewTransitionName: 'site-header' }}
      className={`fixed inset-x-0 top-0 z-50 transition-[background,border-color] duration-500 ${
        scrolled ? 'glass border-b border-line' : 'border-b border-transparent'
      }`}
    >
      <nav className="mx-auto flex h-12 max-w-[1120px] items-center justify-between px-5 sm:px-8">
        <Link viewTransition to="/" aria-label="Cinez, início" className="text-[0.82rem] text-fg">
          <Logo />
        </Link>
        <div className="hidden items-center gap-8 sm:flex">
          <Link viewTransition to="/#em-cartaz" className={link}>
            Em cartaz
          </Link>
          <Link viewTransition to="/#a-sala" className={link}>
            A sala
          </Link>
          <Link viewTransition to="/#bomboniere" className={link}>
            Bomboniere
          </Link>
        </div>
        <div className="flex items-center gap-5">
          <AccountButton />
          <Link viewTransition
            to="/#em-cartaz"
            className="rounded-full bg-accent px-3.5 py-1 text-[0.78rem] font-medium text-ink transition hover:bg-accent-soft"
          >
            Ingressos
          </Link>
        </div>
      </nav>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="lamp relative bg-surface">
      <div className="bulbs absolute inset-x-0 top-0 opacity-70" aria-hidden />
      <div className="mx-auto grid max-w-[1120px] gap-10 px-5 py-16 text-sm text-muted sm:grid-cols-[1.4fr_1fr_1fr] sm:px-8">
        <div className="space-y-3">
          <Logo className="text-fg" />
          <p className="max-w-xs leading-relaxed">{CINEMA.tagline} Três salas, poltronas reclináveis e projeção a laser.</p>
          <p className="kicker pt-2 text-[1.05rem]">Até a próxima sessão.</p>
        </div>
        <div className="space-y-2">
          <p className="eyebrow text-brass">Visite</p>
          <p>{CINEMA.address}</p>
          <p>{CINEMA.hours}</p>
        </div>
        <div className="space-y-2">
          <p className="eyebrow text-brass">Projeto</p>
          <p>Cinema fictício criado por {SITE.author.name} para portfólio. Nenhuma compra é real.</p>
          <p className="text-xs leading-relaxed text-subtle">
            Dados e imagens de filmes fornecidos pelo TMDB. Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-2 pt-2 text-xs">
            {SITE.socials.map((social) => (
              <a
                key={social.id}
                href={social.href}
                target={social.href.startsWith('mailto:') ? undefined : '_blank'}
                rel={social.href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                className="text-subtle transition-colors hover:text-fg"
              >
                {social.label}
              </a>
            ))}
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="text-subtle transition-colors hover:text-fg">
              Código
            </a>
          </div>
        </div>
      </div>
      <p className="mx-auto max-w-[1120px] px-5 pb-10 text-xs text-subtle sm:px-8">
        © {new Date().getFullYear()} Cinez · {SITE.author.name}. Sessões e preços são fictícios.
      </p>
    </footer>
  )
}

function HashScroll() {
  const { hash, key } = useLocation()
  useEffect(() => {
    if (!hash) return
    const id = requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }))
    return () => cancelAnimationFrame(id)
  }, [hash, key])
  return null
}

export function RootLayout() {
  return (
    <>
      <Nav />
      <main>
        <Outlet />
      </main>
      <Footer />
      <HashScroll />
      <ScrollRestoration />
    </>
  )
}
