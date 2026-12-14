import { Suspense, lazy, type ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { Navigate, Outlet, RouterProvider, ScrollRestoration, createBrowserRouter, isRouteErrorResponse, useParams, useRouteError } from 'react-router'
import { AuthDialog } from './components/Account'
import { PageLoader } from './components/Checkout'
import { RootLayout } from './components/Layout'
import { Button, ButtonLink } from './components/ui'
import { nextSession } from './data/catalog'
import { queryClient, useFilm } from './data/tmdb'
import { BASE_URL, ROUTER_BASENAME } from './lib/base'
import Home from './pages/Home'

const SeatsPage = lazy(() => import('./pages/SeatsPage'))
const SnacksPage = lazy(() => import('./pages/SnacksPage'))
const PaymentPage = lazy(() => import('./pages/PaymentPage'))
const ConfirmedPage = lazy(() => import('./pages/ConfirmedPage'))
const MyTickets = lazy(() => import('./pages/MyTickets'))

function NotFound() {
  return (
    <section className="grid min-h-[78dvh] place-items-center bg-cover bg-center px-5 py-28 text-center" style={{ backgroundImage: `url("${BASE_URL}sala.webp")` }}>
      <div className="enter">
        <p className="eyebrow">Erro 404</p>
        <h1 className="headline mt-4 text-4xl sm:text-6xl">Essa sala está vazia.</h1>
        <ButtonLink to="/" className="mt-8" variant="accent">Voltar ao início</ButtonLink>
      </div>
    </section>
  )
}

function FilmRedirect() {
  const { id } = useParams()
  const film = useFilm(id)
  if (film.isError) return <Navigate to="/" replace />
  if (!film.data) return <PageLoader />
  const next = nextSession(film.data)
  return <Navigate to={next ? `/compra/${next.id}/assentos` : '/'} replace />
}

function LegacyTickets() {
  const { sessionId } = useParams()
  return <Navigate to={`/compra/${sessionId}/bomboniere`} replace />
}

function RouteError() {
  const error = useRouteError()
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFound />
  const offline = error instanceof TypeError || /dynamically imported module|Failed to fetch|Importing a module/i.test(String(error))
  if (import.meta.env.DEV) console.error(error)
  return (
    <div className="lamp flex min-h-dvh flex-col items-center justify-center gap-6 bg-ink px-6 text-center">
      <p className="eyebrow">{offline ? 'Sem conexão' : 'Algo deu errado'}</p>
      <h1 className="headline max-w-xl text-4xl sm:text-5xl">
        {offline ? 'Não conseguimos falar com o servidor.' : 'Essa tela não carregou.'}
      </h1>
      <p className="max-w-md text-muted">Confira sua conexão e tente novamente em alguns segundos.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={() => location.reload()} variant="accent">Tentar de novo</Button>
        <a href={BASE_URL} className="flex h-11 items-center rounded-full border border-white/15 px-6 text-fg transition hover:border-white/40">
          Voltar ao início
        </a>
      </div>
    </div>
  )
}

const page = (el: ReactNode) => <Suspense fallback={<PageLoader />}>{el}</Suspense>

const router = createBrowserRouter(
  [
    {
      element: <><Outlet /><ScrollRestoration /></>,
      errorElement: <RouteError />,
      children: [
        {
          element: <RootLayout />,
          children: [
            { path: '/', element: <Home /> },
            { path: '/meus-ingressos', element: page(<MyTickets />) },
            { path: '*', element: <NotFound /> },
          ],
        },
        { path: '/filme/:id', element: <FilmRedirect /> },
        { path: '/compra/:sessionId/assentos', element: page(<SeatsPage />) },
        { path: '/compra/:sessionId/ingressos', element: <LegacyTickets /> },
        { path: '/compra/:sessionId/bomboniere', element: page(<SnacksPage />) },
        { path: '/compra/:sessionId/pagamento', element: page(<PaymentPage />) },
        { path: '/compra/:sessionId/confirmado', element: page(<ConfirmedPage />) },
      ],
    },
  ],
  { basename: ROUTER_BASENAME },
)

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <AuthDialog />
    </QueryClientProvider>
  )
}
