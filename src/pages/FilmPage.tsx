import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Play } from 'lucide-react'
import { FilmMeta } from '../components/FilmDetails'
import { PageLoader } from '../components/Checkout'
import { Poster } from '../components/Poster'
import { Button, ButtonLink } from '../components/ui'
import WherePlaying from '../components/WherePlaying'
import { sessionLabel, type Film } from '../data/catalog'
import { useFilmSessions, useResolvedFilm } from '../data/program'
import { brl, isPast } from '../lib/format'

export default function FilmPage() {
  const { id } = useParams()
  const { film, loading, cinema } = useResolvedFilm(id)
  const [watching, setWatching] = useState(false)
  if (loading || !id) return <PageLoader label="Abrindo o filme…" />
  if (!film) {
    return (
      <section className="mx-auto grid min-h-[70dvh] max-w-lg place-items-center px-5 pt-24 text-center">
        <div>
          <p className="eyebrow">Filme</p>
          <h1 className="headline mt-3 text-4xl">Não encontramos esse filme nesta cidade.</h1>
          <ButtonLink to="/" variant="accent" className="mt-8">Voltar à programação</ButtonLink>
        </div>
      </section>
    )
  }

  return (
    <article className="mx-auto max-w-[1100px] px-5 pt-24 pb-20 sm:px-8">
      <Link to="/#em-cartaz" className="text-sm text-accent hover:underline">← Programação</Link>
      <div className="mt-6 grid items-start gap-8 md:grid-cols-[220px_1fr]">
        <Poster film={film} className="mx-auto w-52 shadow-2xl md:w-full" />
        <div>
          <h1 className="headline text-4xl sm:text-5xl">{film.title}</h1>
          {film.originalTitle && <p className="mt-2 text-subtle">{film.originalTitle}</p>}
          <FilmMeta film={film} />
          {(film.country || film.distributor || film.presale || film.reexhibition) && (
            <p className="mt-3 text-sm text-subtle">{[film.presale && 'Pré-venda', film.reexhibition && 'Reexibição', film.country, film.distributor].filter(Boolean).join(' · ')}</p>
          )}
          {film.tagline && <p className="serif-accent mt-5 text-lg text-accent-soft">{film.tagline}</p>}
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{film.overview}</p>
          {film.ratingNote && <p className="mt-2 text-sm text-muted">{film.ratingNote}</p>}
          {film.director && <p className="mt-3 text-sm"><span className="mr-2 text-subtle">Direção</span>{film.director}</p>}
          {!!film.cast.length && <p className="mt-1 text-sm"><span className="mr-2 text-subtle">Elenco</span>{film.cast.join(', ')}</p>}
          {film.trailer && (
            <Button variant="ghost" size="sm" className="mt-5" onClick={() => setWatching((value) => !value)}>
              <Play size={14} />{watching ? 'Fechar trailer' : 'Assistir ao trailer'}
            </Button>
          )}
        </div>
      </div>
      {watching && film.trailer && (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${film.trailer}?autoplay=1&rel=0`}
          title={`Trailer de ${film.title}`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="mt-8 aspect-video w-full rounded-3xl bg-black"
        />
      )}
      {film.id.startsWith('ig-') ? <WherePlaying filmId={film.id} /> : <DemoSessions film={film} cinemaName={cinema.name} />}
    </article>
  )
}

function DemoSessions({ film, cinemaName }: { film: Film; cinemaName: string }) {
  const program = useFilmSessions(film)
  const day = program.days[0]
  const times = day ? program.on(day).filter((session) => !isPast(session.date, session.time)) : []
  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold">Sessões no {cinemaName}</h2>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {times.map((session) => (
          <Link key={session.id} to={`/compra/${session.id}/assentos`} className="rounded-xl border border-line bg-surface p-3 hover:border-accent/60">
            <span className="block text-lg font-semibold text-accent tabular-nums">{session.time}</span>
            <span className="block text-xs text-muted">{sessionLabel(session)}{session.price ? ` · ${brl(session.price)}` : ''}</span>
          </Link>
        ))}
        {!times.length && <p className="text-sm text-muted">Sem próximas sessões deste filme por aqui.</p>}
      </div>
    </section>
  )
}
