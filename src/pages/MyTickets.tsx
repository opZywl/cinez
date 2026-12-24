import { useEffect, useState } from 'react'
import { Section, Button, ButtonLink } from '../components/ui'
import { EmptyRoom } from '../components/EmptyRoom'
import { Ticket } from '../components/Ticket'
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

  if (!user) {
    return (
      <EmptyRoom title="Meus ingressos" text="Entre para ver os ingressos que você guardou neste navegador.">
        <Button size="lg" onClick={openAuth}>Entrar na minha conta</Button>
      </EmptyRoom>
    )
  }
  if (!mine.length) {
    return (
      <EmptyRoom title="Nenhum ingresso por aqui" text="Escolha um filme, sente na sua poltrona e o ingresso aparece nesta tela.">
        <ButtonLink size="lg" to="/#em-cartaz">Ver filmes em cartaz</ButtonLink>
      </EmptyRoom>
    )
  }

  return (
    <div data-light="on">
      <Section className="min-h-[80dvh] pt-28 pb-24 sm:pt-36">
        <h1 className="headline text-[clamp(3.4rem,8vw,7.5rem)]">Meus ingressos</h1>
        <p role="status" className="mt-4 text-lg text-muted">Ingressos de demonstração salvos neste navegador.{offlineReady && ' Disponíveis offline.'}</p>
        <ul className="mt-10 space-y-14">
          {mine.map((ticket) => <li key={ticket.code}><Ticket ticket={ticket} /></li>)}
        </ul>
        <ButtonLink to="/#em-cartaz" variant="inverse" className="mt-14">Escolher outro filme</ButtonLink>
      </Section>
    </div>
  )
}
