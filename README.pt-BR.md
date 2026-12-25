<div align="center">
<img src="docs/assets/cinez-banner.svg" alt="Cinez: um cinema visto da última fila. O filme da tela muda, a luz da sala acompanha e uma poltrona amarela marca a sessão escolhida" width="100%">
<h3>Ingresso de cinema em que você vê a tela da sua poltrona antes de escolher.</h3>
<p>Sessões reais e mapas de poltronas ao vivo de cinemas do Brasil, em uma sala 3D que roda no navegador.</p>

<a href="https://github.com/opZywl/cinez/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/opZywl/cinez/ci.yml?branch=main&label=build&color=dc2a13&style=flat-square&labelColor=0f0d10" alt="Build"></a>
<a href="https://cinez-yzy.vercel.app"><img src="https://img.shields.io/badge/testar-online-dc2a13?style=flat-square&labelColor=0f0d10" alt="Testar online"></a>
<img src="https://img.shields.io/badge/React-19-dc2a13?style=flat-square&labelColor=0f0d10" alt="React 19">
<img src="https://img.shields.io/badge/Three.js-0.187-dc2a13?style=flat-square&labelColor=0f0d10" alt="Three.js 0.187">
<a href="LICENSE"><img src="https://img.shields.io/badge/licen%C3%A7a-MIT-dc2a13?style=flat-square&labelColor=0f0d10" alt="Licença MIT"></a>

Abrir: <a href="https://cinez-yzy.vercel.app">cinez-yzy.vercel.app</a><br>
Só a sala de demonstração, no GitHub Pages: <a href="https://opzywl.github.io/cinez/">opzywl.github.io/cinez</a><br>
Read in <a href="README.md">English</a><br>
</div>

## Demonstração
<p align="center">
<img src="docs/assets/demo.webp" alt="Da página inicial até a sala 3D: a câmera senta em uma poltrona, olha para a tela, e a compra termina em um ingresso com QR Code" width="100%">
</p>

<p align="center"><sub>Gravado no site, na sala de demonstração. Os seis filmes são fictícios, e os cartazes foram feitos para o Cinez.</sub></p>

## A ideia
Os sites de ingresso mostram a sala como uma grade de quadradinhos, e você só descobre como é a sua poltrona quando a luz apaga. O Cinez lê o mapa do próprio cinema, monta aquela sala em 3D e deixa você sentar em qualquer lugar livre antes de escolher.

| De verdade, do Ingresso.com | Demonstração |
|---|---|
| Filmes, sessões, salas e preços | Preços da bomboniere |
| Formato de cada sala e tipos de poltrona | Conta e pagamento |
| Quais poltronas estão ocupadas agora | Ingresso e QR Code |

Nada é cobrado e nenhuma poltrona é reservada. Para comprar de verdade, cada sessão tem o link da página dela no Ingresso.com.

## Do cartaz ao ingresso
<table>
<tr>
<td width="50%"><img src="docs/assets/01-inicio.webp" alt="Página inicial: o filme ocupa a tela de um cinema, e as poltronas da primeira fila levam os horários das sessões"></td>
<td width="50%"><img src="docs/assets/02-sala.webp" alt="Sala 3D vista de cima, com poltronas numeradas, as ocupadas em cinza e duas escolhidas em amarelo"></td>
</tr>
<tr>
<td valign="top"><b>1. Escolha o filme e o horário.</b> As próximas sessões ficam na primeira fila. Mais abaixo dá para buscar por filme ou por horário, filtrar por idioma, formato ou período e comparar o mesmo filme entre os cinemas.</td>
<td valign="top"><b>2. Entre na sala.</b> Arraste para olhar em volta e clique em uma poltrona para escolher. A sala tem as mesmas filas, corredores e tipos de poltrona da real. Prefere o mapa plano? Mude para <b>Mapa</b>.</td>
</tr>
<tr>
<td><img src="docs/assets/03-vista.webp" alt="A tela vista de uma poltrona no meio da sala"></td>
<td><img src="docs/assets/04-bomboniere.webp" alt="Bomboniere com um balde de pipoca em 3D, um letreiro com os preços e o pedido"></td>
</tr>
<tr>
<td valign="top"><b>3. Sente antes de escolher.</b> A câmera vai até a poltrona e olha para a tela. Arraste para olhar em volta, depois fique com ela ou tente outra.</td>
<td valign="top"><b>4. Passe na bomboniere.</b> Na sala de demonstração, escolha pipoca, bebidas e combos. Os cinemas reais vendem no balcão: neles o site só avisa que tem bomboniere, ou pula esta etapa.</td>
</tr>
<tr>
<td><img src="docs/assets/05-pagamento.webp" alt="Página de pagamento com inteira e meia-entrada e o pedido impresso em papel"></td>
<td><img src="docs/assets/06-ingresso.webp" alt="Ingresso de papel com o filme, a sessão, as poltronas e um QR Code no canhoto vermelho"></td>
</tr>
<tr>
<td valign="top"><b>5. Pague sem pagar.</b> Escolha inteira ou meia e use a conta de demonstração. As poltronas são conferidas uma última vez antes de o ingresso sair.</td>
<td valign="top"><b>6. Guarde o ingresso.</b> Coloque no calendário, compartilhe a sessão ou mande para a tela de bloqueio. Ele também abre sem internet.</td>
</tr>
</table>

