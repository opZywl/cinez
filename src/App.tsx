import { Suspense, lazy, type ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { Navigate, Outlet, RouterProvider, ScrollRestoration, createBrowserRouter, isRouteErrorResponse, useMatches, useParams, useRouteError } from 'react-router'
import { AuthDialog } from './components/Account'
import { PageLoader } from './components/Checkout'
import { EmptyRoom } from './components/EmptyRoom'
import { RootLayout } from './components/Layout'
import { buttonClass } from './components/buttonClass'
import { Button, ButtonLink } from './components/ui'
import { pageTitle } from './data/site'
import { queryClient } from './data/tmdb'
import { BASE_URL, ROUTER_BASENAME } from './lib/base'
import Home from './pages/Home'

const SeatsPage = lazy(() => import('./pages/SeatsPage'))
const SnacksPage = lazy(() => import('./pages/SnacksPage'))
const PaymentPage = lazy(() => import('./pages/PaymentPage'))
const ConfirmedPage = lazy(() => import('./pages/ConfirmedPage'))
const MyTickets = lazy(() => import('./pages/MyTickets'))
const FilmPage = lazy(() => import('./pages/FilmPage'))
const LegalPage = lazy(() => import('./pages/LegalPage'))
const TicketPage = lazy(() => import('./pages/TicketPage'))

function NotFound() {
  return (
    <>
      <title>{pageTitle('Página não encontrada')}</title>
      <EmptyRoom title="Essa sala está vazia.">
        <ButtonLink to="/">Ver os filmes em cartaz</ButtonLink>
      </EmptyRoom>
    </>
  )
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
    <>
      <title>{pageTitle(offline ? 'Sem conexão' : 'Erro')}</title>
      <EmptyRoom
        title={offline ? 'O filme parou no meio.' : 'Essa tela não carregou.'}
        text={offline ? 'Não conseguimos falar com o servidor. Confira sua conexão e tente de novo.' : 'Tente de novo em alguns segundos.'}
      >
        <Button onClick={() => location.reload()}>Tentar de novo</Button>
        <a href={BASE_URL} className={`${buttonClass({ variant: 'film' })} hover:bg-carbon! hover:text-white!`}>Voltar ao início</a>
      </EmptyRoom>
    </>
  )
}

type RouteHandle = { title?: string }

function RouteTitle() {
  const name = useMatches().map((m) => (m.handle as RouteHandle | undefined)?.title).findLast(Boolean)
  return name ? <title>{pageTitle(name)}</title> : null
}

const page = (el: ReactNode) => <Suspense fallback={<PageLoader />}>{el}</Suspense>

const router = createBrowserRouter(
  [
    {
      element: <><RouteTitle /><Outlet /><ScrollRestoration /></>,
      errorElement: <RouteError />,
      children: [
        {
          element: <RootLayout />,
          children: [
            { path: '/', element: <Home />, handle: { title: 'Início' } },
            { path: '/filme/:id', element: page(<FilmPage />) },
            { path: '/meus-ingressos', element: page(<MyTickets />), handle: { title: 'Meus ingressos' } },
            { path: '/ingresso/:code', element: page(<TicketPage />), handle: { title: 'Ingresso' } },
            { path: '/privacidade', element: page(<LegalPage />), handle: { title: 'Privacidade' } },
            { path: '/termos', element: page(<LegalPage />), handle: { title: 'Termos' } },
            { path: '/cookies', element: page(<LegalPage />), handle: { title: 'Cookies' } },
            { path: '*', element: <NotFound /> },
          ],
        },
        { path: '/compra/:sessionId/assentos', element: page(<SeatsPage />), handle: { title: 'Poltronas' } },
        { path: '/compra/:sessionId/ingressos', element: <LegacyTickets />, handle: { title: 'Bomboniere' } },
        { path: '/compra/:sessionId/bomboniere', element: page(<SnacksPage />), handle: { title: 'Bomboniere' } },
        { path: '/compra/:sessionId/pagamento', element: page(<PaymentPage />), handle: { title: 'Pagamento' } },
        { path: '/compra/:sessionId/confirmado', element: page(<ConfirmedPage />), handle: { title: 'Compra confirmada' } },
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
