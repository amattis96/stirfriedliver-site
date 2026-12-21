# Acceptance — Stir Fried Liver Demo

> Dal 22 dicembre 2026 i contenuti demo e di prova citati qui (compresa la voce `hristmas-demo-test`) sono stati rimossi dal repository: inventario dei contenuti reali in [MIGRATION_WIX.md](MIGRATION_WIX.md).

> Le prove visive riportate qui descrivono la prima versione grafica (v0.1). Dal 22 dicembre 2026 il sito usa Velatura: prove aggiornate in [DESIGN_SYSTEM.md §9.1](DESIGN_SYSTEM.md).

> **Stato generale:** **`verificato`** — Demo statica pubblicata su GitHub Pages, verificata su mobile senza login e provata end-to-end tramite pubblicazione reale dal back-office Pages CMS (`https://app.pagescms.org`).

## 1. Deployment live

| Voce | Valore |
| --- | --- |
| Live URL | `https://amattis96.github.io/stirfriedliver-site/` |
| Repository | `https://github.com/amattis96/stirfriedliver-site` (public, `default_branch: main`) |
| GitHub Pages | Attivato via API (`build_type: workflow`, `https_enforced: true`) |
| Commit SHA (deploy verificato) | `867fcf694a738a767b587066a742310d25c0b8f0` |
| GitHub Actions Run ID | `50412601350` |
| GitHub Actions Run URL | `https://github.com/amattis96/stirfriedliver-site/actions/runs/50412601350` |
| Esito CI | `success` (`build` 31s + `deploy` 9s) |
| Crawling / robots | `noindex, nofollow` presente su 15/15 HTML; `/robots.txt` restituisce `User-agent: *` / `Allow: /` (HTTP 200) |

## 2. Risultati build locali e CI

### Build locali (Node 22, sandbox)

| Configurazione | `validate` | `prepare:media` | `astro check` | `astro build` |
| --- | --- | --- | --- | --- |
| `SITE_ORIGIN=http://localhost:4321 SITE_BASE=/` | 14 media, 0 warning | 14 asset -> `public/_media` | 0 errori, 0 warning, 3 hint | 15 pagine in 829 ms |
| `SITE_ORIGIN=https://amattis96.github.io SITE_BASE=/stirfriedliver-site` | 14 media, 0 warning | 14 asset -> `public/_media` | 0 errori, 0 warning, 3 hint | 15 pagine in 832 ms |

Controlli statici su `dist/` (build subpath `/stirfriedliver-site`):
- Dimensione totale `dist/`: **6.4M**.
- Audit prefissi path su 15 file HTML e 5 file CSS: **0 errori** (nessun doppio prefisso `/stirfriedliver-site/stirfriedliver-site/`, nessun URL root non prefissato `/media/`, `/_media/`, `/work/`, `/journal/`, `/about/`, `/contact/`).
- `noindex, nofollow` confermato su **15/15** pagine HTML.
- `dist/robots.txt` verificato: `User-agent: *\nAllow: /\n`.
- I 3 hint non bloccanti di `astro check` riguardano import/funzioni inutilizzati (`scripts/generate-demo-art.ts:20`, `src/pages/journal/index.astro:7`, `src/pages/journal/[slug]/index.astro:7`).

### Fix applicati prima del push

- `astro.config.mjs:3`: rimosse le annotazioni TypeScript da `normalizeBase(raw)` nel file `.mjs`.
- `src/components/Icon.astro`: rimossa la union con `|` iniziale che causava errore esbuild (`Unexpected "|"`) in `vite` build.
- Pagine `src/pages/{index,journal/index,journal/[slug]/index,about/index,contact/index,404}.astro`: rimosso il suffisso duplicato ` — Stir Fried Liver` (già appeso da `BaseLayout.astro`).

### Build CI (`.github/workflows/deploy.yml`)

- Run `50412601350`: `build` **31s** + `deploy` **9s** = **success**.
- Annotation informativa non bloccante dal runner GitHub: le action v4/v5 (`checkout@v4`, `configure-pages@v5`, `setup-node@v4`, `upload-artifact@v4`) emettono avviso di deprecazione Node.js 20 e vengono eseguite su Node.js 24.

## 3. Verifica mobile live e Gate 1 (`verifier`)

