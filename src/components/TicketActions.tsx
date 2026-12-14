import { useState } from 'react'
import { CalendarPlus, Share2 } from 'lucide-react'
import { calendar, shareText } from '../lib/ticket'
import type { SavedTicket } from '../store/account'
import { Button } from './ui'

export function TicketActions({ ticket }: { ticket: SavedTicket }) {
  const [feedback, setFeedback] = useState('')
  const [manual, setManual] = useState(false)
  const text = shareText(ticket)
  const ics = calendar(ticket)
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
    <div className="mt-4 flex w-full flex-wrap items-center justify-center gap-2 text-sm">
      {ics && <a className="inline-flex min-h-9 items-center gap-2 rounded-full border border-line px-4 font-semibold hover:border-accent/60"
        download={`cinez-${ticket.code}.ics`} href={`data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`}>
        <CalendarPlus size={16} />Adicionar ao calendário
      </a>}
      <Button variant="ghost" size="sm" onClick={share}><Share2 size={15} />Compartilhar</Button>
      {feedback && <p role="status" className="w-full text-center text-accent">{feedback}</p>}
      {manual && <textarea className="w-full rounded-xl bg-elevated p-3" readOnly rows={4} aria-label="Copiar dados da sessão" value={text} onFocus={(e) => e.target.select()} />}
    </div>
  )
}
