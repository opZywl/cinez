import { Suspense, lazy, type ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { Navigate, Outlet, RouterProvider, ScrollRestoration, createBrowserRouter, isRouteErrorResponse, useParams, useRouteError } from 'react-router'
import { AuthDialog } from './components/Account'
import { PageLoader } from './components/Checkout'
import { RootLayout } from './components/Layout'
import { ButtonLink, Section } from './components/ui'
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
    <Section className="flex min-h-[70vh] flex-col items-start justify-center gap-6 pt-24">
      <p className="eyebrow">404</p>
      <h1 className="headline text-5xl">Essa sala está vazia.</h1>
      <ButtonLink to="/">Voltar ao início</ButtonLink>
    </Section>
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
    <div className="flex min-h-dvh flex-col items-start justify-center gap-6 bg-black px-8 sm:px-[12vw]">
      <p className="eyebrow">{offline ? 'Sem conexão' : 'Algo deu errado'}</p>
      <h1 className="headline max-w-xl text-4xl sm:text-5xl">
        {offline ? 'Não conseguimos falar com o servidor.' : 'Essa tela não carregou.'}
      </h1>
      <p className="max-w-md text-muted">Sua compra continua salva. Tente de novo em alguns segundos.</p>
      <div className="flex gap-3">
        <button onClick={() => location.reload()} className="h-11 rounded-full bg-accent px-6 font-medium text-ink transition hover:brightness-110">
          Tentar de novo
        </button>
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
