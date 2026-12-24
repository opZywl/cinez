[![EN](https://img.shields.io/badge/lang-EN-blue)](CONTRIBUTING.md) [![PT-BR](https://img.shields.io/badge/lang-PT--BR-green)](docs/pt-BR/CONTRIBUTING.md)

# Contributing

Thanks for your interest in Cinez! Bugs, ideas and pull requests are welcome.

## Before you start

- **Found a problem or have an idea?** Open an [issue](https://github.com/opZywl/cinez/issues/new/choose) using one of the templates.
- **Found a security flaw?** Do not open a public issue. See the [security policy](SECURITY.md).
- Issues and pull requests can be written in English or Portuguese.
- By taking part, you agree to the [code of conduct](CODE_OF_CONDUCT.md).
- Contributions are published under the project's [MIT license](LICENSE).

## Setting up the environment

You will need [Git](https://git-scm.com) and [Node.js 22.12](https://nodejs.org) or newer.

```bash
git clone https://github.com/opZywl/cinez.git
cd cinez
```

- **On Windows**, run `.\abrir.cmd`. It installs the dependencies, starts the site at `http://localhost:4173` and opens it in Chrome.
- **On macOS and Linux**, run `node ferramentas/abrir.mjs`. It does the same and shows the address for you to open.

What you save in `src` shows up on the page right away. No key is needed: theaters and sessions come from Ingresso.com, and the demo room has six films of its own. The `TMDB_TOKEN` in [`.env.example`](.env.example) is optional.

The other commands use pnpm. If you don't have it, run `npm install -g pnpm@9`.

## Where things are

| Folder | What is in it |
|---|---|
| `api/` | Edge functions: Ingresso.com, TMDB and images |
| `src/pages/` | One file per screen |
| `src/components/` | Schedule, seat map, ticket and the rest of the interface |
| `src/three/` | 3D room: seats, screen, light and camera |
| `src/data/` | Theaters, demo films, seat types and requests |
| `src/store/` | Purchase, account and chosen theater |
| `src/lib/` | Best seats, filters, calendar and formatting |
| `scripts/` | Icons, fonts, offline tickets and images |
| `tests/` | Unit tests, browser tests and the saved seat maps |

## Good places to start

- **A room type without its own look.** `LOOKS`, in [`src/three/roomMood.ts`](src/three/roomMood.ts), has the light and the colors of each type, such as `Laser` and `XD`. Add the new one with the name exactly as Ingresso.com sends it, plus a test in [`tests/unit/roomMood.test.ts`](tests/unit/roomMood.test.ts). The type comes from the session, never from the name of the room.
- **A seat type that shows up as a common seat.** `SEAT_TYPE`, in [`api/ingresso.ts`](api/ingresso.ts), translates the types from Ingresso.com. When an unknown one arrives, the function logs `ingresso.unknown_type`.
- **A seat map the tests don't cover yet.** The steps are [below](#adding-a-seat-map).
- **Accessibility.** Keyboard, screen reader, contrast, zoom and reduced motion, on any screen.

### Adding a seat map

1. On the site, open a session in the room you want. Its number is in the address: `/compra/ig-<session>/assentos`.
2. Open `https://api.ingresso.com/v1/sessions/<session>` and note the `id` inside `theatre` and the one inside `sections`.
3. Open `https://api.ingresso.com/v1/sessions/<session>/sections/<section>/seats` and save the answer as `tests/fixtures/<theatre>.json`, with only `stage`, `labels` and `lines`.
4. Add a row to the table in [`tests/unit/ingresso.test.ts`](tests/unit/ingresso.test.ts): number of seats, rows, columns, first seat, last seat and one that is blocked.

## Making a change

1. Create a branch from `main`.
2. Make the change and run the checks for what you touched:

   | You changed | Run |
   |---|---|
   | Anything | `pnpm typecheck`, `pnpm lint` and `pnpm test` |
   | Screens, purchase, ticket or `scripts/` | Also `pnpm build` and `pnpm test:e2e` |
   | `api/ingresso.ts` | Also `pnpm build` and `pnpm test:real` |
   | 3D room (`src/three/`) | Also open a room in the browser, on a phone too if you can |

3. Write commits in the format `type: (scope) description`, for example `fix: (room) keep the aisle when the map rotates`.
4. If a screen changed, attach images of before and after, on a phone and on a PC.
5. Open the pull request and fill in the template. CI must pass before the merge.

### What each test does

- `pnpm test` checks the seat maps of five real rooms, best seats, filters, prices and room types. It doesn't use the internet.
- `pnpm test:e2e` buys a ticket in the demo room, opens it offline, compares theaters and loses a seat at the last second. It runs in Chromium with simulated answers.
- `pnpm test:real` goes through the purchase with a session that is on sale now. Nothing is bought and no seat is held. It may fail because of Ingresso.com and not because of your change, so CI runs it once a day and not in pull requests.

The last two use the site from the last `pnpm build`. Install their browser once with `pnpm exec playwright install --only-shell chromium`.

## Project rules

- **No tracking.** No analytics, ads or tracking cookies. What people type stays in their browser.
- **No key in the browser.** Anything that needs a key goes through a function in `api/`. Never name it with `VITE_` at the start, because Vite sends those to the page.
- **Go easy on Ingresso.com.** No script or test that queries it in volume, and no shorter refresh or cache time.
- **Never look like a real sale.** The notices that nothing is charged and no seat is held stay on the screen. No fields for cards or documents.
- Site text in Brazilian Portuguese, with correct accents. The README and these documents in both languages.
- No code comments.
- A new dependency needs a good reason: discuss it in an issue first.
- Original art only. Do not add posters, photos or logos of real films and theaters.
- Never commit `.env`, generated files or logs.