- **Gate 1 (Code & Scope Audit):** passato (`[ok]`). Nessuna biografia, città, email, telefono o handle inventato per Andrew Chen; tutti i contenuti dimostrativi marcati `demoPlaceholder: true`; `.pages.yml` strettamente limitato alla collection `journal`; tutti i link interni passano da `sitePath()`; immagini artwork mai invertite/filtrate in dark mode; timbri provvisori isolati in `SectionStamp.astro` e icone in `Icon.astro`.
- **Gate 2 (Live Mobile & No-Login Verification):** passato su `https://amattis96.github.io/stirfriedliver-site/` (`867fcf6`).
  - Metodo: Headless Google Chrome 159 CDP a viewport **`390×844`** (`deviceScaleFactor: 2`, `mobile: true`, nessun login).
  - Errori console / network / 404: **0** (`errors: []`, `badResponses: []`, `failedRequests: []`) su tutte le 10 route testate + `/robots.txt`.
  - **Home (`/`):** HTTP 200, `<title>` `Stir Fried Liver`, `noindex, nofollow`, zero overflow (`scrollWidth 390 <= 390`), 6/6 immagini caricate (`brokenImgs: 0`), 18 timbri Passaporto visibili, texture Ben-day halftone pulita.
  - **Theme toggle:** Light (`rgb(246, 242, 234)`) -> Dark (`rgb(18, 19, 23)`, `filteredImgs: 0`, artwork non invertiti) -> System (`rgb(246, 242, 234)`).
  - **Comic Reader (`/work/paper-boat-crossing/`):** HTTP 200, zero overflow, 6/6 tavole caricate e non ritagliate (`maxCropDiff: 0.001`), contatori `Panel 01 / 06`–`Panel 06 / 06`, jump-pill di capitolo alti `44px`, drawer `<details>` "Transcript & panel notes" verificato (`false -> true`), link `Open full image` prefissati `/stirfriedliver-site/media/demo-comic-0X.webp`.
  - **Work / Illustrations / Sketchbook (`/work/`, `/work/comics/`, `/work/illustrations/`, `/work/sketchbook/`):** tutti HTTP 200, zero overflow, `brokenImgs: 0`, `noindex, nofollow`. (`WorkCard` usa `object-fit: contain` in cornici `4/3`, zero ritaglio.)
  - **Journal (`/journal/`, `/journal/ferry-crossing-notes/`):** HTTP 200, zero overflow, `brokenImgs: 0`, `maxCropDiff: 0.002`, `noindex, nofollow`.
  - **About & Contact (`/about/`, `/contact/`):** HTTP 200, zero overflow, zero dati biografici o contatti inventati; placeholder Lianhuanhua e cartolina canali in attesa confermati.

### Screenshot mobile verificati (`390×844`)

- `/Users/antoniomattis/.gemini/antigravity/brain/c58f730c-849a-41ad-996c-4034a939b2c2/mobile-home.png` — Home Passaporto masthead, timbri e demo notice
- `/Users/antoniomattis/.gemini/antigravity/brain/c58f730c-849a-41ad-996c-4034a939b2c2/mobile-home-dark.png` — Home dark theme senza inversione delle immagini
- `/Users/antoniomattis/.gemini/antigravity/brain/c58f730c-849a-41ad-996c-4034a939b2c2/mobile-comic-reader.png` — Paper Boat Crossing panel 01 e transcript drawer
- `/Users/antoniomattis/.gemini/antigravity/brain/c58f730c-849a-41ad-996c-4034a939b2c2/mobile-journal-entry.png` — Ferry Crossing Notes layout carnet-de-voyage mobile

## 4. Prova di pubblicazione singola via Pages CMS — **`verificato`**

