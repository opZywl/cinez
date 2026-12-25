import { spawn, spawnSync } from 'node:child_process'
import { Console } from 'node:console'
import { once } from 'node:events'
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer as escutar } from 'node:net'
import { join, resolve } from 'node:path'
import { Writable } from 'node:stream'
import { setTimeout as esperar } from 'node:timers/promises'
import { stripVTControlCharacters, styleText } from 'node:util'

const RAIZ = resolve(import.meta.dirname, '..')
const REGISTRO = join(RAIZ, 'abrir.log')
const PORTAS = [4173, 4174, 4175, 4176, 4177]
const NOMES = { desenvolvimento: 'modo de desenvolvimento', producao: 'versão final' }

const verde = (texto) => styleText('greenBright', texto)
const amarelo = (texto) => styleText('yellowBright', texto)
const vermelho = (texto) => styleText('redBright', texto)
const forte = (texto) => styleText('bold', texto)

class Falha extends Error {
  constructor(motivo, detalhes = []) {
    super(motivo)
    this.detalhes = detalhes
  }
}

let gravando = false
let mostrando = false
let falhou = false
let passo = 0
let passos = 4

function anotar(texto, gravar = appendFileSync) {
  if (!gravando) return
  try {
    gravar(REGISTRO, stripVTControlCharacters(texto))
  } catch {}
}

function diga(texto = '') {
  process.stdout.write(`${texto}\n`)
  anotar(`${texto}\n`)
}

const nota = (texto) => diga(`        ${texto}`)
const etapa = (texto) => diga(`\n  ${forte(`[${++passo}/${passos}]`)} ${texto}`)
const resultado = (cor, rotulo, texto) => diga(`\n  ${cor(rotulo.padEnd(4))}  ${texto}`)

globalThis.console = new Console(new Writable({
  write(pedaco, _, pronto) {
    anotar(String(pedaco))
    if (mostrando) process.stdout.write(pedaco)
    pronto()
  },
}))

async function falhar(erro) {
  if (falhou) return
  falhou = true
  const previsto = erro instanceof Falha
  const tecnico = String(erro?.message ?? erro).split('\n').filter((linha) => linha.trim())
  if (!previsto) anotar(`${erro?.stack}\n`)
  resultado(vermelho, 'ERRO', previsto ? erro.message : 'O Cinez parou por causa deste erro:')
  for (const linha of previsto ? erro.detalhes : tecnico.slice(0, 20)) nota(linha)
  if (gravando) nota(`Registro completo: ${REGISTRO}`)
  if (process.stdin.isTTY) {
    process.stdout.write('\n  Aperte qualquer tecla para fechar. ')
    process.stdin.setRawMode(true).resume()
    await once(process.stdin, 'data')
    diga()
  }
  process.exit(1)
}

async function executar(comando, aoLer) {
  const filho = spawn(comando, {
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, CI: 'true', COREPACK_ENABLE_DOWNLOAD_PROMPT: '0', NODE_NO_WARNINGS: '1' },
  })
  let saida = ''
  for (const fluxo of [filho.stdout, filho.stderr]) {
    fluxo.setEncoding('utf8').on('data', (texto) => {
      anotar(texto)
      saida += texto
      aoLer?.(texto)
    })
  }
  const [codigo] = await once(filho, 'close')
  const linhas = stripVTControlCharacters(saida).split(/\r?\n/).filter((linha) => linha.trim())
  return { codigo, linhas }
}

const duracao = (inicio) => `${Math.max(1, Math.round((performance.now() - inicio) / 1000))} s`

const livre = (porta) =>
  new Promise((pronto) => {
    const teste = escutar()
    teste.once('error', () => pronto(0))
    teste.listen(porta, 'localhost', () => {
      const { port } = teste.address()
      teste.close(() => pronto(port))
    })
  })

async function ocupante(porta) {
  try {
    const resposta = await fetch(`http://localhost:${porta}/`, { signal: AbortSignal.timeout(3000) })
    const html = await resposta.text()
    if (!/<title>[^<]*cinez/i.test(html)) return 'outro'
    return html.includes('/@vite/client') ? 'desenvolvimento' : 'producao'
  } catch (erro) {
    return erro.cause?.code === 'ECONNREFUSED' && (await livre(porta)) ? '' : 'outro'
  }
}

