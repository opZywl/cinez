const fold = (value: string) => value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '')

export function matchFilm<T extends { title: string; originalTitle?: string }>(films: T[], query: string) {
  const q = fold(query.trim())
  if (q.length < 2) return films
  return films.filter((film) => fold(film.title).includes(q) || fold(film.originalTitle ?? '').includes(q))
}
