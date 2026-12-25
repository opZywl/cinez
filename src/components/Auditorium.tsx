import { useState, type ComponentProps, type ReactNode } from 'react'
import './auditorium.css'

interface Frame {
  id: number
  src?: string
}

function Frames({ src, focus, blank = '#050406' }: { src?: string; focus?: string; blank?: string }) {
  const [stack, setStack] = useState<Frame[]>([{ id: 0, src }])
  const [loaded, setLoaded] = useState(-1)
  const shown = (frame: Frame) => !frame.src || frame.id <= loaded
  const top = stack[stack.length - 1]
  if (src !== top.src) setStack([...stack.filter(shown).slice(-1), { id: top.id + 1, src }])
  return stack.map((frame) => frame.src ? (
    <img
      key={frame.id}
      src={frame.src}
      alt=""
      draggable={false}
      fetchPriority="high"
      data-ready={shown(frame) || undefined}
      onLoad={() => setLoaded((last) => Math.max(last, frame.id))}
      style={{ objectPosition: focus }}
      className="auditorium-frame"
    />
  ) : <span key={frame.id} data-ready className="auditorium-frame" style={{ background: blank }} />)
}

interface Props extends Omit<ComponentProps<'section'>, 'children'> {
  still?: string
  focus?: string
  glow?: string
  screen?: ReactNode
  rows?: ReactNode
  children?: ReactNode
}

export function Auditorium({ still, focus, glow, screen, rows, children, className = '', ...rest }: Props) {
  return (
    <section data-light="off" className={`auditorium ${className}`} {...rest}>
      <svg width="0" height="0" className="absolute" aria-hidden>
        <defs>
          <clipPath id="screen-curve" clipPathUnits="objectBoundingBox">
            <path d="M0,0 Q.5,.055 1,0 L1,1 Q.5,.945 0,1 Z" />
          </clipPath>
          <symbol id="chair" viewBox="0 0 160 190" overflow="visible">
            <path fill="#1c161a" stroke="#0b090c" strokeWidth="4" d="M157 194v-52c0-7 4-11 11-11h2c7 0 11 4 11 11v52Z" />
            <path fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth="2.5" strokeLinecap="round" d="M162 138c1.500-2 3.500-3 6.500-3h1c3 0 5 1 6.500 3" />
            <path fill="currentColor" d="M10 190V94c0-30 16-44 44-44h52c28 0 44 14 44 44v96Z" />
            <path fill="#000" opacity=".3" d="M10 157h140v33H10Z" />
            <path fill="#000" opacity=".3" d="M22 94c0-20 8-30 24-33-10 5-15 15-15 33v63h-9ZM138 94c0-20-8-30-24-33 10 5 15 15 15 33v63h9Z" />
            <path fill="currentColor" stroke="#0b090c" strokeWidth="5" d="M36 36C36 13 50 3 74 3h12c24 0 38 10 38 33v8c0 14-9 22-24 22H60c-15 0-24-8-24-22Z" />
            <path fill="none" stroke="#fff" strokeOpacity=".38" strokeWidth="2.5" strokeLinecap="round" d="M44 27C47 14 57 8.500 74 8.500h12c17 0 27 5.500 30 18.500" />
          </symbol>
        </defs>
      </svg>
      <div className="auditorium-light" aria-hidden><Frames src={still} focus={focus} blank={glow} /></div>
      <div className="auditorium-shade" aria-hidden />
      <div className="auditorium-wall" aria-hidden />
      <div className="auditorium-wall" aria-hidden />
      <div className="auditorium-screen">
        <Frames src={still} focus={focus} />
        {screen}
      </div>
      {children}
      <div className="auditorium-rows">
        <div className="chair-row chair-row-back" aria-hidden>{Array.from({ length: 24 }, (_, i) => <EmptyChair key={i} />)}</div>
        {rows ?? <div className="chair-row" aria-hidden>{Array.from({ length: 19 }, (_, i) => <EmptyChair key={i} />)}</div>}
      </div>
    </section>
  )
}

export function FilmLight({ still }: { still?: string }) {
  return (
    <>
      <div className="auditorium-light" aria-hidden><Frames src={still} /></div>
      <div className="auditorium-shade" aria-hidden />
    </>
  )
}

export function ChairShape() {
  return <svg viewBox="0 0 160 190" className="chair-shape" aria-hidden><use href="#chair" /></svg>
}

export function EmptyChair() {
  return <span aria-hidden className="chair chair-empty"><ChairShape /></span>
}

export function Leader({ label }: { label: string }) {
  return (
    <div className="leader">
      <div className="leader-dial headline" aria-hidden><span>3</span><span>2</span><span>1</span></div>
      <p role="status" className="sr-only">{label}</p>
    </div>
  )
}
