[![EN](https://img.shields.io/badge/lang-EN-blue)](SECURITY.md) [![PT-BR](https://img.shields.io/badge/lang-PT--BR-green)](docs/pt-BR/SECURITY.md)

# Security policy

## Supported versions

Cinez has no numbered versions. Security fixes go to the `main` branch, which is the version online.

## Reporting a vulnerability

Do not open a public issue. Use one of these private channels:

- the **Report a vulnerability** button in the repository's [Security](https://github.com/opZywl/cinez/security/advisories/new) tab;
- or the email contato@lucas-lima.dev.

Include what happens, how to reproduce it and what the impact is. One person maintains the project, so there is no set deadline for the answer.

Test on your own copy, with `abrir.cmd` or `pnpm dev`. Do not run scanners or load tests on the public site, and never on Ingresso.com. Do not send real tokens or other people's data.

## What is in scope

| Part | How it works | What would be a flaw |
|---|---|---|
| `api/ingresso.ts` | Accepts only GET and numeric ids. Calls two fixed Ingresso.com addresses, with no credentials | Making it call another address, or return something that runs in the page |
| `api/tmdb.ts` | Accepts only GET and calls only TMDB. The token is added on the server | Reading the `TMDB_TOKEN` or sending it to another address |
| `api/img.ts` | Redirects only to images from TMDB | Redirecting to another site |
| Service worker | Exists only in the final version. Keeps the files the ticket pages need, never the answers from `api/` | Making it keep or deliver a tampered file |
| Data in the browser | Name, email, demo tickets and theater in `localStorage`. The unfinished purchase in `sessionStorage` | Another site or a link reading or changing this data |

A key that ends up in the code, in the git history or in the published files is also in scope.

## What happens to your data

- **Account:** there is no sign-up on a server and no database. Name and email stay in your browser. The password you type is neither stored nor sent.
- **Payment:** it is a simulation. The page does not ask for a card or a document, nothing is charged and no seat is held.
- **Ticket:** it exists only in your browser. The QR code has the ticket code, the session and the seats, and it is worth nothing at the theater.
- **Tracking:** there are no analytics, ads or tracking cookies.
- **Other services:** your browser asks for posters from the image servers of Ingresso.com and TMDB, for the city map from OpenStreetMap when you choose a theater, and for the trailer from YouTube when you play it or sit down in the 3D room. None of them gets your name or email.

To erase everything, clear the site's data in your browser.

## Out of scope

- Flaws in Ingresso.com, TMDB, YouTube, OpenStreetMap, Vercel or GitHub. Report them to each service.
- A wrong session, price or seat. That is a bug: open an [issue](https://github.com/opZywl/cinez/issues/new/choose).
- Changing your own demo tickets in the browser.
- Bringing the site down with too many requests.
- Attacks that need someone already in control of your computer or browser.
