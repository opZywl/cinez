import { useEffect, useState } from 'react'
import { ArrowRight, Ticket as TicketIcon } from 'lucide-react'
import { Section, Button, ButtonLink } from '../components/ui'
import { Ticket } from '../components/Ticket'
import { BASE_URL } from '../lib/base'
import { useAccount } from '../store/account'

export default function MyTickets() {
  const { user, tickets, openAuth } = useAccount()
  const mine = tickets.filter((t) => !t.owner || t.owner === user?.email.toLowerCase())
  const [offlineReady, setOfflineReady] = useState(false)
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    let active = true
    navigator.serviceWorker.ready.then(() => { if (active) setOfflineReady(true) })
    return () => { active = false }
  }, [])

  if (!user || !mine.length) {
    return (
      <section
        className="relative flex min-h-[76dvh] flex-col items-center justify-center bg-cover bg-center px-5 pt-24 pb-16 text-center"
        style={{ backgroundImage: `linear-gradient(#100d0e22, #100d0e44), url("${BASE_URL}sala.webp")` }}
      >
        <TicketIcon className="mb-5 text-accent" size={36} strokeWidth={1.5} />
        <h1 className="headline text-4xl sm:text-6xl">Meus ingressos</h1>
        <p className="mt-4 max-w-sm text-muted">
          {user ? 'Sua próxima sessão começa na escolha do filme.' : 'Entre para ver os ingressos que você guardou neste navegador.'}
        </p>
        {user ? (
          <ButtonLink to="/#em-cartaz" variant="accent" className="mt-7">Ver filmes em cartaz <ArrowRight size={16} /></ButtonLink>
        ) : (
          <Button variant="accent" className="mt-7" onClick={openAuth}>Entrar na minha conta</Button>
        )}
      </section>
    )
  }

  return (
    <div className="lamp">
      <Section className="min-h-[80dvh] pt-28 pb-20 sm:pt-36">
        <div className="mx-auto max-w-[680px]">
          <p className="eyebrow">Sua conta</p>
          <h1 className="headline mt-3 text-4xl sm:text-6xl">Meus ingressos</h1>
          <p role="status" className="mt-4 text-sm text-muted">Ingressos de demonstração salvos neste navegador.{offlineReady && ' Disponíveis offline.'}</p>
          <ul className="mt-9 space-y-7">
            {mine.map((ticket) => <li key={ticket.code} className="enter"><Ticket ticket={ticket} /></li>)}
          </ul>
          <ButtonLink to="/#em-cartaz" variant="ghost" className="mt-9">Escolher outro filme <ArrowRight size={16} /></ButtonLink>
        </div>
      </Section>
    </div>
  )
}
