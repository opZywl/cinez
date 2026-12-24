import { useState } from 'react'
import { FilmDetails } from '../components/FilmDetails'
import { Projection } from '../components/Projection'
import { RoomPreview } from '../components/RoomPreview'
import { Schedule, type Selection } from '../components/Schedule'
import { SnackBoard } from '../components/SnackBoard'
import { Upcoming } from '../components/Upcoming'
import { useProgram } from '../data/program'

export default function Home() {
  const program = useProgram()
  const [selection, setSelection] = useState<Selection>()
  const { cinema, films } = program
  return (
    <>
      <Projection key={`${cinema.id}-${program.source}`} program={program} onSelect={(film) => setSelection({ film })} />
      <div data-light="on">
        <Schedule program={program} onSelect={setSelection} />
        <Upcoming films={films} premieres={program.source === 'ingresso' ? program.premieres : undefined} onSelect={(film) => setSelection({ film })} />
      </div>
      <RoomPreview />
      <SnackBoard />
      {selection && <FilmDetails {...selection} cinemaId={cinema.id} onClose={() => setSelection(undefined)} />}
    </>
  )
}
