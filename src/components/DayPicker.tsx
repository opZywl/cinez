import { Fragment } from 'react'
import { dayLabel, dayNumber, monthName } from '../lib/format'
import { Scroller } from './Scroller'

export function DayPicker({ value, onSelect, days, className = '' }: { value: string; onSelect: (day: string) => void; days: string[]; className?: string }) {
  return (
    <Scroller label="Dia da sessão" active={value} className={`border-b-2 border-fg ${className}`} contentClassName="items-end gap-0.5">
      {days.map((day, i) => (
        <Fragment key={day}>
          {i > 0 && day.slice(0, 7) !== days[i - 1].slice(0, 7) && (
            <span className="shrink-0 px-4 pb-3 text-sm text-muted">{monthName(day)}</span>
          )}
          <button
            type="button"
            aria-pressed={day === value}
            onClick={() => onSelect(day)}
            className="flex min-w-[4.4rem] shrink-0 flex-col items-start rounded-t-[9px] px-4 pt-2.5 pb-2 text-left transition-colors hover:bg-fg/10 aria-pressed:bg-fg aria-pressed:text-ink"
          >
            <span className="text-sm leading-tight capitalize">{dayLabel(day)}</span>
            <span className="clock text-[2.6rem]">{dayNumber(day)}</span>
          </button>
        </Fragment>
      ))}
    </Scroller>
  )
}
