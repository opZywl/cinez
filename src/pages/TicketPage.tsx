import { useParams } from 'react-router'
import { EmptyRoom } from '../components/EmptyRoom'
import { Ticket } from '../components/Ticket'
import { ButtonLink, Section } from '../components/ui'
import { useAccount } from '../store/account'

export default function TicketPage() {
  const { code } = useParams()
  const ticket = useAccount((s) => s.tickets.find((item) => item.code === code))
  if (!ticket) {
    return (
      <EmptyRoom title="Esse ingresso não está neste aparelho" text="Ele fica salvo só no navegador em que a compra foi feita. Abra Meus ingressos nesse mesmo aparelho.">
        <ButtonLink to="/meus-ingressos">Meus ingressos</ButtonLink>
      </EmptyRoom>
    )
  }
  return (
    <div data-light="on">
      <h1 className="sr-only">Ingresso {ticket.code}</h1>
      <Section className="flex min-h-[80dvh] flex-col items-center justify-center pt-26 pb-20 sm:pt-32">
        <Ticket ticket={ticket} />
      </Section>
    </div>
  )
}
