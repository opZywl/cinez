import { Link, useParams } from 'react-router'
import { Ticket } from '../components/Ticket'
import { Section } from '../components/ui'
import { useAccount } from '../store/account'

export default function TicketPage() {
  const { code } = useParams()
  const ticket = useAccount((s) => s.tickets.find((item) => item.code === code))
  if (!ticket) {
    return (
      <Section className="pt-28 pb-20 text-center">
        <h1 className="headline text-4xl">Ingresso não está neste aparelho</h1>
        <p className="mx-auto mt-4 max-w-md text-muted">Ele fica salvo só no navegador em que a compra foi feita. Abra Meus ingressos nesse mesmo aparelho.</p>
        <Link to="/meus-ingressos" className="mt-6 inline-flex text-sm text-accent hover:underline">Meus ingressos</Link>
      </Section>
    )
  }
  return (
    <div className="lamp">
      <Section className="flex flex-col items-center pt-24 pb-20">
        <Ticket ticket={ticket} />
      </Section>
    </div>
  )
}
