[![EN](https://img.shields.io/badge/lang-EN-blue)](../../SECURITY.md) [![PT-BR](https://img.shields.io/badge/lang-PT--BR-green)](SECURITY.md)

# Política de segurança

## Versões com suporte

O Cinez não tem versões numeradas. As correções de segurança vão para a branch `main`, que é a versão no ar.

## Como relatar uma vulnerabilidade

Não abra issue pública. Use um destes canais privados:

- o botão **Report a vulnerability** na aba [Security](https://github.com/opZywl/cinez/security/advisories/new) do repositório;
- ou o e-mail contato@lucas-lima.dev.

Inclua o que acontece, como reproduzir e qual o impacto. Uma pessoa só cuida do projeto, por isso não há prazo definido para a resposta.

Teste na sua própria cópia, com o `abrir.cmd` ou o `pnpm dev`. Não rode varreduras nem testes de carga no site público, e nunca no Ingresso.com. Não envie tokens de verdade nem dados de outras pessoas.

## O que está no escopo

| Parte | Como funciona | O que seria uma falha |
|---|---|---|
| `api/ingresso.ts` | Só aceita GET e ids numéricos. Chama dois endereços fixos do Ingresso.com, sem credenciais | Fazer a função chamar outro endereço ou devolver algo que rode na página |
| `api/tmdb.ts` | Só aceita GET e só chama o TMDB. O token entra no servidor | Ler o `TMDB_TOKEN` ou mandar o token para outro endereço |
| `api/img.ts` | Só redireciona para imagens do TMDB | Redirecionar para outro site |
| Service worker | Só existe na versão final. Guarda os arquivos que as páginas do ingresso usam, nunca as respostas de `api/` | Fazer com que ele guarde ou entregue um arquivo adulterado |
| Dados no navegador | Nome, e-mail, ingressos de demonstração e cinema no `localStorage`. A compra em andamento, no `sessionStorage` | Outro site ou um link ler ou mudar esses dados |

Uma chave que vá parar no código, no histórico do git ou nos arquivos publicados também está no escopo.

## O que acontece com os seus dados

- **Conta:** não há cadastro em servidor nem banco de dados. Nome e e-mail ficam no seu navegador. A senha que você digita não é guardada nem enviada.
- **Pagamento:** é uma simulação. A página não pede cartão nem documento, nada é cobrado e nenhum lugar fica reservado.
- **Ingresso:** só existe no seu navegador. O QR Code tem o código do ingresso, a sessão e as poltronas, e não vale nada no cinema.
- **Rastreamento:** não há métricas de visita, anúncios nem cookies de rastreio.
- **Outros serviços:** o seu navegador pede os cartazes aos servidores de imagem do Ingresso.com e do TMDB, o mapa da cidade ao OpenStreetMap, quando você escolhe o cinema, e o trailer ao YouTube, quando você dá play ou se senta na sala 3D. Nenhum deles recebe o seu nome ou e-mail.

Para apagar tudo, limpe os dados do site no seu navegador.

## Fora do escopo

- Falhas do Ingresso.com, do TMDB, do YouTube, do OpenStreetMap, da Vercel ou do GitHub. Relate a cada serviço.
- Sessão, preço ou lugar errado. Isso é um bug: abra uma [issue](https://github.com/opZywl/cinez/issues/new/choose).
- Mudar os seus próprios ingressos de demonstração no navegador.
- Derrubar o site com excesso de pedidos.
- Ataques que dependem de alguém já no controle do seu computador ou navegador.
