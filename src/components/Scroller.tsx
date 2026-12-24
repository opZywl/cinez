import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'

interface Props {
  children: ReactNode
  label?: string
  className?: string
  contentClassName?: string
  arrows?: boolean
  fade?: number
  active?: string
  focusable?: boolean
}

const ARROW = 52

export function Scroller({ children, label, className = '', contentClassName = '', arrows = true, fade = 40, active, focusable = false }: Props) {
  const viewport = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ start: false, end: false })
  const placed = useRef(false)

  const measure = useCallback(() => {
    const el = viewport.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    const start = el.scrollLeft > 1
    const end = max > 1 && el.scrollLeft < max - 1
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }))
  }, [])

  useEffect(() => {
    const el = viewport.current
    if (!el) return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    if (content.current) observer.observe(content.current)
    el.addEventListener('scroll', measure, { passive: true })
    return () => {
      observer.disconnect()
      el.removeEventListener('scroll', measure)
    }
  }, [measure])

  useLayoutEffect(() => {
    const el = viewport.current
    const item = el?.querySelector<HTMLElement>('[aria-pressed="true"], [aria-current="true"]')
    if (!el || !item) return
    const first = !placed.current
    placed.current = true
    const left = item.offsetLeft
    const room = fade + (arrows ? ARROW : 0)
    if (left >= el.scrollLeft + room && left + item.offsetWidth <= el.scrollLeft + el.clientWidth - room) return
    const smooth = !first && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ left: left - (el.clientWidth - item.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' })
  }, [active, fade, arrows])

  const scroll = (dir: number) => {
    const el = viewport.current
    if (!el) return
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: smooth ? 'smooth' : 'auto' })
  }

  const style = {
    '--fade-start': edges.start ? `${fade}px` : '0px',
    '--fade-end': edges.end ? `${fade}px` : '0px',
    '--clear-start': arrows && edges.start ? `var(--arrow, ${ARROW}px)` : '0px',
    '--clear-end': arrows && edges.end ? `var(--arrow, ${ARROW}px)` : '0px',
  } as CSSProperties

  const arrow = 'absolute top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-control bg-fg text-ink transition-colors hover:bg-seat hover:text-white pointer-coarse:hidden'

  return (
    <div className={`relative min-w-0 pointer-coarse:[--arrow:0px] ${className}`}>
      <div ref={viewport} tabIndex={focusable && (edges.start || edges.end) ? 0 : undefined} className="no-scrollbar fade-x relative overflow-x-auto overscroll-x-contain" style={style}>
        <div ref={content} role={label ? 'group' : undefined} aria-label={label} className={`flex w-max min-w-full ${contentClassName}`}>
          {children}
        </div>
      </div>
      {arrows && edges.start && (
        <button type="button" tabIndex={-1} aria-hidden className={`${arrow} left-2`} onClick={() => scroll(-1)}>
          <ArrowLeft size={18} />
        </button>
      )}
      {arrows && edges.end && (
        <button type="button" tabIndex={-1} aria-hidden className={`${arrow} right-2`} onClick={() => scroll(1)}>
          <ArrowRight size={18} />
        </button>
      )}
    </div>
  )
}
