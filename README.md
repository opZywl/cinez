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

![Sala 3D do Cinez](docs/screenshots/02-sala.webp)

</div>

## A ideia

Escolher poltrona costuma ser uma grade de quadradinhos: você só descobre se o lugar é bom quando a luz apaga.
No Cinez você escolhe **dentro da sala**: gira a câmera, vê a numeração e, com um clique, **senta na poltrona** para ver a tela exatamente de onde vai assistir.

| | |
|---|---|
| ![Home com filmes em cartaz](docs/screenshots/01-home.webp) | ![Vista da poltrona](docs/screenshots/03-vista-da-poltrona.webp) |
| **Em cartaz** com dados reais do TMDB: backdrops, logos, trailers, classificação indicativa brasileira. | **Vista da tela**: a câmera voa até a poltrona e mostra a sala em primeira pessoa. |
| ![Bomboniere 3D](docs/screenshots/04-bomboniere.webp) | ![Ingresso na tela do cinema](docs/screenshots/05-ingresso.webp) |
| **Bomboniere** com vitrine 3D: o balde muda de tamanho e os combos ganham copos. | **Confirmação**: as luzes da sala apagam e o ingresso com QR code aparece na tela. |

## Funcionalidades

- Filmes em cartaz e próximas estreias no Brasil via TMDB (pt-BR), com fallback para um catálogo de demonstração.
- Sessões, salas e ocupação geradas de forma determinística por filme e horário.
- Sala 3D: girar, zoom, numeração das poltronas, ocupadas x disponíveis, até 8 poltronas por compra.
- Fluxo **Poltronas → Bomboniere → Pagamento → Ingresso**, com carrinho persistido na sessão.
- Conta de demonstração (login simulado) e "Meus ingressos".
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

## Stack

| Camada | Tecnologias |
|---|---|
| UI | React 19, TypeScript, Tailwind CSS v4, React Router |
| 3D e animação | Three.js, React Three Fiber, drei, GSAP (+ ScrollTrigger) |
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

## CI

Todo push e PR na `main` roda o workflow [CI](.github/workflows/ci.yml):

1. `pnpm install --frozen-lockfile`
2. `pnpm typecheck`
3. `pnpm lint`
4. `pnpm build`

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
