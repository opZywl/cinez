import { useState } from 'react'
import { useParams } from 'react-router'
import { PageLoader } from '../components/Checkout'
import { DayPicker } from '../components/DayPicker'
import { EmptyRoom } from '../components/EmptyRoom'
import { FilmCredits } from '../components/FilmMeta'
import { Poster } from '../components/Poster'
import { Projection } from '../components/Projection'
import { SessionGroups } from '../components/SessionChip'
import { ButtonLink, Section } from '../components/ui'
import WherePlaying from '../components/WherePlaying'
import type { Film } from '../data/catalog'
import { useFilmSessions, useResolvedFilm } from '../data/program'
import { pageTitle } from '../data/site'
import { isPast } from '../lib/format'

export default function FilmPage() {
  const { id } = useParams()
  const { film, loading, program } = useResolvedFilm(id)
  if (loading || !id) return <><title>{pageTitle('Filme')}</title><PageLoader label="Abrindo o filme…" /></>
  if (!film) {
    return (
      <>
        <title>{pageTitle('Filme')}</title>
        <EmptyRoom title="Esse filme não passa nesta cidade.">
          <ButtonLink to="/">Ver o que está em cartaz</ButtonLink>
        </EmptyRoom>
      </>
    )
  }

  return (
    <article>
      <title>{pageTitle(film.title)}</title>
      <Projection key={film.id} program={program} film={film} />
      <div data-light="on">
        <Section className="pt-16 pb-20 sm:pt-24 sm:pb-28">
          <div className="grid gap-x-14 gap-y-8 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
            <Poster film={film} bare sizes="304px" className="max-md:hidden" />
            <div className="min-w-0">
              {film.tagline && <p className="headline mb-6 max-w-[16em] text-[clamp(2.2rem,4.4vw,4rem)]">{film.tagline}</p>}
              <p className="max-w-[44rem] text-xl leading-relaxed">{film.overview}</p>
              <FilmCredits film={film} className="mt-8 max-w-[44rem]" />
            </div>
          </div>
          <div id="sessoes" className="scroll-mt-24 pt-16 sm:pt-24">
            <h2 className="headline text-[clamp(2.6rem,5.6vw,5.4rem)]">{film.id.startsWith('ig-') ? 'Onde passa' : `Sessões no ${program.cinema.name}`}</h2>
            {film.id.startsWith('ig-') ? <WherePlaying filmId={film.id} /> : <DemoSessions film={film} />}
          </div>
        </Section>
      </div>
    </article>
  )
}

function DemoSessions({ film }: { film: Film }) {
  const program = useFilmSessions(film)
  const [picked, setPicked] = useState('')
  const day = program.days.includes(picked) ? picked : program.days[0]
  if (!day) return <p className="mt-6 text-lg">Sem próximas sessões deste filme por aqui.</p>
  return (
    <>
      <DayPicker days={program.days} value={day} onSelect={setPicked} className="mt-8" />
      <div className="mt-6"><SessionGroups sessions={program.on(day).filter((s) => !isPast(s.date, s.time))} film={film.title} /></div>
    </>
  )
}