async function escolherPorta(modo) {
  for (const porta of PORTAS) {
    const dono = await ocupante(porta)
    if (!dono || dono === modo) return { porta, aberto: !!dono }
    nota(`A porta ${porta} está com ${dono === 'outro' ? 'outro programa' : `o Cinez (${NOMES[dono]})`}.`)
  }
  return { porta: await livre(0), aberto: false }
}

function instalado({ dependencies, devDependencies }) {
  const ler = (...partes) => readFileSync(join(...partes), 'utf8').replaceAll('\r\n', '\n')
  try {
    if (ler('pnpm-lock.yaml') !== ler('node_modules', '.pnpm', 'lock.yaml')) return false
  } catch {
    return false
  }
  return Object.keys({ ...dependencies, ...devDependencies }).every((nome) => existsSync(join('node_modules', nome, 'package.json')))
}

async function acharPnpm(versao) {
  for (const comando of ['corepack pnpm', 'pnpm', `npx --yes pnpm@${versao}`]) {
    if (spawnSync('where', [comando.split(' ')[0]], { stdio: 'ignore' }).status) continue
    if (!(await executar(`${comando} --version`)).codigo) return comando
  }
  throw new Falha('Falta o pnpm, e não deu para baixá-lo.', [
    'Confira a internet e abra de novo.',
    `Se continuar, rode "npm install -g pnpm@${versao}" ou veja https://pnpm.io/pt/installation`,
  ])
}

function progresso(texto) {
  const [, total, prontos] = [...texto.matchAll(/resolved (\d+).*added (\d+)/g)].at(-1) ?? []
  if (total > 1 && process.stdout.isTTY) process.stdout.write(`\r        ${prontos} de ${total} pacotes`)
}

async function instalar() {
  const pacote = JSON.parse(readFileSync('package.json', 'utf8'))
  if (instalado(pacote)) return nota('Já estão em dia.')
  const versao = pacote.packageManager.match(/\d[\d.]*/)[0]
  const inicio = performance.now()
  nota(`Instalando com o pnpm ${versao}. Na primeira vez leva um ou dois minutos.`)
  const pnpm = await acharPnpm(versao)
  const { codigo, linhas } = await executar(`${pnpm} install --frozen-lockfile`, progresso)
  if (process.stdout.isTTY) process.stdout.write('\r\x1b[K')
  if (codigo) {
    const erros = linhas.filter((linha) => /^\sE[A-Z_]+\s{2}/.test(linha))
    const detalhes = (erros.length ? erros : linhas.slice(-6)).map((linha) => linha.trim().replace(/\s+/g, ' ').slice(0, 200))
    if (erros.some((linha) => /request to|_FETCH_/.test(linha))) detalhes.push('Confira a internet e abra de novo.')
    throw new Falha('O pnpm não conseguiu instalar as dependências.', detalhes)
  }
  nota(`Instaladas em ${duracao(inicio)}.`)
}

async function compilar({ build }) {
  const inicio = performance.now()
  await build({ root: RAIZ, logLevel: 'warn' })
  nota(`Pronta em ${duracao(inicio)}.`)
}

async function subir({ createServer, preview }, modo, porta) {
  const opcoes = { port: porta, strictPort: true }
  try {
    if (modo === 'producao') await preview({ root: RAIZ, preview: opcoes })
    else await (await createServer({ root: RAIZ, server: opcoes, clearScreen: false })).listen()
    return true
  } catch (erro) {
    if (/already in use/.test(erro.message)) return false
    throw erro
  }
}

async function resposta(endereco, prazo) {
  try {
    const { status } = await fetch(endereco, { signal: AbortSignal.timeout(prazo) })
    return String(status)
  } catch {
    return '---'
  }
}

async function conferir(endereco) {
  const site = await resposta(`${endereco}/`, 30_000)
  nota(`${site === '200' ? verde(site) : vermelho(site)}  ${endereco}/`)
  if (site !== '200') throw new Falha('O site não subiu.')
  const api = await resposta(`${endereco}/api/ingresso/estados`, 12_000)
  nota(`${api === '200' ? verde(api) : amarelo(api)}  ${endereco}/api/ingresso/estados`)
  if (api !== '200') nota('O Ingresso.com não respondeu agora. A sala de demonstração funciona sem ele.')
}

