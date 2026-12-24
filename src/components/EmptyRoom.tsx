import type { ReactNode } from 'react'
import { Auditorium } from './Auditorium'

export function EmptyRoom({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <Auditorium
      screen={(
        <div className="blank-screen">
          <div className="enter">
            <h1 className="headline mx-auto max-w-[11em] text-[clamp(2.6rem,7vw,7rem)]">{title}</h1>
            {text && <p className="mx-auto mt-5 max-w-[30rem] text-lg leading-relaxed">{text}</p>}
            {children && <div className="mt-7 flex flex-wrap justify-center gap-2.5">{children}</div>}
          </div>
        </div>
      )}
    />
  )
}
