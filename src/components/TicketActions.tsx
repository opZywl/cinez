import { useState } from 'react'
import { Bell, CalendarPlus, Share2, Ticket as TicketIcon } from 'lucide-react'
import { useLocation } from 'react-router'
import { calendar, pinTicket, shareText } from '../lib/ticket'
import type { SavedTicket } from '../store/account'
import { buttonClass } from './buttonClass'
import { Button, ButtonLink } from './ui'

export function TicketActions({ ticket }: { ticket: SavedTicket }) {
  const [feedback, setFeedback] = useState('')
  const [manual, setManual] = useState(false)
  const { pathname } = useLocation()
  const text = shareText(ticket)
  const ics = calendar(ticket)
  const card = `/ingresso/${ticket.code}`
  const pin = async () => {
    setFeedback('')
    const result = await pinTicket(ticket)
    setFeedback(result === 'shown' ? 'Aviso enviado para a tela de bloqueio.' : result === 'denied' ? 'O aviso ficou bloqueado neste navegador.' : 'Este navegador não mostra avisos.')
  }
  const share = async () => {
    setFeedback('')
    setManual(false)
    try {
      if (navigator.share) {
        await navigator.share({ title: ticket.filmTitle, text })
        return
      }
      await navigator.clipboard.writeText(text)
      setFeedback('Dados da sessão copiados.')
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return
      setManual(true)
    }
  }

  return (
    <div className="mt-4 grid w-full grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
      {ics && (
        <a aria-label="Adicionar ao calendário" className={buttonClass({ variant: 'quiet', size: 'sm' })} download={`cinez-${ticket.code}.ics`} href={`data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`}>
          <CalendarPlus size={17} /><span className="sm:hidden">Calendário</span><span className="max-sm:hidden">Adicionar ao calendário</span>
        </a>
      )}
      <Button variant="quiet" size="sm" onClick={share}><Share2 size={16} />Compartilhar</Button>
      <Button variant="quiet" size="sm" onClick={pin}><Bell size={16} />Tela de bloqueio</Button>
      {pathname !== card && <ButtonLink to={card} variant="quiet" size="sm"><TicketIcon size={17} />Abrir ingresso</ButtonLink>}
      <p role="status" className={feedback ? 'col-span-full w-full pt-1 font-medium' : 'sr-only'}>{feedback}</p>
      {manual && <textarea className="field col-span-full mt-1 h-auto py-3" readOnly rows={4} aria-label="Copiar dados da sessão" value={text} onFocus={(e) => e.target.select()} />}
    </div>
  )
}
