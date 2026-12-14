import { Section, Button } from '../components/ui'
import { Ticket } from '../components/Ticket'
import { useAccount } from '../store/account'

export default function MyTickets() {
  const { user, tickets, openAuth } = useAccount()

  return (
    <Section className="min-h-[80vh] pt-32 pb-28">
      <p className="eyebrow">Sua conta</p>
      <h1 className="headline mt-3 text-4xl sm:text-5xl">Meus ingressos.</h1>

      {!user ? (
        <div className="mt-10 rounded-3xl border border-line bg-surface p-8">
          <p className="text-lg">Entre para ver os ingressos salvos na sua conta.</p>
          <Button variant="accent" className="mt-6" onClick={openAuth}>
            Entrar
          </Button>
        </div>
      ) : tickets.length === 0 ? (
        <p className="mt-10 text-lg text-muted">Nenhum ingresso ainda. Que tal escolher um filme?</p>
      ) : (
        <ul className="mt-12 space-y-8">
          {tickets.map((t) => (
            <li key={t.code}>
              <Ticket
                title={t.filmTitle}
                date={t.date}
                time={t.time}
                room={t.room}
                sessionId={t.sessionId}
                seats={t.seats}
                code={t.code}
                total={t.total}
              />
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}
