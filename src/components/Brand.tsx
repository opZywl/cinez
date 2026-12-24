import { MARK_CUSHION, MARK_FRAME } from '../lib/mark'

const WORD = 'M66.3 101.8Q48.3 101.8 34.3 95.4Q20.3 89 12.3 77.4Q4.4 65.8 4.4 50Q4.4 34.2 12.3 22.7Q20.3 11.1 34.3 4.8Q48.3 -1.5 66.3 -1.5Q82.1 -1.5 94.1 3Q106.1 7.5 113.8 15.3Q121.5 23.1 124.2 32.8L99 38.9Q96.1 31.5 91.1 27.4Q86.2 23.2 79.9 21.5Q73.7 19.9 66.8 19.9Q57.5 19.9 49.7 23Q42 26.2 37.4 32.5Q32.8 38.9 32.8 48.6V51.4Q32.8 61 37.4 67.4Q42 73.8 49.7 77Q57.5 80.1 66.8 80.1Q73.7 80.1 79.9 78.5Q86.2 76.8 91.1 72.6Q96.1 68.5 99 61.1L124.2 67.2Q121.5 76.9 113.8 84.7Q106.1 92.5 94.1 97.2Q82.1 101.8 66.3 101.8ZM133 18.3V-1.4H160V18.3ZM132.7 100V27.6H160V100ZM173 100V27.6H199.9V34.5Q208.9 25.9 226.3 25.9Q232.1 25.9 238.2 27.2Q244.2 28.5 249.3 31.6Q254.4 34.8 257.5 40.4Q260.7 45.9 260.7 54.4V100H233.4V57.2Q233.4 50.7 228.9 47.8Q224.4 44.9 216.9 44.9Q209.4 44.9 204.9 47.8Q200.4 50.7 200.3 57.2V100ZM320 101.7Q305.5 101.7 294.1 97.3Q282.7 93 276.1 84.5Q269.6 76.1 269.6 63.8Q269.6 51.4 275.8 43Q282 34.5 293.2 30.2Q304.4 25.9 319.2 25.9Q334.8 25.9 345.6 30.8Q356.5 35.6 361.8 45.3Q367 54.9 365.6 69.2H297Q297.7 75.1 303.3 79.2Q308.9 83.2 320 83.2Q329.9 83.2 334.2 81Q338.5 78.7 340.4 75.1L365.4 77.7Q362.3 89.4 350 95.6Q337.7 101.7 320 101.7ZM319.4 43Q308.9 43 303.6 46.5Q298.3 50.1 297.2 55.2H340.7Q339.9 49.3 334.6 46.1Q329.3 43 319.4 43ZM369.9 100V84.5L415.8 45.5H369.9V27.6H453.7V43.1L407.6 82.1H455.6V100Z'

export function SeatMark({ className = 'size-8', up = false }: { className?: string; up?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <g transform={up ? 'rotate(-90 32 32)' : undefined}>
        <path fill="var(--mark-frame, var(--color-seat))" d={MARK_FRAME} />
        <path fill="var(--mark-cushion, var(--color-cushion))" d={MARK_CUSHION} />
      </g>
    </svg>
  )
}

export function Logo({ className = 'text-[1.7rem]' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-[.32em] ${className}`}>
      <SeatMark className="size-[1em] shrink-0" />
      <svg viewBox="4 -2 452 104.5" className="h-[.6em] w-auto" fill="currentColor" aria-hidden>
        <path d={WORD} />
      </svg>
    </span>
  )
}
