import { ArrowUpRight } from 'lucide-react'
import { SNACKS, type SnackCategory } from '../data/catalog'
import { DEMO_CINEMA, useCinema } from '../data/program'
import { BASE_URL } from '../lib/base'
import { brl } from '../lib/format'
import { snackStep } from '../lib/snacks'

const TITLES = { menu: 'Pipoca na poltrona, antes do trailer', counter: 'Chegue antes e pegue a pipoca', skip: 'Aqui a pipoca fica para outro dia' }
const CATEGORIES: SnackCategory[] = ['Pipoca', 'Combos', 'Bebidas', 'Extras']

export function SnackBoard() {
  const cinema = useCinema()
  const offer = snackStep(cinema.id !== DEMO_CINEMA.id, cinema.bomboniere)
  return (
    <section id="bomboniere" data-light="on" className="scroll-mt-16">
      <div className="awning" aria-hidden />
      <div className="grid gap-10 px-(--side) pt-12 pb-20 sm:pb-28 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14">
        <div className="flex flex-col">
          <h2 className="headline text-[clamp(2.9rem,6.2vw,6.2rem)]">{TITLES[offer]}</h2>
          <p className="mt-5 max-w-[27rem] text-lg leading-relaxed text-muted">
            {offer === 'menu' ? 'Na sala de demonstração, você escolhe o combo junto com o ingresso.'
              : offer === 'skip' ? `${cinema.name} não tem bomboniere. A compra vai direto para o pagamento.`
                : `${cinema.name} tem bomboniere, com cardápio e preço no balcão. O ingresso não inclui lanche.`}
          </p>
          {offer === 'counter' && cinema.url && (
            <a href={cinema.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex w-fit items-center gap-1 font-semibold underline decoration-2 underline-offset-4 hover:text-accent">Ver a página do cinema <ArrowUpRight size={17} /></a>
          )}
          <img src={`${BASE_URL}pipoca.webp`} width={1200} height={800} loading="lazy" alt="Pipoca e refrigerante no braço de uma poltrona vermelha" className="mt-9 min-h-56 w-full flex-1 object-cover" />
        </div>
        <div className="letterboard h-fit px-6 py-7 text-white sm:px-9 sm:py-9">
          <p className="mb-5 text-[#cfcad2]">{offer === 'menu' ? 'Cardápio' : 'Cardápio da sala de demonstração'}</p>
          {CATEGORIES.map((category) => (
            <div key={category} className="mt-6 first-of-type:mt-0">
              <h3 className="headline text-[2.3rem] text-glow uppercase">{category}</h3>
              <ul className="mt-1.5">
                {SNACKS.filter((s) => s.category === category).map((s) => (
                  <li key={s.id} className="headline flex items-baseline gap-3 text-[1.6rem] leading-[1.32] uppercase">
                    <span>{s.name}</span>
                    <span aria-hidden className="mb-1 min-w-4 flex-1 self-end border-b-3 border-dotted border-white/30" />
                    <span className="clock text-[1.6rem]">{brl(s.price)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