<p align="center">
<img src="docs/assets/celular.webp" alt="Cinez no celular: página inicial, mapa de poltronas, bomboniere e ingresso" width="100%">
</p>

## Como usar
Você precisa do Windows com [Git](https://git-scm.com/download/win), [Node.js 22.12](https://nodejs.org) ou mais novo e Google Chrome.

```bat
git clone https://github.com/opZywl/cinez.git
cd cinez
.\abrir.cmd
```

O `abrir.cmd` confere o ambiente, instala o que faltar, sobe o site, espera ele responder e abre no Chrome. Na primeira vez leva um ou dois minutos. Sem o Git, baixe o [.zip do projeto](https://github.com/opZywl/cinez/archive/refs/heads/main.zip), extraia e abra o `abrir.cmd`.

| Comando | O que faz |
|---|---|
| `.\abrir.cmd` | Sobe o site para desenvolver. O que você salvar aparece na página na hora. |
| `.\abrir.cmd producao` | Compila e serve a versão final, a mesma que vai para o ar. |
| `.\abrir.cmd ajuda` | Mostra as opções. |

O endereço é `http://localhost:4173`, ou a próxima porta livre. No macOS e no Linux, rode `node ferramentas/abrir.mjs` e abra o endereço que ele mostrar.

### Filmes da sala de demonstração
Não precisa de chave: os cinemas e as sessões vêm do Ingresso.com, e a sala de demonstração tem seis filmes próprios. Para encher essa sala com os filmes em cartaz no Brasil, crie um token grátis no [TMDB](https://www.themoviedb.org/settings/api), copie o `.env.example` para `.env` e cole lá:

```ini
TMDB_TOKEN=seu_token
```

O token fica no servidor. Ele nunca vai para o navegador nem para o git.

## Como funciona
```mermaid
flowchart LR
  A[Navegador<br>React e Three.js] -- /api/ingresso --> B[Função na borda<br>valida, enxuga e guarda em cache]
  B --> C[Ingresso.com<br>sessões e mapas de poltronas]
  A -- /api/tmdb --> D[Função na borda<br>guarda o token]
  D --> E[TMDB<br>filmes da sala de demonstração]
  A --> F[Só neste navegador<br>conta, ingressos e cinema]
```

Não há banco de dados. No desenvolvimento, o próprio Vite responde a essas rotas, e nada mais precisa ser iniciado.

| Rota | Devolve | Cache compartilhado |
|---|---|---|
| `/api/ingresso/estados` | Estados e cidades com cinema | 5 minutos |
| `/api/ingresso/catalogo/:cidade` | Filmes, estreias e cinemas de uma cidade | 5 minutos |
| `/api/ingresso/programacao/:cinema` | Filmes e sessões de um cinema | 5 minutos |
| `/api/ingresso/sessao/:sessao` | Uma sessão, com o filme | 5 minutos |
| `/api/ingresso/assentos/:sessao` | Mapa de poltronas | 8 segundos |
| `/api/ingresso/conferencia/:sessao` | Mapa de poltronas, direto da origem | nenhum |
| `/api/tmdb/*` | TMDB, com o token posto no servidor | 30 minutos |

### Poltrona que não mente
- O mapa se atualiza a cada 15 segundos com a sala aberta.
- Ao **continuar** e ao **pagar**, o site pede o mapa de novo, sem cache nenhum. Se alguém pegou a sua poltrona nesse meio-tempo, ele diz qual foi e leva você de volta para escolher outra.
- Uma situação que o Cinez não conhece conta como indisponível, nunca como livre.
- Namoradeira, VIP, espaço para cadeirante, acompanhante, assento largo e simulador de movimento mantêm o tipo e a cor. Os que são reservados para alguém perguntam antes de entrar na escolha.

### A sala 3D
A sala sai do mapa de poltronas: filas, degraus, corredores e largura, com a tela no tamanho que combina. O mapa traz posições, e não metros, então as distâncias são uma estimativa. Não há arquivo de modelo 3D: poltronas, paredes e cortinas são desenhadas pelo código.

- **O filme ilumina a sala.** A imagem da tela vira uma grade de 24 × 10 cores, e a tela funciona como uma lâmpada grande. Cada ponto do piso, das paredes e das poltronas calcula quanto dessa luz chega nele, por isso a sala muda junto com o filme.
- **Cada tipo de poltrona tem a sua forma.** Comum, namoradeira, larga e com movimento são diferentes entre si, e o espaço para cadeirante é marcado no chão.
- **A câmera se ajusta à sala.** Ela calcula o ângulo e a distância que mostram todas as filas e a tela, no celular ou em um monitor largo. Da poltrona, a lente abre só o bastante para a tela caber inteira.
- **É leve.** A sala de demonstração, com 120 lugares, usa 9 chamadas de desenho. Uma real com 398 usa 11. As duas levam menos de 3 ms por quadro em um notebook com placa integrada (Intel Iris Xe).

### Melhores lugares
O botão **Melhores lugares** procura poltronas livres lado a lado, na mesma fila e sem corredor no meio. Entre todos os grupos que servem, fica com o mais perto do centro da sala, a 62% do caminho entre a tela e o fundo.

### Ingresso sem sinal
Um service worker guarda as páginas do ingresso no navegador. Depois da primeira visita com internet, **Meus ingressos** abre sem rede, com QR Code e tudo.

## Deixe do seu jeito
| Para mudar | Edite |
|---|---|
| Cinemas que já vêm prontos | [`src/data/cinemas.ts`](src/data/cinemas.ts): o id e o id da cidade estão na API do Ingresso.com |
| Filmes, horários e preços da sala de demonstração | [`src/data/catalog.ts`](src/data/catalog.ts): `LOCAL_FILMS` e `TICKET_PRICES` |
| Cardápio da bomboniere | `SNACKS`, no mesmo arquivo |
| Filas e poltronas da sala de demonstração | [`src/three/layout.ts`](src/three/layout.ts): `DEMO_LAYOUT` |
| Luz e materiais da sala 3D | [`src/three/roomMood.ts`](src/three/roomMood.ts) |
| Cores e fontes do site | `@theme`, em [`src/index.css`](src/index.css) |
| Cor de cada tipo de poltrona | [`src/data/seats.ts`](src/data/seats.ts) |
| Nome, endereço e links | [`src/data/site.ts`](src/data/site.ts) e [`index.html`](index.html) |
| Logo e ícones | [`src/lib/mark.ts`](src/lib/mark.ts), depois `pnpm icons` |

Os cartazes ficam em `public/cartazes` (2:3) e as cenas em `public/cenas` (2.39:1). O [docs/arte.md](docs/arte.md) diz de onde vem cada imagem e como refazer.

## Coloque o seu no ar
Na **Vercel** funciona tudo, inclusive as sessões reais:

1. Faça um fork do repositório e [importe na Vercel](https://vercel.com/new). A configuração já está no `vercel.json`.
2. Se quiser os filmes do TMDB na sala de demonstração, adicione `TMDB_TOKEN` nas variáveis de ambiente do projeto.
3. Publique. Cada push na `main` publica de novo.

O **GitHub Pages** não tem função de servidor, por isso só mostra a sala de demonstração:

1. No seu fork, abra Settings > Pages e escolha **GitHub Actions** como origem.
2. Se o repositório tiver outro nome, mude o `BASE_PATH` em [`.github/workflows/pages.yml`](.github/workflows/pages.yml).
3. Faça push na `main`.

## Desenvolvimento
Rode o `.\abrir.cmd` uma vez antes de tudo: ele instala o que os comandos abaixo precisam. Eles usam o pnpm. Se você não tem, rode `npm install -g pnpm@9`.

| Comando | O que faz |
|---|---|
| `pnpm dev` | Site com recarga ao salvar |
| `pnpm build` | Confere os tipos e compila em `dist` |
| `pnpm typecheck` | Tipos do site, das funções e dos testes |
| `pnpm lint` | oxlint |
| `pnpm test` | Testes de unidade, com os mapas salvos de cinco salas reais |
| `pnpm test:e2e` | Compra inteira no Chromium, ingresso sem internet e poltrona perdida no último segundo |
| `pnpm test:real` | Compra com uma sessão que está à venda agora |
| `pnpm icons` | Redesenha o favicon e os ícones do app a partir do logo |
| `pnpm captures` | Refaz as fotos desta página e do site |

Os testes de navegador precisam de `pnpm exec playwright install --only-shell chromium` uma vez e de um `pnpm build` antes. O [CI](.github/workflows/ci.yml) roda tudo a cada push e, uma vez por dia, faz a compra simulada em uma sessão real para descobrir se o Ingresso.com mudou alguma coisa.

```
abrir.cmd            confere, instala e abre o site
api/                 funções na borda: Ingresso.com, TMDB e imagens
src/pages/           um arquivo por tela
src/components/      programação, mapa, ingresso e o resto da interface
src/three/           sala 3D: poltronas, tela, luz e câmera
src/data/            cinemas, filmes da demonstração, tipos de poltrona e consultas
src/store/           compra, conta e cinema escolhido
src/lib/             melhores lugares, filtros, calendário e formatação
scripts/             ícones, fontes, ingresso offline e imagens
tests/               testes de unidade e de navegador, com mapas salvos
```

## Resolução de problemas
- **A programação não carrega:** o Ingresso.com pode estar fora do ar ou ter mudado o formato. A sala de demonstração continua funcionando. Na Vercel, procure por `ingresso.error`, `ingresso.unknown_status` e `ingresso.unknown_type` nos logs.
- **A sala 3D está lenta ou preta:** ligue a aceleração de hardware nas configurações do navegador, ou use o **Mapa**. Com economia de dados ligada, ou sem WebGL, o mapa abre sozinho.
- **A sala de demonstração só tem seis filmes:** falta o `TMDB_TOKEN`, ou ele está errado. Depois de mudar o `.env`, feche a janela e abra o `abrir.cmd` de novo.
- **A versão do GitHub Pages não tem cinemas reais:** é esperado, porque o Pages não roda função de servidor.
- **Outra coisa falhou no `abrir.cmd`:** a saída completa fica em `abrir.log`, na pasta do projeto.

## Contribuir
Problemas, ideias e pull requests são bem-vindos. Veja [como contribuir](docs/pt-BR/CONTRIBUTING.md), o [código de conduta](docs/pt-BR/CODE_OF_CONDUCT.md) e a [política de segurança](docs/pt-BR/SECURITY.md).

## Licença
O código e a arte original são abertos, sob a [licença MIT](LICENSE). As fontes são a [Special Gothic](https://fonts.google.com/specimen/Special+Gothic) e a [Special Gothic Condensed One](https://fonts.google.com/specimen/Special+Gothic+Condensed+One), sob a SIL Open Font License.

Cartazes, nomes e fotos dos filmes reais são dos seus donos. Este produto usa a API do TMDB, mas não é endossado nem certificado pelo [TMDB](https://www.themoviedb.org/). O Cinez não tem ligação com o Ingresso.com nem com os cinemas que aparecem nele.

<p align="center">
<img src="docs/assets/cinez-icon.svg" alt="Poltrona vermelha de cinema que abre e acende" width="96"><br>
<sub>Criado por <a href="https://lucas-lima.xyz">Lucas Lima (Zywl)</a> · <a href="https://github.com/opZywl">@opZywl</a></sub>
</p>
