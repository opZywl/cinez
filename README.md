<div align="center">
<img src="docs/assets/cinez-banner.svg" alt="Cinez: a movie theater seen from the back row. The film on the screen changes, the light in the room follows it and a yellow seat marks the chosen session" width="100%">
<h3>Movie tickets where you see the screen from your seat before you pick it.</h3>
<p>Real sessions and live seat maps from theaters in Brazil, inside a 3D room that runs in the browser.</p>

<a href="https://github.com/opZywl/cinez/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/opZywl/cinez/ci.yml?branch=main&label=build&color=dc2a13&style=flat-square&labelColor=0f0d10" alt="Build"></a>
<a href="https://cinez-yzy.vercel.app"><img src="https://img.shields.io/badge/try%20it-online-dc2a13?style=flat-square&labelColor=0f0d10" alt="Try it online"></a>
<img src="https://img.shields.io/badge/React-19-dc2a13?style=flat-square&labelColor=0f0d10" alt="React 19">
<img src="https://img.shields.io/badge/Three.js-0.187-dc2a13?style=flat-square&labelColor=0f0d10" alt="Three.js 0.187">
<a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-dc2a13?style=flat-square&labelColor=0f0d10" alt="MIT license"></a>

Open it: <a href="https://cinez-yzy.vercel.app">cinez-yzy.vercel.app</a><br>
Only the demo room, on GitHub Pages: <a href="https://opzywl.github.io/cinez/">opzywl.github.io/cinez</a><br>
Leia em <a href="README.pt-BR.md">português</a><br>
</div>

## Demo
<p align="center">
<img src="docs/assets/demo.webp" alt="From the home page to the 3D room: the camera sits in a seat, looks at the screen, and the purchase ends in a ticket with a QR code" width="100%">
</p>

<p align="center"><sub>Recorded on the site, in the demo room. The six films are fictional, and their posters were made for Cinez.</sub></p>

## The idea
Ticket sites show the room as a grid of little squares, and you only find out how your seat is when the lights go down. Cinez reads the theater's own seat map, builds that room in 3D and lets you sit in any free seat before you choose it.

| Real, from Ingresso.com | Demonstration |
|---|---|
| Films, sessions, rooms and prices | Snack bar prices |
| Shape of each room and seat types | Account and payment |
| Which seats are taken right now | Ticket and QR code |

Nothing is charged and no seat is held. To buy for real, every session links to its page on Ingresso.com. The site is in Brazilian Portuguese.

## From the poster to the ticket
<table>
<tr>
<td width="50%"><img src="docs/assets/01-inicio.webp" alt="Home page: the film fills a cinema screen and the seats in the front row carry the session times"></td>
<td width="50%"><img src="docs/assets/02-sala.webp" alt="3D room seen from above, with numbered seats, taken seats in gray and two chosen seats in yellow"></td>
</tr>
<tr>
<td valign="top"><b>1. Choose the film and the time.</b> The next sessions are in the front row. Below it, search by film or time, filter by language, format or period, and compare the same film across theaters.</td>
<td valign="top"><b>2. Walk into the room.</b> Drag to look around and click a seat to choose it. The room has the same rows, aisles and seat types as the real one. Prefer a flat map? Switch to <b>Mapa</b>.</td>
</tr>
<tr>
<td><img src="docs/assets/03-vista.webp" alt="The screen seen from a seat in the middle of the room"></td>
<td><img src="docs/assets/04-bomboniere.webp" alt="Snack bar with a 3D popcorn bucket, a letter board with prices and the order"></td>
</tr>
<tr>
<td valign="top"><b>3. Sit down before choosing.</b> The camera goes to the seat and looks at the screen. Drag to look around, then choose it or try another one.</td>
<td valign="top"><b>4. Stop by the snack bar.</b> In the demo room, pick popcorn, drinks and combos. Real theaters sell them at the counter, so there the site only shows that the snack bar exists, or skips this step.</td>
</tr>
<tr>
<td><img src="docs/assets/05-pagamento.webp" alt="Payment page with full and half-price tickets and the order printed on paper"></td>
<td><img src="docs/assets/06-ingresso.webp" alt="Paper ticket with the film, the session, the seats and a QR code on a red stub"></td>
</tr>
<tr>
<td valign="top"><b>5. Pay without paying.</b> Choose full or half price and use the demo account. The seats are checked one last time before the ticket comes out.</td>
<td valign="top"><b>6. Keep the ticket.</b> Add it to the calendar, share the session or send it to the lock screen. It also opens offline.</td>
</tr>
</table>

<p align="center">
<img src="docs/assets/celular.webp" alt="Cinez on the phone: home page, seat map, snack bar and ticket" width="100%">
</p>