function abrirChrome(endereco) {
  if (process.env.CINEZ_SEM_NAVEGADOR) return nota('Navegador não aberto, porque CINEZ_SEM_NAVEGADOR está definida.')
  const avisar = (motivo) => nota(amarelo(`${motivo}Abra ${endereco} no seu navegador.`))
  if (process.platform !== 'win32') return avisar('')
  const chrome = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA]
    .filter(Boolean)
    .map((pasta) => join(pasta, 'Google', 'Chrome', 'Application', 'chrome.exe'))
    .find((caminho) => existsSync(caminho))
  if (!chrome) return avisar('Google Chrome não encontrado. ')
  spawn(chrome, [endereco], { detached: true, stdio: 'ignore' }).on('error', () => avisar('O Google Chrome não abriu. ')).unref()
}

function jaAberto(porta) {
  const endereco = `http://localhost:${porta}`
  resultado(verde, 'OK', `O Cinez já estava aberto em ${forte(endereco)}`)
  nota('Para parar, feche a janela em que ele foi iniciado.')
  abrirChrome(endereco)
  return esperar(process.stdout.isTTY ? 5000 : 0)
}

const ajuda = () => diga(`
  ${forte('Cinez')}: como usar o abrir.cmd

  abrir.cmd            sobe o site em modo de desenvolvimento, com recarga ao salvar
  abrir.cmd producao   compila e serve a versão final
  abrir.cmd ajuda      mostra esta explicação

  A porta é a 4173. Se ela estiver ocupada, o abrir.cmd usa a próxima livre.
  TMDB_TOKEN no .env é opcional: com ele, a sala de demonstração usa filmes do TMDB.
  Com CINEZ_SEM_NAVEGADOR=1, o site sobe sem abrir o Chrome.
`)

async function principal() {
  const pedido = (process.argv[2] ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  if (['ajuda', '/?', '-h', '--help'].includes(pedido)) return ajuda()
  if (pedido && pedido !== 'producao') throw new Falha(`Não conheço a opção "${process.argv[2]}". Para ver as opções: abrir.cmd ajuda`)
  const modo = pedido || 'desenvolvimento'
  if (modo === 'producao') passos = 5
  process.chdir(RAIZ)

  diga(`\n  ${forte('Cinez')} (${NOMES[modo]})`)
  etapa('Conferindo o Node.js e a porta')
  let { porta, aberto } = await escolherPorta(modo)
  if (aberto) return jaAberto(porta)
  nota(`Node.js ${process.versions.node}, porta ${porta}.`)

  gravando = true
  anotar(`Cinez, ${NOMES[modo]}, ${new Date().toLocaleString('pt-BR')}, Node.js ${process.versions.node}, porta ${porta}\n`, writeFileSync)

  etapa('Conferindo as dependências')
  await instalar()
  const vite = await import('vite')
  if (modo === 'producao') {
    etapa('Compilando a versão final')
    await compilar(vite)
  }
  etapa('Subindo o site')
  const { TMDB_TOKEN } = vite.loadEnv(modo === 'producao' ? 'production' : 'development', RAIZ, '')
  if (!TMDB_TOKEN) nota('Sem TMDB_TOKEN no .env: a sala de demonstração usa os seis filmes locais.')
  while (!(await subir(vite, modo, porta))) {
    ;({ porta, aberto } = await escolherPorta(modo))
    if (aberto) return jaAberto(porta)
  }
  const endereco = `http://localhost:${porta}`
  etapa('Conferindo os endereços')
  await conferir(endereco)

  process.title = `Cinez em ${endereco} (feche para parar)`
  resultado(verde, 'OK', `Cinez no ar em ${forte(endereco)} (${NOMES[modo]})`)
  if (modo === 'desenvolvimento') nota('O que você salvar em src aparece na página na hora.')
  nota('Para parar, feche esta janela ou aperte Ctrl+C.')
  abrirChrome(endereco)
  diga()
  mostrando = true
}

const titulo = process.title
process.on('exit', () => {
  process.title = titulo
})
process.on('SIGINT', () => {
  resultado(verde, 'OK', 'Cinez encerrado.')
  process.exit(0)
})
process.on('uncaughtException', falhar)
process.on('unhandledRejection', falhar)

await principal().catch(falhar)
