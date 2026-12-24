const base =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap transition-[background-color,color,translate] duration-150 active:translate-y-px disabled:pointer-events-none disabled:bg-fg/10 disabled:text-subtle'
const variants = {
  primary: 'bg-seat text-white hover:bg-seat-deep',
  inverse: 'bg-fg text-ink hover:bg-fg/85',
  quiet: 'bg-fg/12 text-fg hover:bg-fg/22',
  film: 'bg-carbon/72 text-white hover:bg-white hover:text-carbon',
  link: 'text-accent underline decoration-2 underline-offset-4 hover:text-fg disabled:bg-transparent',
}
const sizes = { sm: 'min-h-10 px-3.5 text-[.9375rem]', md: 'min-h-11 px-5 text-[.9375rem]', lg: 'min-h-13 px-6 text-base', icon: 'size-11', tool: 'size-10' }

export type ButtonStyle = { variant?: keyof typeof variants; size?: keyof typeof sizes }

export const buttonClass = ({ variant = 'primary', size = 'md' }: ButtonStyle = {}) => `${base} ${variants[variant]} ${sizes[size]}`

export const toolClass = `${buttonClass({ variant: 'film', size: 'sm' })} aria-pressed:bg-white aria-pressed:text-carbon`
export const toolIcon = `${buttonClass({ variant: 'film', size: 'tool' })} disabled:bg-carbon/72 disabled:text-white/35`