## Getting started
You need Windows with [Git](https://git-scm.com/download/win), [Node.js 22.12](https://nodejs.org) or newer and Google Chrome.

```bat
git clone https://github.com/opZywl/cinez.git
cd cinez
.\abrir.cmd
```

`abrir.cmd` ("open") checks your setup, installs what is missing, starts the site, waits until it answers and opens it in Chrome. The first run takes a minute or two. Without Git, download the [project .zip](https://github.com/opZywl/cinez/archive/refs/heads/main.zip), extract it and open `abrir.cmd`.

| Command | What it does |
|---|---|
| `.\abrir.cmd` | Starts the site for development. What you save shows up on the page right away. |
| `.\abrir.cmd producao` | Builds and serves the final version, the same one that goes online. |
| `.\abrir.cmd ajuda` | Shows the options. |

The address is `http://localhost:4173`, or the next free port. On macOS and Linux, run `node ferramentas/abrir.mjs` and open the address it shows.

### Films in the demo room
No key is needed: theaters and sessions come from Ingresso.com, and the demo room has six films of its own. To fill that room with the films now playing in Brazil, create a free token at [TMDB](https://www.themoviedb.org/settings/api), copy `.env.example` to `.env` and paste it there:

```ini
TMDB_TOKEN=your_token
```

The token stays on the server. It never reaches the browser or git.

## How it works
```mermaid
flowchart LR
  A[Browser<br>React and Three.js] -- /api/ingresso --> B[Edge function<br>validates, trims and caches]
  B --> C[Ingresso.com<br>sessions and seat maps]
  A -- /api/tmdb --> D[Edge function<br>keeps the token]
  D --> E[TMDB<br>films of the demo room]
  A --> F[This browser only<br>account, tickets and theater]
```

There is no database. In development, Vite answers these routes by itself, so nothing else has to be started.

| Route | Returns | Shared cache |
|---|---|---|
| `/api/ingresso/estados` | States and cities with theaters | 5 minutes |
| `/api/ingresso/catalogo/:city` | Films, premieres and theaters of a city | 5 minutes |
| `/api/ingresso/programacao/:theater` | Films and sessions of a theater | 5 minutes |
| `/api/ingresso/sessao/:session` | One session, with its film | 5 minutes |
| `/api/ingresso/assentos/:session` | Seat map | 8 seconds |
| `/api/ingresso/conferencia/:session` | Seat map, straight from the source | none |
| `/api/tmdb/*` | TMDB, with the token added on the server | 30 minutes |

### Seats that don't lie
- The map refreshes every 15 seconds while the room is open.
- **Continue** and **pay** ask for the map again without any cache. If someone took your seat in the meantime, the site says which one and takes you back to choose another.
- A status that Cinez doesn't know counts as unavailable, never as free.
- Couple seats, VIP, wheelchair spaces, companion seats, wide seats and motion seats keep their type and color. The ones reserved for someone ask before being chosen.

### The 3D room
The room comes from the seat map: rows, steps, aisles and width, with the screen sized to match. The map has positions, not meters, so the distances are an estimate. There are no model files; chairs, walls and drapes are drawn by code.

- **The film lights the room.** The picture on the screen becomes a grid of 24 × 10 colors, and the screen works as one big lamp. Every point of the floor, the walls and the seats works out how much of that light reaches it, so the room changes with the film.
- **Each type of seat looks different.** Regular seats, loveseats, wide seats and motion seats have their own shape, and the wheelchair space is marked on the floor.
- **The camera fits the room.** It works out the angle and the distance that show every row and the screen, on a phone or on a wide monitor. From a seat, the lens opens just enough to show the whole screen.
- **It is light.** The demo room, with 120 seats, takes 9 draw calls. A real one with 398 takes 11. Both are drawn in under 3 ms per frame on a laptop with integrated graphics (Intel Iris Xe).

### Best seats
**Melhores lugares** ("best seats") looks for free seats side by side, in the same row and without an aisle between them. Among all the groups that fit, it picks the one closest to the center of the room, at 62% of the way from the screen to the back.

### Tickets without a signal
A service worker keeps the ticket pages in the browser. After the first visit online, **Meus ingressos** ("my tickets") opens with no network, QR code included.

## Make it yours
| To change | Edit |
|---|---|
| Theaters that come ready | [`src/data/cinemas.ts`](src/data/cinemas.ts): the id and the city id are in the Ingresso.com API |
| Films, times and prices of the demo room | [`src/data/catalog.ts`](src/data/catalog.ts): `LOCAL_FILMS` and `TICKET_PRICES` |
| Snack bar menu | `SNACKS`, in the same file |
| Rows and seats of the demo room | [`src/three/layout.ts`](src/three/layout.ts): `DEMO_LAYOUT` |
| Light and materials of the 3D room | [`src/three/roomMood.ts`](src/three/roomMood.ts) |
| Colors and fonts of the site | `@theme`, in [`src/index.css`](src/index.css) |
| Color of each seat type | [`src/data/seats.ts`](src/data/seats.ts) |
| Name, address and links | [`src/data/site.ts`](src/data/site.ts) and [`index.html`](index.html) |
| Logo and icons | [`src/lib/mark.ts`](src/lib/mark.ts), then `pnpm icons` |

Posters go in `public/cartazes` (2:3) and scenes in `public/cenas` (2.39:1). [docs/arte.md](docs/arte.md) lists where each image comes from and how to make it again.

## Put yours online
**Vercel** runs everything, including the real sessions:

1. Fork the repository and [import it on Vercel](https://vercel.com/new). The settings are already in `vercel.json`.
2. Add `TMDB_TOKEN` to the project's environment variables, if you want TMDB films in the demo room.
3. Deploy. Every push to `main` publishes again.

**GitHub Pages** has no server functions, so it only shows the demo room:

1. In your fork, open Settings > Pages and choose **GitHub Actions** as the source.
2. If the repository has another name, change `BASE_PATH` in [`.github/workflows/pages.yml`](.github/workflows/pages.yml).
3. Push to `main`.

## Development
Run `.\abrir.cmd` once before anything else: it installs what the commands below need. They use pnpm. If you don't have it, run `npm install -g pnpm@9`.

| Command | What it does |
|---|---|
| `pnpm dev` | Site with reload on save |
| `pnpm build` | Checks the types and builds into `dist` |
| `pnpm typecheck` | Types of the site, the functions and the tests |
| `pnpm lint` | oxlint |
| `pnpm test` | Unit tests, with the saved maps of five real rooms |
| `pnpm test:e2e` | Whole purchase in Chromium, offline ticket and a seat lost at the last second |
| `pnpm test:real` | Purchase with a session that is on sale now |
| `pnpm icons` | Redraws the favicon and the app icons from the logo |
| `pnpm captures` | Takes the photos of this page and of the site again |

The browser tests need `pnpm exec playwright install --only-shell chromium` once and a `pnpm build` before them. [CI](.github/workflows/ci.yml) runs everything on each push, and once a day it goes through the purchase with a real session to find out if Ingresso.com changed anything.

```
abrir.cmd            checks, installs and opens the site
api/                 edge functions: Ingresso.com, TMDB and images
src/pages/           one file per screen
src/components/      schedule, seat map, ticket and the rest of the interface
src/three/           3D room: seats, screen, light and camera
src/data/            theaters, demo films, seat types and requests
src/store/           purchase, account and chosen theater
src/lib/             best seats, filters, calendar and formatting
scripts/             icons, fonts, offline tickets and images
tests/               unit and browser tests, with saved seat maps
```

## Troubleshooting
- **The schedule doesn't load:** Ingresso.com may be down or may have changed its format. The demo room still works. On Vercel, look for `ingresso.error`, `ingresso.unknown_status` and `ingresso.unknown_type` in the logs.
- **The 3D room is slow or black:** turn on hardware acceleration in the browser's settings, or use **Mapa**. With data saver on, or without WebGL, the map opens by itself.
- **The demo room only has six films:** the `TMDB_TOKEN` is missing or wrong. After changing `.env`, close the window and open `abrir.cmd` again.
- **The GitHub Pages version has no real theaters:** that is expected, because Pages doesn't run server functions.
- **Something else failed on `abrir.cmd`:** the whole output is in `abrir.log`, in the project folder.

## Contributing
Bugs, ideas and pull requests are welcome. See [how to contribute](CONTRIBUTING.md), the [code of conduct](CODE_OF_CONDUCT.md) and the [security policy](SECURITY.md).

## License
The code and the original art are open source, under the [MIT license](LICENSE). The fonts are [Special Gothic](https://fonts.google.com/specimen/Special+Gothic) and [Special Gothic Condensed One](https://fonts.google.com/specimen/Special+Gothic+Condensed+One), under the SIL Open Font License.

Posters, names and photos of real films belong to their owners. This product uses the TMDB API but is not endorsed or certified by [TMDB](https://www.themoviedb.org/). Cinez is not associated with Ingresso.com or with the theaters it shows.

<p align="center">
<img src="docs/assets/cinez-icon.svg" alt="Red cinema seat that opens and lights up" width="96"><br>
<sub>Created by <a href="https://lucas-lima.xyz">Lucas Lima (Zywl)</a> · <a href="https://github.com/opZywl">@opZywl</a></sub>
</p>