- **Stato:** **`verificato`** (flusso end-to-end Pages CMS -> commit su `main` -> validazione schema & pipeline media -> GitHub Pages deploy -> verifica mobile live).
- **Configurazione usata:** `.pages.yml` con la sola collection `journal` (`content/journal`, formato JSON, campi obbligatori `title`, `date`, `image`, `imageAlt`, `body`; upload media in `public/media` -> output `/media`, max 2 MB, rename random, estensioni `jpg|jpeg|png|webp`; `rename: false`, `delete: false`).
- **Commit creati da Pages CMS su `main`:**
  - Media upload: `11ada070bd733cd109b38fe9190a5f120f559b7e` (`Create public/media/37dc0ee7196dd5deb8a04125.png (via Pages CMS)`, 1.001.643 byte, 2026-12-18T23:54:27Z, Run [`50413963440`](https://github.com/amattis96/stirfriedliver-site/actions/runs/50413963440) -> `success`).
  - Voce Journal: `2ccdcbe05e24e647f2640fda5ab1468100fab508` (`Create content/journal/hristmas-demo-test.json (via Pages CMS)`, 2026-12-18T23:55:10Z).
- **Autore / committer / login GitHub:** `Antonio Mattis <69153902+amattis96@users.noreply.github.com>` (`amattis96`).
- **File creati:**
  - `public/media/37dc0ee7196dd5deb8a04125.png` (convertito automaticamente in WebP da `prepare:media` -> `_media/37dc0ee7196dd5deb8a04125-3ebdf214-960w.webp`).
  - `content/journal/hristmas-demo-test.json` (`title: "hristmas Demo Test"`, `date: "2026-12-19"`, `image: "/media/37dc0ee7196dd5deb8a04125.png"`, `imageAlt: "immagine di test"`, `body: "Lorem ipsum dolres ecc-"`).
- **GitHub Actions deploy del contenuto CMS:**
  - Run ID: `50414052022` — `https://github.com/amattis96/stirfriedliver-site/actions/runs/50414052022`
  - Esito: **`success`** (`build` 21s + `deploy` 10s).
- **Live URL voce pubblicata:** `https://amattis96.github.io/stirfriedliver-site/journal/hristmas-demo-test/`
- **Verifica mobile live (`verifier`, viewport `390×844`, no login):**
  - Errori console / network / 404: **0** (`errors: []`, `badResponses: []`, `failedRequests: []`) su `/`, `/journal/` e `/journal/hristmas-demo-test/`.
  - **Home (`/`):** HTTP 200, `noindex, nofollow`, zero overflow (`390 <= 390`), *Latest from the Journal* mostra `hristmas Demo Test` con link a `/stirfriedliver-site/journal/hristmas-demo-test/` e immagine WebP caricata (`alt="immagine di test"`, `358×358`, `brokenImgs: 0`).
  - **Journal index (`/journal/`):** HTTP 200, `noindex, nofollow`, zero overflow (`390 <= 390`), 2 voci con `hristmas Demo Test` al primo posto (sopra `Ferry Crossing Notes`), immagine caricata (`358×358`, `brokenImgs: 0`).
  - **Journal detail (`/journal/hristmas-demo-test/`):** HTTP 200, `noindex, nofollow`, zero overflow (`390 <= 390`), `<title>` `hristmas Demo Test — Journal — Stir Fried Liver`, H1 `hristmas Demo Test`, data `19 Dec 2026` (`2026-12-19`), immagine caricata (`366×366`, `filter: none`, `alt="immagine di test"`), corpo `Lorem ipsum dolres ecc-` renderizzato correttamente.
  - **Screenshot mobile verificato (`390×844`):** `/Users/antoniomattis/.gemini/antigravity/brain/c58f730c-849a-41ad-996c-4034a939b2c2/mobile-cms-journal-entry.png` — Live Pages CMS journal entry on mobile.
- *Nota di pulizia post-demo:* la voce di prova `content/journal/hristmas-demo-test.json` e il file `public/media/37dc0ee7196dd5deb8a04125.png` possono essere rimossi da GitHub quando non più necessari per la dimostrazione (`delete: false` in `.pages.yml` per sicurezza).

## 5. Note per il futuro (fuori scope di questa demo)

- Aggiungere la collection `work` a `.pages.yml` per gestire fumetti, illustrazioni e sketchbook dal CMS.
- Sostituire, se Andrew Chen lo desidera, i segni di sezione, le vignette e le icone (`Icon.astro`) con disegni di propria mano.
- Integrare `LXGW WenKai` self-hosted con subset `unicode-range` (al momento si usa il fallback CJK di sistema per evitare di includere il file completo da ~6.9 MB).
- Valutare una pagina `/publication/` di stato pubblicazione (e un eventuale `build-info.json`).
- Formalizzare uno schema strutturato per balloon/transcript delle tavole fumetto.
- Aggiungere una suite E2E automatizzata (es. Playwright su viewport mobile/desktop e dark mode).
- Aggiornare le GitHub Actions in `.github/workflows/deploy.yml` alle major version native Node.js 24 per rimuovere l'avviso di deprecazione Node 20.
- Ripulire i 3 hint non bloccanti di `astro check` (`scripts/generate-demo-art.ts:20`, `src/pages/journal/index.astro:7`, `src/pages/journal/[slug]/index.astro:7`).
