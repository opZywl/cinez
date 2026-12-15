import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { SITE } from '../data/site'

const email = SITE.socials.find((item) => item.id === 'email')!

const UPDATED = '15 de dezembro de 2026'

const docs: { path: string; label: string; lead: string; sections: { title: string; body: ReactNode }[] }[] = [
  {
    path: '/privacidade',
    label: 'Privacidade',
    lead: 'O que fica no seu navegador e o que sai dele quando você usa o Cinez.',
    sections: [
      {
        title: 'Conta',
        body: 'Nome e e-mail ficam só neste navegador, para mostrar seus ingressos. A senha digitada na entrada não é guardada e não é enviada.',
      },
      {
        title: 'Ingressos e preferências',
        body: 'O ingresso guarda filme, sessão, cinema, poltronas, valor e a data em que foi emitido, junto da conta, neste navegador. A cidade e o cinema que você escolheu também ficam aqui. A compra que ainda não terminou fica só enquanto a aba está aberta.',
      },
      {
        title: 'O que não fazemos',
        body: 'Não há cadastro em servidor, não vendemos dados e não mandamos e-mail. O nome e o e-mail não acompanham a consulta de filme, horário ou poltrona.',
      },
      {
        title: 'Pedidos do navegador',
        body: 'Para montar a página, o navegador pede a programação e o mapa de poltronas, o cartaz e a ficha do filme, o trailer quando você dá play e o mapa da cidade. Esses pedidos identificam a sessão, o filme ou o trecho do mapa, não a sua conta.',
      },
      {
        title: 'Apagar',
        body: 'Saia da conta e, se quiser limpar tudo, apague os dados deste site nas configurações do navegador. Isso remove conta, ingressos e a cidade escolhida deste aparelho.',
      },
      {
        title: 'Contato',
        body: <>Dúvida sobre estes dados: <a href={email.href} className="text-accent hover:underline">{email.href.replace('mailto:', '')}</a>.</>,
      },
    ],
  },
  {
    path: '/termos',
    label: 'Termos',
    lead: 'O combinado para usar o Cinez, escolher poltrona e guardar um ingresso neste navegador.',
    sections: [
      {
        title: 'O site',
        body: 'O Cinez mostra filmes, horários e a sala em 3D para você escolher o lugar. A programação pode mudar. Confira horário, sala e preço no cinema antes de ir.',
      },
      {
        title: 'Pagamento',
        body: 'O pagamento feito aqui é uma simulação. Não há cobrança, não há reserva da poltrona e o ingresso emitido vale só neste navegador. Ele não entra no caixa do cinema.',
      },
      {
        title: 'Conta',
        body: 'A conta serve para guardar os ingressos neste aparelho. Use um e-mail que você reconheça. Quem limpar os dados do navegador perde o que estava salvo aqui.',
      },
      {
        title: 'Uso',
        body: 'Use o site como visitante. Não tente derrubar o serviço, automatizar consulta em volume ou interferir na programação e no mapa de poltronas.',
      },
      {
        title: 'Estas páginas',
        body: 'Privacidade, termos e cookies podem ser atualizados. A data no topo de cada página é a versão vigente. Seguir usando o site depois de uma mudança vale como aceite.',
      },
    ],
  },
  {
    path: '/cookies',
    label: 'Cookies',
    lead: 'O Cinez não usa cookie de anúncio nem de medição de visita.',
    sections: [
      {
        title: 'O que fica gravado',
        body: 'A conta, os ingressos, a cidade e o cinema escolhidos ficam no armazenamento do próprio navegador. A compra em andamento fica na sessão e acaba quando a aba fecha.',
      },
      {
        title: 'Como limpar',
        body: 'Nas configurações do navegador, em dados de sites, apague o que o Cinez guardou. Não há um painel de cookies porque não colocamos rastreio na página.',
      },
    ],
  },
]

export default function LegalPage() {
  const { pathname } = useLocation()
  const doc = docs.find((item) => item.path === pathname) ?? docs[0]
  return (
    <article className="mx-auto max-w-3xl px-5 pt-28 pb-20 sm:px-8">
      <nav aria-label="Documentos" className="flex flex-wrap gap-2">
        {docs.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            aria-current={item.path === doc.path ? 'page' : undefined}
            className="rounded-full border border-line px-3 py-1.5 text-sm text-muted transition hover:border-accent/50 aria-[current=page]:border-accent aria-[current=page]:bg-accent/10 aria-[current=page]:text-accent"
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <h1 className="headline mt-8 text-4xl sm:text-5xl">{doc.label}</h1>
      <p className="mt-3 text-sm text-subtle">Atualizado em {UPDATED}</p>
      <p className="mt-6 text-lg leading-relaxed text-muted">{doc.lead}</p>
      <div className="mt-10 space-y-8">
        {doc.sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-lg font-semibold text-fg">{section.title}</h2>
            <p className="mt-2 leading-relaxed text-muted">{section.body}</p>
          </section>
        ))}
      </div>
    </article>
  )
}
