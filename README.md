<div align="center">

# Cinez

**Compra de ingressos de cinema com escolha de poltrona dentro da sala, em 3D.**

Projeto de portfólio por [Lucas Lima](https://lucas-lima.xyz) ([@opZywl](https://github.com/opZywl)): um cinema fictício com filmes reais em cartaz (API do TMDB), uma sala 3D procedural no navegador e um fluxo de compra completo, da poltrona ao ingresso com QR code.

[Live](https://cinez-yzy.vercel.app) · [GitHub Pages](https://opzywl.github.io/cinez/) · [Portfolio](https://lucas-lima.xyz) · [GitHub](https://github.com/opZywl/cinez)

![React](https://img.shields.io/badge/React_19-20232a?logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-000?logo=threedotjs&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-0ae448?logo=greensock&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646cff?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0f172a?logo=tailwindcss&logoColor=38bdf8)

![Vitrine do Cinez](docs/screenshots/01-home.webp)

</div>

## A ideia

Escolha um filme na vitrine, consulte os horários e entre na sala. Antes de marcar as poltronas, dá para comparar a vista da tela de qualquer um dos 120 lugares. Na página inicial, as prévias de C3, F6 e J10 mostram a diferença entre a frente, o centro e o fundo.

As capturas usam o catálogo de demonstração, com seis filmes fictícios. Os [cartazes e as cenas panorâmicas](docs/arte.md) foram criados para o Cinez.

| | |
|---|---|
| ![Poltronas numeradas da sala 3D](docs/screenshots/02-sala.webp) | ![Vista da poltrona](docs/screenshots/03-vista-da-poltrona.webp) |
| **Sala 3D** com iluminação lateral, cortinas de veludo e projeção do filme escolhido. | **Vista da tela** a partir da poltrona selecionada, com controle da câmera. |
| ![Bomboniere 3D](docs/screenshots/04-bomboniere.webp) | ![Ingresso na tela do cinema](docs/screenshots/05-ingresso.webp) |
| **Bomboniere** com balde e copos em 3D. Arraste para girar o combo. | **Ingresso digital** com cartaz, dados da sessão, poltronas e QR code. |

## Funcionalidades

- Programação real de cinco cinemas de Campinas e Hortolândia (Cinemark Iguatemi, Kinoplex Dom Pedro, Cinesystem Hortolândia, Cine Araújo Bandeiras e Cinépolis Campinas Shopping) via API de conteúdo do Ingresso.com: filmes, horários, salas, formatos e preços, com link para a compra de verdade.
- Sala de demonstração com filmes em cartaz e próximas estreias no Brasil via TMDB (pt-BR), com fallback para um catálogo próprio. Ali, sessões e salas são geradas de forma determinística por filme e horário.
- Mapa real das salas desses cinemas, com o formato de cada sala, numeração, ocupação ao vivo (atualizada a cada 15 segundos) e poltronas especiais: cadeirante, acompanhante, pessoa obesa, mobilidade reduzida, namoradeira, VIP e D-Box. As poltronas são conferidas de novo ao continuar e antes de pagar.
- A compra é de demonstração em todos os cinemas. Nenhuma cobrança é feita e nenhuma poltrona é reservada no Ingresso.com.
- Programação por filme ou horário e seleção de até oito poltronas por compra (ou o limite da sessão no Ingresso.com).
- **Onde passa** compara horários do mesmo filme nos cinco cinemas, com filtros de idioma, 3D, VIP e período.
- **Melhores lugares** sugere poltronas contíguas perto do centro. O mapa 2D tem numeração opcional e abre por padrão com a economia de dados ativa.
- O ingresso pode ser adicionado ao calendário (.ics). O compartilhamento envia os detalhes da sessão sem o código do ingresso. Após a primeira abertura online no build de produção, “Meus ingressos” avisa quando os ingressos e QR codes estão disponíveis offline neste navegador.
- Sala 3D montada a partir do mapa real, com zoom, numeração e vista em primeira pessoa. O mapa 2D também funciona em navegadores sem WebGL.
- Fluxo **Poltronas → Bomboniere → Pagamento → Ingresso**, com carrinho persistido na sessão.
- Conta de demonstração em um clique e ingressos salvos localmente por perfil. Os dados de acesso são fictícios.
- Transições entre telas com a View Transitions API.
- Acessível: navegação por teclado, `aria-*` e respeito a `prefers-reduced-motion`.

## Performance

3D na web só encanta se for leve. As principais decisões:

- **Sala 100% procedural**: nenhum modelo 3D ou HDRI baixado; o ambiente de reflexo é gerado com `Lightformer`.
- **120 poltronas em 1 draw call**: as peças são unidas numa geometria e desenhadas com `InstancedMesh`.
- **Raycast barato**: o clique testa uma malha invisível de caixas simples, não a poltrona detalhada.
- **Sem re-render do React por quadro**: cores e animações são interpoladas no `useFrame`.
- **Efeitos sem pós-processamento**: fachos de luz e brilho da tela são planos aditivos.
- **Qualidade adaptativa**: `PerformanceMonitor` + `AdaptiveDpr` baixam a resolução se o FPS cair.
- **Code splitting**: a home não baixa o three.js; o 3D só carrega ao entrar na sala.
- **Token protegido**: a API do TMDB é chamada por um proxy (Vite em dev, função Edge na Vercel), então a chave nunca vai para o navegador.
- **Programação enxuta**: a função Edge do Ingresso.com só atende os cinemas liberados e reduz a programação de até 1,7 MB para poucos KB por cinema, com cache de 5 minutos na borda.

## Stack

| Camada | Tecnologias |
|---|---|
| UI | React 19, TypeScript, Tailwind CSS v4, React Router |
| 3D e animação | Three.js, React Three Fiber, drei, GSAP, Web Animations API |
| Estado e dados | Zustand (persistido), TanStack React Query, API do TMDB |
| Build e deploy | Vite, oxlint, Vercel (SPA + Edge Function) |

## Estrutura

```
api/tmdb.ts        Função Edge (Vercel) que repassa chamadas ao TMDB com o token do servidor
src/
  pages/           Telas: Home, Poltronas, Bomboniere, Pagamento, Confirmação, Meus ingressos
  components/      UI compartilhada (layout, checkout, ingresso, conta)
  three/           Cena 3D: sala, poltronas, tela, luzes, câmera, vitrine da bomboniere
  data/            Catálogo, sessões, site/redes e integração com o TMDB
  store/           Estado global (compra e conta) com Zustand
  lib/             Utilitários (formatação, animações de scroll)
docs/screenshots/  Imagens do README
```

## Rodando localmente

Requisitos: Node 20+ e pnpm.

```bash
pnpm install
echo "TMDB_TOKEN=seu_token" > .env.local   # opcional
pnpm dev
```

Sem `TMDB_TOKEN`, o site funciona com um catálogo fictício de demonstração.
O token pode ser criado gratuitamente em [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api).

| Script | O que faz |
|---|---|
| `pnpm dev` | Servidor de desenvolvimento |
| `pnpm build` | Checagem de tipos + build de produção |
| `pnpm preview` | Serve o build localmente |
| `pnpm lint` | Lint com oxlint |
| `pnpm test` | Testes unitários com Vitest e mapas salvos das cinco redes |
| `pnpm test:e2e` | Compra de demonstração, acesso offline, comparação de sessões e perda de poltrona |
| `pnpm test:real` | Compra simulada com programação e poltronas reais |

Antes dos testes de navegador, rode `pnpm exec playwright install --only-shell chromium` e `pnpm build`. O Playwright inicia o preview automaticamente.

## CI

O [CI](.github/workflows/ci.yml) roda tipos, lint, testes unitários, build e Playwright em cada push e PR para a `main`. Às 13h17 UTC, o teste diário usa uma sessão real. A execução manual inclui ambos os cenários. Falhas deixam rastros e capturas no GitHub Actions por cinco dias.

Os mapas vêm de `api.ingresso.com/v1`, uma integração sem contrato público garantido, separada da API de conteúdo. A CDN pode compartilhar a ocupação por 8 segundos. Ao avançar e ao simular o pagamento, a disponibilidade é consultada sem cache. Procure por `ingresso.error`, `ingresso.unknown_status` e `ingresso.unknown_type` nos logs da Vercel para investigar mudanças no formato ou falhas do serviço.

O workflow [GitHub Pages](.github/workflows/pages.yml) publica o build estático em **[opzywl.github.io/cinez](https://opzywl.github.io/cinez/)** (`BASE_PATH=/cinez/`). Sem a Edge Function do TMDB, o Pages usa o catálogo de demonstração.

Dependabot atualiza npm e GitHub Actions em [`.github/dependabot.yml`](.github/dependabot.yml).

## Deploy

### Vercel (produção com TMDB)

Live em **[cinez-yzy.vercel.app](https://cinez-yzy.vercel.app)**.

O `vercel.json` define framework Vite, build com pnpm, `dist` como output, rewrites da SPA, proxy das imagens do TMDB, função Edge em `api/tmdb` e headers de cache/segurança. Defina `TMDB_TOKEN` no projeto.

### GitHub Pages (espelho estático)

Live em **[opzywl.github.io/cinez](https://opzywl.github.io/cinez/)**, via Actions em todo push na `main`.

## Autor

**Lucas Lima** · [@opZywl](https://github.com/opZywl)

- Portfolio: [lucas-lima.xyz](https://lucas-lima.xyz)
- GitHub: [github.com/opZywl](https://github.com/opZywl)
- LinkedIn: [linkedin.com/in/lucsp-lima](https://www.linkedin.com/in/lucsp-lima/)
- Instagram: [@lucsp.lima](https://instagram.com/lucsp.lima)
- X: [@lucsp_lima](https://x.com/lucsp_lima)
- Discord: [convite](https://discord.com/invite/3XRFGeqEYD)
- Email: [contato@lucas-lima.dev](mailto:contato@lucas-lima.dev)

## Créditos

Dados e imagens de filmes fornecidos pelo [TMDB](https://www.themoviedb.org/). Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.
Cinez é um cinema fictício: nenhum pagamento é processado e nenhum dado pessoal é enviado a servidores.
