[![EN](https://img.shields.io/badge/lang-EN-blue)](../../CONTRIBUTING.md) [![PT-BR](https://img.shields.io/badge/lang-PT--BR-green)](CONTRIBUTING.md)

# Como contribuir

Obrigado pelo interesse no Cinez! Bugs, ideias e pull requests são bem-vindos.

## Antes de começar

- **Encontrou um problema ou tem uma ideia?** Abra uma [issue](https://github.com/opZywl/cinez/issues/new/choose) usando um dos modelos.
- **Encontrou uma falha de segurança?** Não abra issue pública. Veja a [política de segurança](SECURITY.md).
- Issues e pull requests podem ser escritos em português ou em inglês.
- Ao participar, você concorda com o [código de conduta](CODE_OF_CONDUCT.md).
- As contribuições são publicadas sob a [licença MIT](../../LICENSE) do projeto.

## Preparando o ambiente

Você vai precisar do [Git](https://git-scm.com) e do [Node.js 22.12](https://nodejs.org) ou mais novo.

```bash
git clone https://github.com/opZywl/cinez.git
cd cinez
```

- **No Windows**, rode `.\abrir.cmd`. Ele instala as dependências, sobe o site em `http://localhost:4173` e abre no Chrome.
- **No macOS e no Linux**, rode `node ferramentas/abrir.mjs`. Ele faz o mesmo e mostra o endereço para você abrir.

O que você salva em `src` aparece na página na hora. Não precisa de nenhuma chave: cinemas e sessões vêm do Ingresso.com, e a sala de demonstração tem seis filmes próprios. O `TMDB_TOKEN` do [`.env.example`](../../.env.example) é opcional.

Os outros comandos usam o pnpm. Se você não tem, rode `npm install -g pnpm@9`.

## Onde fica cada coisa

| Pasta | O que tem nela |
|---|---|
| `api/` | Funções na borda: Ingresso.com, TMDB e imagens |
| `src/pages/` | Um arquivo por tela |
| `src/components/` | Programação, mapa de poltronas, ingresso e o resto da interface |
| `src/three/` | Sala 3D: poltronas, tela, luz e câmera |
| `src/data/` | Cinemas, filmes da demonstração, tipos de poltrona e consultas |
| `src/store/` | Compra, conta e cinema escolhido |
| `src/lib/` | Melhores lugares, filtros, calendário e formatação |
| `scripts/` | Ícones, fontes, ingresso offline e imagens |
| `tests/` | Testes de unidade, testes de navegador e os mapas de poltronas salvos |

## Por onde começar

- **Um tipo de sala sem visual próprio.** O `LOOKS`, em [`src/three/roomMood.ts`](../../src/three/roomMood.ts), tem a luz e as cores de cada tipo, como `Laser` e `XD`. Acrescente o novo com o nome exatamente como o Ingresso.com envia, e um teste em [`tests/unit/roomMood.test.ts`](../../tests/unit/roomMood.test.ts). O tipo vem da sessão, nunca do nome da sala.
- **Um tipo de poltrona que aparece como comum.** O `SEAT_TYPE`, em [`api/ingresso.ts`](../../api/ingresso.ts), traduz os tipos do Ingresso.com. Quando chega um desconhecido, a função registra `ingresso.unknown_type`.
- **Um mapa de poltronas que os testes ainda não cobrem.** O passo a passo está [abaixo](#acrescentando-um-mapa-de-poltronas).
- **Acessibilidade.** Teclado, leitor de tela, contraste, zoom e movimento reduzido, em qualquer tela.

### Acrescentando um mapa de poltronas

1. No site, abra uma sessão na sala que você quer. O número dela está no endereço: `/compra/ig-<sessão>/assentos`.
2. Abra `https://api.ingresso.com/v1/sessions/<sessão>` e anote o `id` que está em `theatre` e o que está em `sections`.
3. Abra `https://api.ingresso.com/v1/sessions/<sessão>/sections/<seção>/seats` e salve a resposta como `tests/fixtures/<theatre>.json`, só com `stage`, `labels` e `lines`.
4. Acrescente uma linha à tabela de [`tests/unit/ingresso.test.ts`](../../tests/unit/ingresso.test.ts): quantidade de lugares, filas, colunas, primeiro lugar, último lugar e um que esteja bloqueado.

## Fazendo uma mudança

1. Crie uma branch a partir da `main`.
2. Faça a mudança e rode as verificações do que você alterou:

   | Você alterou | Rode |
   |---|---|
   | Qualquer coisa | `pnpm typecheck`, `pnpm lint` e `pnpm test` |
   | Telas, compra, ingresso ou `scripts/` | Também `pnpm build` e `pnpm test:e2e` |
   | `api/ingresso.ts` | Também `pnpm build` e `pnpm test:real` |
   | Sala 3D (`src/three/`) | Também abra uma sala no navegador e, se puder, no celular |

3. Faça commits no formato `tipo: (escopo) descrição`, por exemplo `fix: (sala) mantém o corredor quando o mapa gira`.
4. Se alguma tela mudou, anexe imagens de antes e depois, no celular e no computador.
5. Abra o pull request preenchendo o modelo. O CI precisa passar antes do merge.

### O que cada teste faz

- `pnpm test` confere os mapas de cinco salas reais, os melhores lugares, os filtros, os preços e os tipos de sala. Não usa a internet.
- `pnpm test:e2e` compra um ingresso na sala de demonstração, abre esse ingresso sem internet, compara cinemas e perde uma poltrona no último segundo. Roda no Chromium com respostas simuladas.
- `pnpm test:real` faz a compra com uma sessão que está à venda agora. Nada é comprado e nenhum lugar fica reservado. Pode falhar por causa do Ingresso.com e não da sua mudança, por isso o CI roda esse teste uma vez por dia e não nos pull requests.

Os dois últimos usam o site do último `pnpm build`. Instale o navegador deles uma vez com `pnpm exec playwright install --only-shell chromium`.

## Regras do projeto

- **Sem rastreamento.** Nada de métricas de visita, anúncios ou cookies de rastreio. O que a pessoa digita fica no navegador dela.
- **Sem chave no navegador.** O que precisa de chave passa por uma função em `api/`. Nunca dê a ela um nome que comece com `VITE_`, porque o Vite manda essas para a página.
- **Sem pesar no Ingresso.com.** Nenhum script ou teste que consulte em volume, e nenhum tempo menor de atualização ou de cache.
- **Sem parecer venda de verdade.** Os avisos de que nada é cobrado e nenhum lugar é reservado continuam na tela. Nada de campo para cartão ou documento.
- Textos do site em português do Brasil, com acentos. README e estes documentos nos dois idiomas.
- Sem comentários no código.
- Uma dependência nova precisa de um bom motivo: converse em uma issue antes.
- Só arte original. Não inclua cartazes, fotos ou logotipos de filmes e cinemas reais.
- Nunca envie `.env`, arquivos gerados ou logs.
