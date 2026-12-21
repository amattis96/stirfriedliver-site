# Stir Fried Liver — Technical Design

**Revisione:** 1.0, 18 dicembre 2026  
**Stato:** proposta esecutiva per approvazione; nessuna implementazione o modifica a servizi effettuata.  
**Progetto:** portfolio e journal personale di Andrew Chen  
**Destinatari:** sviluppatori/agent AI, responsabile tecnico del rilascio, proprietario del sito

> Questo documento è il contratto architetturale dell'MVP. I ticket successivi devono rispettarlo. Una modifica a formato, URL, autorizzazioni, processo editoriale o strategia di pubblicazione richiede prima un aggiornamento esplicito di questo documento. Gli esempi sono specifiche, non codice già sviluppato né configurazioni già collaudate.

## 0. Obiettivo, vincoli e decisione in sintesi

Il risultato deve assomigliare a un sito d'autore, non a una piattaforma editoriale generica. Il lavoro visivo viene prima; il journal rimane una sezione autonoma. Andrew deve poter pubblicare abitualmente dal browser senza terminale, GitHub UI, pull request o interventi di Antonio.

| Decisione | Contratto MVP |
|---|---|
| Repository | Uno, pubblico per il prototipo e l'opzione Pages utilizzabile anche con GitHub Free ([G1]); nome candidato neutro `stirfriedliver-site`, disponibilità da verificare. |
| Runtime | Astro statico, HTML prerenderizzato, nessun backend, database applicativo, SSR, scheduler, branch editoriale permanente o servizio di immagini. |
| Deploy | GitHub Actions da `main`, Pages con source **GitHub Actions**, artifact `dist/`; deploy solo dopo validazione. |
| Editor | Prima prova di Pages CMS hosted (`app.pagescms.org`), GitHub App circoscritta al repo e invito email ad Andrew. Non confondere Pages CMS con GitHub Pages. |
| Contenuti | JSON UTF-8 per schede strutturate, Markdown semplice nelle stringhe di testo lungo; immagini web in Git. Formato e URL mantenuti anche se cambia l'editor. |
| Autonomia | Due moduli: Fumetto (include categorie Work) e Journal. Nessun sistema di moderazione, bozze sincronizzate, multiutente, pianificazione o pubblicazione differita. |
| Visibilità | Prototipo pubblico a `https://amattis96.github.io/<repo>/` con soli contenuti fittizi/autorizzati. Indicizzare solo al rilascio finale, sapendo che il prototipo è comunque pubblico. |
| Proprietà | Andrew apre e controlla il suo account, con username scelto da lui. Preferenza per `https://<owner>.github.io/` tramite repo omonimo; il dominio custom non è un prerequisito. |
| Wix | Nessuna modifica nella fase di progettazione, prototipo o trasferimento; import e cutover sono una fase distinta e autorizzata. |

Non sono stati verificati con un account reale: disponibilità dei nomi, OS di Andrew, funzionalità effettive/limiti del piano hosted scelto, permessi effettivi dell'installazione e tempi del deploy. Le conclusioni sui prodotti derivano dalla documentazione ufficiale consultata alla data di revisione. Il collaudo reale è un gate, non un risultato dichiarato.

### 0.1 Fuori scope

E-commerce, newsletter, commenti, analytics/tracking, account visitatori, ricerca full-text, localizzazione automatica, RSS obbligatorio, miniature manuali multiple, CDN aggiuntiva, archiviazione RAW/PSD, CMS self-hosted, sviluppo parallelo del client desktop, DNS e migrazione automatica di Wix. Non replicare design, artwork o tavole di opere altrui: il riferimento Flight è solo di tipologia narrativa/ritmo di lettura. Non richiedere servizi a pagamento senza decisione esplicita, né assumere che piani, quote o prezzi restino invariati.

## 1. Architettura

### 1.1 Componenti e confini di fiducia

```mermaid
flowchart LR
  A[Andrew nel browser] --> B[Pages CMS hosted]
  B -->|GitHub App: commit su main| C[(Repository Git)]
  T[Responsabile tecnico] -->|Modifiche codice e configurazione| C
  C -->|push main| D[GitHub Actions: checkout SHA]
  D --> E[Validazione + media + Astro build + test]
  E -->|artifact valido| F[GitHub Pages]
  F --> G[Visitatori: HTML, CSS, immagini]
  E -->|errore: niente deploy| H[Ultima versione online]
  C --> I[Backup Git controllato da Andrew]
  J[Archivio originali di Andrew] -->|Esportazione web| A
```

Git è fonte autorevole per codice e contenuto pubblicabile. Pages CMS è un servizio esterno di editing, non un database dei contenuti né un runtime del sito. Ha sessioni e configurazioni di accesso proprie, che andranno riconfigurate per la proprietà finale. La pagina pubblica non chiama Pages CMS. Non occorre caricare segreti di Pages CMS nelle Actions. Una indisponibilità del CMS impedisce nuovi commit editoriali, non la lettura delle pagine esistenti. Il client locale eventuale scriverà gli stessi file in Git.

### 1.2 Layout del repository

```text
stirfriedliver-site/
├── .github/workflows/
│   ├── validate.yml              # PR tecniche, nessun deploy
│   └── deploy.yml                # main e recovery manuale
├── .pages.yml                    # esattamente due collezioni CMS
├── .gitignore
├── .node-version                 # LTS supportata da Astro, pin effettivo nel ticket P01
├── package.json
├── package-lock.json
├── astro.config.mjs
├── tsconfig.json
├── content/
│   ├── work/                     # un JSON per opera
│   ├── journal/                  # un JSON per articolo
│   └── site.json                 # Home/About/Contact, lingua e profilo; non esposto dal CMS
├── public/
│   ├── media/                    # sole esportazioni web editoriali
│   └── site/                     # logo/avatar/font locali autorizzati, favicon, ecc.
├── schema/
│   └── content.ts                # Zod puro condiviso dai loader e script
├── src/
│   ├── content.config.ts          # glob loader per work e journal
│   ├── data/                     # accesso tipizzato, ordinamento, selezione
│   ├── lib/
│   │   ├── urls.ts
│   │   ├── markdown.ts
│   │   └── media.ts
│   ├── layouts/BaseLayout.astro
│   ├── components/               # SiteHeader, Footer, WorkCard, MediaImage, ComicReader…
│   ├── styles/
│   └── pages/
│       ├── index.astro
│       ├── work/
│       │   ├── index.astro
│       │   ├── comics/index.astro
│       │   ├── illustrations/index.astro
│       │   ├── sketchbook/index.astro
│       │   └── [slug]/index.astro
│       ├── journal/
│       │   ├── index.astro
│       │   └── [slug]/index.astro
│       ├── about/index.astro
│       ├── contact/index.astro
│       ├── publication/index.astro
│       ├── build-info.json.ts
│       ├── robots.txt.ts
│       ├── sitemap.xml.ts
│       └── 404.astro
├── scripts/
│   ├── validate-content.ts
│   ├── prepare-media.ts
│   ├── check-dist.ts
│   └── verify-live.ts
├── tests/
│   ├── fixtures/                 # input negativi/positivi fuori dalle collezioni
│   ├── unit/
│   └── e2e/
└── docs/
    ├── TECHNICAL_DESIGN.md
    ├── EDITOR_GUIDE.md           # guida breve in lingua scelta da Andrew
    ├── RUNBOOK.md                # pubblicazione, rollback, incidenti, backup
    ├── ACCEPTANCE.md             # prove, SHA, esiti, evidenze depurate
    ├── HANDOFF.md
    └── MIGRATION_WIX.md
```

Ulteriori directory generate `public/_media/`, `src/.generated/`, `dist/`, `node_modules/`, `.astro/` e output dei test vanno ignorate da Git. Nessun artifact build sul branch sorgente. Non creare branch `gh-pages`: la sorgente di Pages è l'artifact del workflow. I dati dei test pubblicabili (due entry dimostrative e immagini neutre) sono nei percorsi reali; le fixture volutamente invalide solo in `tests/fixtures/`.

### 1.3 Stack e convenzioni implementative

- Astro stabile con supporto Content Layer, TypeScript strict, npm e lockfile. Versioni di Node LTS/Astro/supporto browser e Action fissate in P01/P06 dopo verifica delle release ufficiali; non inventare numeri oggi. CI usa `npm ci`. Aggiornamenti dipendenze separati dai contenuti.
- Nessun framework JS client per layout e reader. CSS nativo, griglia fluida, componenti Astro. JS client minimo, solo dove necessario; il sito resta leggibile anche senza JS. Uso di moduli ESM; test unitari Vitest o equivalente fissato in P01 (default Vitest), Playwright per browser.
- Lo schema in `schema/content.ts` usa una sola versione compatibile di Zod, senza dipendenze da API CMS o Astro runtime. Importare gli stessi schemi nei loader e validatore; usare `defineCollection` + `glob` in `src/content.config.ts` per JSON locali ([A2]). Se si usa Zod esportato da Astro in quella versione, verificare che sia utilizzabile anche dallo script Node; in alternativa la dipendenza Zod diretta e compatibile deve essere unica. Niente schema divergente.
- Definire `WorkEntry`, `JournalEntry`, `ImageRef`, `Credit`, `SiteSettings` dai tipi inferiti. `src/data/` restituisce entry normalizzate. Id/slug ricavato esclusivamente dal basename del file; non affidarsi a una trasformazione implicita del loader: testare che l'id coincida con il filename senza estensione.
- `npm run validate`: schema, riferimenti media, slug, contenuti e budget; errore con percorso JSON e campo. `npm run prepare:media`: derivati e metadati deterministici. `npm run build`: validazione, preparazione media, `astro check`, `astro build`, check dist. `npm run test`, `npm run test:e2e`, `npm run verify:live` con contratti nei ticket. `npm run dev` prepara i media prima dell'avvio; rigenerarli quando cambiano. Tutti i passi devono funzionare da checkout pulito.
- Un solo ingresso per tutti gli URL e uno per rendering MediaImage. Evitare import dinamici arbitrari, HTML raw, MDX e plugin di CMS proprietari.

### 1.4 URL e rendering

| Percorso relativo alla root del sito | Contenuto |
|---|---|
| `/` | Home: nome/identità autoriale, selezione immagini e opere, ultimi journal, link About/Contact. |
| `/work/` | Indice Work, con link alle tre categorie. |
| `/work/comics/`, `/work/illustrations/`, `/work/sketchbook/` | Liste statiche filtrate per categoria. |
| `/work/<slug>/` | Dettaglio unico (non cambia se riclassificato). |
| `/journal/` | Diario in ordine cronologico decrescente. |
| `/journal/<slug>/` | Articolo con testo, immagini e sezioni. |
| `/about/`, `/contact/` | Pagine statiche dai dati del sito. |
| `/publication/`, `/build-info.json` | Verifica del rilascio per Andrew/tecnico, fuori dalla navigazione principale. |
| `/404.html` | File errore con link Home correttamente prefissato. |

`slug`: lower-case ASCII, cifre e trattini singoli tra segmenti, regex `^[a-z0-9]+(?:-[a-z0-9]+)*$`, massimo 80 caratteri; univoco nella propria collezione, niente sottocartelle o percent encoding. Riservati in Work `comics`, `illustrations`, `sketchbook`, `index`; in Journal `index`. Slug immutabile dopo il primo commit (anche in caso di cambio titolo/data/categoria). CMS deve impedire rename/delete delle schede, per evitare rotture accidentali. Cancellazioni o modifiche URL, se davvero necessarie, sono manutenzione tecnica con mappa redirect/tombstone. La data non entra negli URL. Canonical finale con slash terminale e slug stabile; build statica `output: 'static'`, `trailingSlash: 'always'`, `build.format: 'directory'`; generare dettaglio via `getStaticPaths()`. Nessun routing client. Liste: data DESC, poi slug ASC a parità; Home massimo 6 work e 3 journal, dalla stessa ordinazione (nessun flag in più). Indici e Home devono gestire collezioni vuote.

#### Root e project path

Valori di deploy trasmessi all'Astro config, non persistiti nei file editoriali:

| Ambiente | `SITE_ORIGIN` | `SITE_BASE` | Esempio detail |
|---|---|---|---|
| Sviluppo Antonio | `https://amattis96.github.io` | `/<repo>` | `https://amattis96.github.io/<repo>/work/flight-test/` |
| Finale preferito | `https://<owner>.github.io` | `/` | `https://<owner>.github.io/work/flight-test/` |
| Finale fallback project | `https://<owner>.github.io` | `/<repo-finale>` | `https://<owner>.github.io/<repo-finale>/work/flight-test/` |
| Locale | `http://localhost:4321` | `/` o `/preview` | test con entrambi |

In CI usare metadata di `actions/configure-pages` (verificare gli output della release scelta) per ricavare origin e base; normalizzare base senza slash finale salvo `/`. In alternativa deterministica nel solo scenario github.io senza dominio custom: derivare owner e repo da `GITHUB_REPOSITORY`, base root se nome repo è `<owner>.github.io`. Confrontare con metadata Pages e fallire su mismatch; non introdurre fallback silenzioso verso Antonio. Passare `site: SITE_ORIGIN`, `base: SITE_BASE` ad Astro ([A1]); fail-fast su variabili CI mancanti o URL/base incoerenti.

```ts
// Firma normativa; implementazione prevista nel ticket P02.
sitePath(path: string): string  // usa import.meta.env.BASE_URL
absoluteSiteUrl(path: string): URL // usa sitePath + origin, evita doppio prefisso
```

Contratto `sitePath`: accetta percorso canonico interno che inizia con un solo slash, senza base, eventuale query/fragment solo se generati in maniera sicura; concatena base normalizzata esattamente una volta. Rifiuta path esterni, traversal e doppio slash; i link HTTPS esterni seguono percorso separato. Esempi: base `/` + `/media/x.webp` → `/media/x.webp`; base `/preview` + stessi dati → `/preview/media/x.webp`. Non usare `new URL('/media/x.webp', siteConBase)` sperando che conservi il sottopercorso. Gestire navbar, pagine, immagini, srcset, favicon, CSS asset (import Astro o helper), canonical, OG image, sitemap, link interni Markdown tramite questi helper. Il prototipo usa canonical della propria URL, noindex (meta sulle pagine e robots appropriato senza bloccare lettura di noindex), non è riservato. Al go-live eliminare noindex dalle pagine editoriali, generare sitemap finale; mantenere noindex su pagina publication. Non inserire link base-specifici in testi o JSON. I link esterni tra vecchi contenuti Wix sono rimappati solo in migrazione.

### 1.5 Contratto dati v1

Tutti i file JSON sono oggetti UTF-8, senza BOM e con un entry per file, newline finale. Niente HTML, template, shortcode, riferimenti runtime, immagini Markdown inline o campi di stato `draft`, `published`, `scheduled`. Le immagini editoriali sono oggetti espliciti. Invarianti:
- `title`: stringa obbligatoria trim, 1..160 caratteri; `summary`: obbligatoria, 1..500 caratteri. `date`: stringa calendario valida `YYYY-MM-DD` (non solo regex), date di opera/diario, **non** controllo di pianificazione. Obbligatoria nel Journal, facoltativa in Work: se la data reale non è nota si omette, non si inventa.
- `order` (solo Work, intero, facoltativo): posizione tra le opere senza data, che seguono quelle datate. `ongoing` (solo Work, facoltativo): storia non conclusa, il lettore non mostra "The end".
- `cover`: ImageRef obbligatorio. `credits`: array obbligatorio 1..20 di Credit. Nessun default su licenze: Andrew deve autorizzare la pubblicazione.
- ImageRef: `src` (obbligatorio, path canonico `/media/<basename>.<ext>` senza sottocartelle, spazi, query, URL esterne, traversal); `alt` (obbligatorio, 1..500 caratteri, descrivere contenuto e funzione, non il nome del file), `caption` (opzionale, 0..500), `credit` (opzionale stringa 0..300, override specifico immagine/in aggiunta al credito dell'opera). Dimensioni reali lette dal file, non chieste all'editor.
- Credit: `name` (1..160), `role` (1..100, es. artist, writer, photography), `license` (1..300, dichiarazione di diritti o autorizzazione, non inventare licenze). Tutti richiesti; riutilizzare dati solo se pertinenti.
- Testo lungo in Markdown semplice (paragrafi, enfasi, liste, link HTTPS e link canonici al sito; nessun raw HTML, script, iframe, image, MDX, heading arbitrari che spezzino la gerarchia; titoli di sezione separati). Limite 20.000 caratteri per campo. `markdown.ts`: parse AST, convalida nodi/link e render statico sicuro con librerie fissate; vietare schemi `javascript:`, `data:`, `file:`, protocol-relative; link esterni ammessi HTTPS e mailto soltanto se previsto esplicitamente dal profilo Contact. Non interpretare Markdown come HTML trusted.
- Schema strict: sconosciuti → errore. Campi opzionali omessi o stringa vuota per optional text (normalizzazione coerente); gli array obbligatori sono sempre serializzati. CMS e schema devono combaciare: test round-trip.
- L'ordine nell'array è l'unico ordinamento delle sezioni e delle tavole/foto. Nessun campo `order` duplicato, nessun ordinamento alfabetico dei nomi file. `alt` e crediti viaggiano con l'immagine durante reorder.
- Nomi file media: ASCII lowercase e URL-safe, estensioni `.jpg`, `.jpeg`, `.png`, `.webp`; nome random sicuro o nome originale normalizzato e suffisso versione. Un asset caricato non viene sovrascritto: nuova immagine = nuovo path. Riutilizzo del medesimo file per cover e tavola ammesso, con alt contestuale. Duplicati all'interno di una singola sequenza tavole vietati, salvo futura revisione del contratto. Nessun hotlink.

#### 1.5.1 Modello Fumetto (Work)

Il nome del modulo è Fumetto (interfaccia inglese proposta: **Comic / Work**). È volutamente polivalente: `category` è uno di `comic`, `illustration`, `sketchbook`; nessuna terza collezione. Il lettore lineare vale anche per sequenze di illustrazioni/taccuini. Campi aggiuntivi:
- `category` obbligatorio; `intro` Markdown facoltativo; `sections` obbligatorio, 1..20 oggetti.
- Sezione: `heading` (1..120), `text` (Markdown facoltativo), `pages` (1..50 oggetti Page). Massimo 80 tavole totali per opera nell'MVP; titoli di sezione visibili e anchor generato da indice, non URL permanente.
- Page: `image` ImageRef obbligatorio; `description` testo Markdown facoltativo per lettura estesa. Per tavole con balloon/dialoghi o azione complessa, includere trascrizione o descrizione esaustiva nel campo `description` (responsabilità editoriale; non automatizzare OCR né affermare che alt breve equivalga alla storia). Tavole senza testo che necessitano descrizione estesa la riportano qui.
- Esempio minimo completo (`content/work/flight-test.json`), immagini segnaposto originali da creare nel collaudo, non tratte da Flight:

```json
{
  "title": "A Small Journey",
  "summary": "A fictional test comic about a paper boat.",
  "date": "2026-12-18",
  "category": "comic",
  "cover": {
    "src": "/media/flight-cover.webp",
    "alt": "A paper boat under a round moon"
  },
  "credits": [
    {"name": "Demo project", "role": "art and writing", "license": "Original placeholder for prototype; approved for this test"}
  ],
  "intro": "A short journey told in pictures.",
  "sections": [
    {
      "heading": "Departure",
      "pages": [
        {
          "image": {
            "src": "/media/flight-01.webp",
            "alt": "A paper boat leaves a quiet riverbank"
          },
          "description": "A paper boat drifts away from the bank. No dialogue."
        },
        {
          "image": {
            "src": "/media/flight-02.webp",
            "alt": "The boat passes under a small bridge"
          },
          "description": "The current carries the boat into the shadow of a bridge."
        }
      ]
    }
  ]
}
```

L'esempio minimo ha 2 tavole; il test P08 richiede 8 e 2 sezioni, non usare l'esempio minimo come prova di accettazione.

#### 1.5.2 Modello Journal

Modulo **Journal**: viaggi, foto, note; `category` obbligatoria in `travel`, `photo`, `note`. `sections` obbligatorio 1..30; ciascuna sezione ha `heading` obbligatorio, `text` Markdown facoltativo e `images` array obbligatorio (anche vuoto) di 0..20 ImageRef, totale massimo 60 foto. Ogni sezione contiene testo non vuoto oppure almeno una foto. Render titolo sezione, testo poi immagini in ordine. Per alternare testo e foto si aggiungono sezioni. Data esprime giorno del diario. Nessuna geolocalizzazione obbligatoria.
Esempio `content/journal/coast-notes.json`:

```json
{
  "title": "Notes from the coast",
  "summary": "A fictional day by the sea.",
  "date": "2026-12-18",
  "category": "travel",
  "cover": {"src": "/media/coast-cover.webp", "alt": "A stylized distant shoreline"},
  "credits": [
    {"name": "Demo project", "role": "text and images", "license": "Original placeholder for prototype; approved for this test"}
  ],
  "sections": [
    {
      "heading": "Morning",
      "text": "The harbor was quiet. **A fictional diary entry.**",
      "images": [
        {"src": "/media/coast-01.webp", "alt": "A stylized harbor at dawn", "caption": "First light"}
      ]
    },
    {
      "heading": "Evening",
      "text": "A few notes before heading home.",
      "images": []
    }
  ]
}
```

#### 1.5.3 Dati sito fuori dall'editor iniziale

`content/site.json`: `name` ("Stir Fried Liver"), `author` ("Andrew Chen"), `language` (BCP 47; proposta `en`, da confermare), `homeIntro` (plain text), `about` (Markdown), `contactLinks` array con `label` e URL HTTPS o mailto esplicitamente autorizzato; `portrait` opzionale ImageRef. Nessun numero/tagline fittizi attribuiti ad Andrew come reali. Se non c'è contatto autorizzato, pagina Contact con testo neutro senza dati inventati; il rilascio richiede conferma del canale pubblico. Home, About e Contact saranno modificabili dal responsabile tecnico, non dal CMS iniziale; documentare la scelta e non introdurre un terzo modulo. Lingua dell'interfaccia del sito/editor/guida da concordare; non dedurre la lingua dalle origini di Andrew.

### 1.6 Media, prestazioni e accessibilità

Non caricare RAW, TIFF, PSD, file Procreate/Clip Studio, scansioni originali o archivi ZIP. Andrew mantiene il master (con backup separato e indipendente da GitHub) e pubblica solo la copia web, esportata localmente in sRGB, senza coordinate GPS/EXIF privati, metadati superflui o watermark non autorizzati. Niente servizi cloud extra obbligatori. Non presumere che Pages CMS ridimensioni o ripulisca automaticamente gli upload: i limiti documentati sono controlli di formato/dimensione file, non una pipeline garantita di ottimizzazione ([P5]).

| Uso | Export web consigliato | Limite di ammissione MVP |
|---|---|---|
| Tavola/illustrazione | WebP qualità alta o PNG per tratto che lo richiede; larghezza 1600–2000 px circa, proporzioni originali | max lato 3200 px; max 2 MiB |
| Fotografia | WebP/JPEG, lato lungo 1600–2400 px, qualità 80–88 indicativa | max lato 3200 px; max 1 MiB per foto di Journal (cover inclusa) |
| Cover | Stesso frame riusabile, formato web, senza testo essenziale tagliato | max 2 MiB Work / 1 MiB Journal |
| Ogni media non ancora associato a entry | WebP/JPEG/PNG, esportazione già ottimizzata | 2 MiB, max lato 3200 px, min 1 px, max 10 megapixel, statica |

Non degradare leggibilità delle tavole per raggiungere un valore arbitrario: se testo/lineart risultano sfocati, riesportare o dividere in tavole; eccezioni ai limiti sono modifiche al contratto da discutere. Il limite 2 MiB si imposta nel CMS (in byte, 2097152) e nello script; il limite Journal è anche validato dal riferimento al file. Validare effettivo formato decodificato, dimensioni, assenza di animazione, file regolari (no symlink), metadata privati e namespace, non solo estensione. Il validatore deve rifiutare i metadati sensibili rilevati e mostrare istruzioni di riesportazione; non considerare segreta un'immagine già committata. Se un file non è referenziato, warn (normale durante upload), non errore per orfanità; un asset non valido resta errore anche se orfano.

**Derivati**: i file in public sono copiati da Astro senza ottimizzazione automatica ([A3]). Script `prepare-media.ts` usa Sharp (versione bloccata), legge solo sorgenti valide, produce WebP responsive a 480, 960, 1600 px di larghezza senza upscale (massimo 3 varianti; deduplicare dimensioni sovrapposte, dimensioni reali registrate). Per PNG con trasparenza mantenere alpha, per lineart usare modalità lossless o qualità appropriata con verifica visiva. Output `public/_media/<stem>-<hash_contenuto>-<width>w.webp` (hash breve deterministico, derivati non in Git), manifest `src/.generated/media.json` mappa URL canonico a width, height, size e srcset. Generare solo derivati delle immagini referenziate, pulendo la directory generata a ogni build; la copia pubblica web-ready originale resta raggiungibile per apertura a piena risoluzione. `MediaImage.astro` usa manifest e `sitePath`, attributi width/height reali e sizes coerenti con layout, `srcset` funzionante su entrambi i base. Cover/first meaningful image above fold eager prioritaria, resto lazy con decoding async; evitare preload indiscriminato. Nessun layout shift visibile per dimensioni mancanti, nessuna richiesta per originali esterni. Mai committare i derivati dall'Action; evita loop.

**Budgets di progetto, non quote del provider**: target mediano 250–500 KiB per immagine destinata a reader a 960px; warning sopra 500 KiB, test qualitativo su lineart. Soglia di warning Working Tree media 300 MiB e dist 500 MiB; blocco a dist 800 MiB per margine rispetto al limite Pages; rendicontare dimensione Git pack durante manutenzione (warning a 750 MiB). Ogni build stampa dimensioni per entry, media, dist e lista orfani. Git conserva anche le vecchie versioni di file cancellati: pulizia di working tree non riduce automaticamente storia. Non risolvere la crescita rewriteando la storia senza backup e autorizzazione. Come riferimento GitHub documenta raccomandazione di 1 GB per repo sorgente Pages, limite sito pubblicato di 1 GB, banda mensile soft di 100 GB, timeout deployment di 10 minuti; limite soft di build/ora esplicitamente non applicato ai custom workflow ([G2]). Verificare sempre limiti correnti, disponibilità e costi Actions/hosted CMS prima del rilascio, senza promettere capacità illimitata.

**Lettura**: mobile-first a partire da 320 px; content col ~70ch per testo, reader più ampio ma limitato dalla larghezza originale; una tavola per riga in ordine DOM, niente carosello obbligatorio, swiping o scroll hijacking. Spreads preservate come tavola, senza crop; apertura tavola piena in link standard se necessaria, niente lightbox MVP. Navigazione precedente/successiva tra opere facoltativa solo se utile; niente JS necessario a leggere il fumetto. Cards mostrano copertine non distorte, eventuale crop solo decorativo con verifica delle zone importanti.
- Landmark semantici, skip link, H1 singolo, gerarchia titoli corretta, label comprensibili, focus visibile, target touch almeno 44 px di progetto, tastiera, contrasto WCAG 2.2 AA come obiettivo, zoom 200%, `prefers-reduced-motion`. `figure/figcaption` per didascalie; alt originale (decorative duplicate possono usare alt vuoto soltanto se già rappresentate nel medesimo link/contesto, non per tavole). Descrizioni estese accessibili e coerenti con ordine; niente sola immagine per navigazione.
- Smoke browser a 320/390/768/1440 px, no horizontal overflow, nessuna 404 in console/network, test no-JS, tab/zoom, axe sui template (zero violazioni critical/serious; controllo manuale per il resto). Profilo throttling mobile sui fixture: primo contenuto visivo senza dover scaricare le 8 tavole; verificare network e distinguere lazy loading (il browser può caricare anticipatamente le immagini vicine al viewport) da eager totale. Non fissare benchmark cronometrico assoluto sul runner; annotare mediana di tre misure e dispositivo/rete, budget bytes sopra.

## 2. Pubblicazione: dal salvataggio all'online

### 2.1 Meccanismo e autorizzazioni (verificato su fonti, da provare nel repo)

Pages CMS hosted, ufficialmente, salva le modifiche in commit sul branch selezionato. Per i collaboratori invitati via email scrive tramite l'installazione della GitHub App sul repo, con identità dell'app di default ([P1],[P2],[P3]). Per i manager che entrano con GitHub l'attribuzione può differire; l'autore visualizzato non dimostra quale credenziale ha eseguito il push. Scegliere come percorso operativo di Andrew l'invito email, con identità commit di default `app`, evitando di pubblicare il suo indirizzo personale nei commit. Andrew possiederà comunque GitHub al termine e potrà amministrare il repo una tantum. Testare che il suo accesso editoriale, anche se proprietario dell'account GitHub, continui a funzionare via email e dia solo l'interfaccia dei due moduli; non presumere che un manager possa essere limitato tramite ruoli CMS.

GitHub esclude normalmente gli eventi prodotti dal `GITHUB_TOKEN` di un workflow per evitare ricorsione; la propria documentazione distingue tale token da credenziali di altre GitHub App/PAT, con cui è possibile far scattare altri workflow ([G3]). La scrittura di Pages CMS è esterna alle Actions e non usa quel token effimero: il comportamento atteso è un evento `push` reale su `main` che avvia `deploy.yml`. Non servono webhook aggiuntivi, dispatch per ogni save, PAT o commit costruiti dal workflow. Dimostrazione richiesta P07/P08 e H03: verificare tipo evento push, ref, actor/installation disponibile nei log/event metadata, SHA, artifact e URL. Il risultato non è deducibile dal solo nome del bot. Per audit raccogliere solo campi non sensibili; non loggare dump dell'intero contesto GitHub.

**Protezione `main`:** un commit editoriale diretto deve essere accettato prima che il workflow possa validarlo. Non richiedere PR, approvazioni, status check preventivi né deployment precedente obbligatorio; non imporre signed commits senza prova della specifica modalità di firma CMS. Le regole relative alle modifiche dirette possono altrimenti impedire il commit, anche con una installazione autorizzata ([G4],[G5]). Consentire push a proprietario/tecnici autorizzati e App installata secondo le opzioni effettivamente offerte al tipo di account; bloccare force push e cancellazione di main mediante regola/ruleset se disponibile, senza bypass generali. Nessun accesso in scrittura ad altri account o App; verificare i permessi effettivi richiesti dall'installazione e rifiutare accesso a tutti i repository dell'account. Non assumere che la limitazione di path via YAML sia un security boundary GitHub: la App resta un soggetto repository-level. Le regole per app specifiche, availability per piano/account e bypass vanno verificate nelle Settings reali. Un blocco incompatibile è un fallimento P07, non un motivo per disattivare protezioni alla cieca. Se sono obbligatorie policy aziendali incompatibili o non accettabile il perimetro di scrittura, fermarsi e ridiscutere strategia; il piano B non supera magicamente una regola GitHub.

Le PR tecniche possono avere check e revisioni volontari, ma non costituiscono workflow editoriale. **Gate di contenuto è la riuscita di CI prima del deploy, non la possibilità di committare.** Un errore in main potrà rimanere nella storia, ma la release invalida non verrà resa online tramite Pages. I dati committati nel repo pubblico sono tuttavia già pubblicamente leggibili.

### 2.2 Workflow normativo

Due workflow:
1. `validate.yml`: su pull_request verso main (tecnico), stesse validazioni/build/test con entrambe le configurazioni base, no deploy, `contents: read`, niente segreti né `pull_request_target`.
2. `deploy.yml`: trigger `push.branches: [main]`, senza path filters (media, schemi, config e contenuto possono cambiare separatamente), e `workflow_dispatch` da main solo per ripetizione eccezionale a cura del tecnico; non pubblicare da PR o branch di feature. Nessun `schedule`. Run serializzati a livello intero workflow, stesso gruppo `pages-production`, `cancel-in-progress: false`. Settings Pages source GitHub Actions e ambiente `github-pages`: branch main, nessun approvatore di routine. Verificare se l'environment consente tale protezione nel piano attivo. Deploy job `needs: build` ed eseguito solo se success.

GitHub documenta i custom workflow Pages con `configure-pages`, `upload-pages-artifact`, `deploy-pages`, permessi `pages: write` e `id-token: write` nel deploy job ([G6]). Non usare un'Action che committi HTML in un altro branch. In P06 scegliere le release ufficiali aggiornate e pin di SHA completi verificati; non copiare versioni obsolete a priori. Schema operativo, non YAML pronto da eseguire:

```text
on push(main) / dispatch(main)
concurrency: pages-production, cancel-in-progress false
build [contents: read]:
    resolve immutable target_sha = HEAD main when the serialized run starts
    checkout target_sha (persist-credentials: false)
    configure-pages -> SITE_ORIGIN, SITE_BASE
    npm ci
    npm run test
    npm run build (includes validate, prepare media, Astro check, dist check)
    npm run test:e2e against target-base dist
    publish source_sha, event_sha, run_id to job summary
    upload-pages-artifact(dist)
deploy [contents: read, pages: write, id-token: write]:
    needs: build; environment github-pages; main only
    deploy-pages -> page_url
verify [contents: read]:
    needs: build, deploy
    npm run verify:live -- expected SHA, run ID and page URL
    publish result to summary
```

Permessi di ogni job espliciti e minimi; `configure-pages` deve operare sulla configurazione Pages già abilitata (non richiedere privilegi per abilitarla in automatico). Controllare permessi indicati dalla release scelta; aggiungere solo quelli documentati, senza concedere scrittura al build. Solo deploy può pubblicare l'artifact; separare output immutabile del job build da repo sorgente. Nessun input Markdown/file path deve essere interpolato in una shell. `verify` fallisce con diagnostica se il deploy è riportato riuscito ma le risorse non sono raggiungibili. Un fallimento post-deploy non significa automaticamente che la vecchia versione sia ancora online: indicare "incongruenza nella verifica" e procedere al recovery. Il job verifica non deve distribuire o committare nulla.

#### Push ravvicinati e ordine reale

GitHub Actions concurrency per default ha un solo run attivo e uno pending; un nuovo pending sostituisce il precedente, non è una FIFO affidabile ([G7]). Non si promette un deploy per ogni commit. Scartare pending intermedi è desiderabile (upload, save di più schede). Non interrompere un deploy attivo per evitare stati ambigui. Per evitare un run vecchio in coda che ridistribuisce un artifact obsoleto, ogni run serializzato legge **HEAD di main all'inizio del build** (es. via `git ls-remote` su origin con credenziali di sola lettura ove necessarie), fissa/verifica quel SHA prima del checkout definitivo e costruisce solo quel contenuto. Nessuna consultazione successiva del branch per i file dell'artifact. Il prossimo run, anche se originato da un push più vecchio, costruisce il nuovo HEAD; con main fast-forward il source non torna indietro. Può essere visibile una revisione intermedia coerente prima del nuovo deploy, non un mix di file. Se il nuovo HEAD invalido non passa CI, resta l'ultima release valida (anche se comprende modifiche precedenti); correggere HEAD.

Conseguenza intenzionale: `github.sha` / SHA mostrato nel run può essere quello dell'evento, differente dal commit realmente buildato. Registrare entrambi, il `run_id` e la differenza esplicitamente. La fonte per "quale commit è online" è il manifest dell'artifact verificato via HTTP, non il badge GitHub del run da solo. Caso isolato (senza altre modifiche): event SHA = source SHA. Test reale con tre push ravvicinati, incluso upload, e ultima revisione distinguibile; verificare che una volta terminati i run il manifest punti all'ultimo HEAD valido, nessuna regressione tardiva e tutti i cambi conservati. Testare manual dispatch lanciato su main e rifiuto su altri ref. In caso di evento mancante, outage, run interamente fallito o coda senza run utile, il runbook prevede singola esecuzione manuale dopo diagnosi, non retry automatici ricorsivi né scheduler.

### 2.3 Stati operativi e verifica pubblica

Non confondere il pulsante nativo **Save** (per Andrew equivale a "Pubblica") con la visibilità sul sito. La UI di Pages CMS è del provider e non va rinominata con hack. Può salvare modifiche non committate nel browser ([P1]); non sono bozze sincronizzate o una garanzia di recovery. Upload di media e salvataggio scheda possono essere commit distinti, da verificare P08; caricare solo immagini già autorizzate.

| Stato | Segnale/evidenza | Cosa fa Andrew |
|---|---|---|
| Non salvato | Form in modifica; commit non confermato. | Continua a modificare, nessuna pubblicazione. |
| Salvato in Git | Conferma del CMS; tecnico controlla commit SHA, file e ref. | Attende; non premere ripetutamente Save. |
| Pubblicazione in corso | Nuovo HEAD non ancora coincidente con manifest online o run queued/in_progress. | Apre pagina "Publication status", aggiorna e attende. |
| Online | Build manifest pubblico relativo al source SHA, run verificato e URL dell'entry con versione prevista. | Apre il sito e controlla testo/copertina/tavole in ordine. |
| Fallimento salvataggio | CMS rifiuta commit/upload o conflitto. | Legge messaggio, corregge e salva; non presumere perdita o successo. |
| Fallimento deploy | Run appropriato fallito prima del deploy; oppure verifica post-deploy fallita (stato diverso). | Corregge dati se messaggio chiaro, altrimenti contatta il responsabile tecnico; non è online finché non verificato. |
| Sostituito/superato | Run intermedio cancellato perché raggruppato o SHA antenato di una successiva release. | Verifica che la modifica prevista sia compresa nello snapshot effettivamente online; non rilanciare automaticamente. |
| Non verificabile | API/rete/cache non disponibile, nessun run osservabile, stale manifest. | Non concludere né successo né fallimento; ricontrollare o consultare assistenza. |

**Manifest** statico generato durante build in `/build-info.json` (endpoint Astro prerenderizzato). Contiene solo dati pubblici: `schemaVersion: 1`, `sourceSha` (40 caratteri hex attuali; verificare algoritmo Git futuro), `eventSha`, `runId`, timestamp UTC build, `siteBase`, array entries { collection, slug, path canonico, digest SHA-256 normalizzato di JSON e checksum dei media referenziati }. Digest serializzazione JSON deterministica con chiavi ordinate (array mantengono ordine), includere bytes hash di ogni media referenziato; libreria comune a build e verify. Manifest senza email, deploy token, indirizzi privati o informazioni runtime. Include anche build locale con flag `local` e nessuno SHA inventato. Verificare HTTP con breve retry bounded (proposta: 15 tentativi ogni 10s con query cache-busting e verifica body, timeout per richiesta), non considerare cache-busting una garanzia contro tutte le cache. Confrontare manifest SHA e runId, HTTP 200 di Home e due entry fixture o tutte le entry nel manifest se ridotte; per entry modificata verificare digest atteso, titolo e immagini referenziate/ordine nel DOM; le prove reali richiedono anche screenshot visivo. Se lo stesso SHA è ridistribuito, runId distingue la nuova release. In run successivo, verificare `git merge-base --is-ancestor <sha-save> <sha-online>` e digest o contenuto previsto comprendente eventuali correzioni successive: un antenato non prova da solo che una modifica sia ancora presente (potrebbe essere stata revertita).

**Status page minimale**, non un nuovo CMS: `/publication/` serve sempre e solo una pagina Astro statica con link Home, ultimo source SHA/timestamp, istruzioni editor in lingua confermata; URL salvabile da Andrew nei preferiti. Per distinguere failure da attesa senza costringerlo ad aprire GitHub, piccolo controllo JS *su click* "Check publication": lettura non autenticata dell'HEAD pubblico main e degli ultimi run pubblici di `deploy.yml` tramite API REST GitHub, e manifest con cache busting. Nessun token, storage, dati dell'utente, chiamata durante la lettura delle opere, polling/scheduler o backend. Owner/repo di questa pagina sono pubblici e derivati in fase build da repository di deploy (non hardcoded Antonio). Endpoint previsti:
- `GET https://api.github.com/repos/{owner}/{repo}/commits/main` (SHA HEAD);
- `GET https://api.github.com/repos/{owner}/{repo}/actions/workflows/deploy.yml/runs?branch=main&per_page=5` (runId/event SHA/status/conclusion), consentito per dati pubblici secondo documentazione API ([G9]); verificare effettiva disponibilità senza login da browser/CORS, rate limit ed header minimi nel P06/P08.

Se SHA online = HEAD e runId del manifest corrisponde a un deploy/run verificato o allo stato precedente riuscito, mostra "ultima revisione online"; la pagina dell'opera va comunque aperta per verifica semantica. Se source è inferiore a HEAD, recente run non concluso → "in corso"; run appropriato fallito → "pubblicazione fallita/non verificata", distinguendo se manifest è cambiato e senza attribuire arbitrariamente il target SHA al solo evento. Se run non correlabile (build start snapshot diverso da evento, lista incompleta, cache, API 403/429/offline, output incongruente), mostra "non verificabile / ultimo online [timestamp]", non falso verde o falso rosso. Se nuovo sito non ha ancora un manifest (primo deploy), si usa tecnico in fase setup. Niente status per ciascuna scheda o notifiche automatiche. Il controllo è Best-effort, non è gate deploy né requisito per i visitatori. Documentare la distinzione tra run canceled sostituito, failure e checksum mismatch. Per un aggiornamento semplice a 1 commit l'esito deve essere verificabile da Andrew con i due preferiti CMS + pagina pubblica, senza UI GitHub. Se controllo API non può funzionare durante la prova, usare conferma CMS + manifest pubblico e verifica visiva; failure resta "non verificabile" lato Andrew, da gestire tramite tecnico; decidere esplicitamente se questo limite è accettabile nel gate P08, non costruire un servizio status.

Non presumere che Pages CMS mostri tutti i run scattati automaticamente da push: la funzione Actions documentata avvia workflow configurati on demand e ne traccia l'esito ([P6]); non è prova di un monitor universale. Non richiedere un pulsante Deploy aggiuntivo o abbonamento per pubblicazioni normali. Gli stati editoriali sono osservazioni di Git/CI/HTTP, non nuovi campi nei contenuti.

### 2.4 Correzione, rollback, incidenti

- **Errore comune / contenuto già online:** aprire entry, correggere e Save. Nuovo commit; nessun rename, ripush manuale o approvazione. Sostituire media con nuovo nome, aggiornare solo riferimento. Non cancellare immagini condivise dal CMS nel flusso ordinario.
- **Contenuto invalido in Git:** il deploy si blocca in validate/build. Il messaggio (path, indice, campo) è nel log; Andrew può correggere campo mancante o riferimento semplicemente nell'editor. Un asset non valido non referenziato deve essere rimosso o corretto dal tecnico se non possibile nel CMS; upload valido ma orfano non blocca.
- **Conflitto:** evitare editor tecnico sulla stessa entry nel momento del salvataggio. CMS dichiara risoluzione per campi in caso di modifica concorrente ([P1]); verificare realmente su campi nested. Non forzare overwrite se non verificato. Andare sulla versione aggiornata, ripetere intenzionalmente la correzione.
- **Rollback release:** dal tecnico, `git revert <commit>` selettivo su main (o nuovo commit ripristinando i soli file interessati da SHA noto valido); non usare reset --hard/force push sulla storia pubblica. Se più commit upload/entry dipendono tra loro, ripristinare insieme entry e media necessari, mantenendo correzioni non correlate. Eseguire validate localmente, push, verificare nuovo SHA online. Non reinstallare Pages né usare artifact vecchio come sorgente duratura. Se non è recuperabile in editing, ripristino da bundle Git, poi commit o creazione di nuovo repo secondo H04.
- **Errore dopo deploy:** controllare manifest e pagine; per cache attendere il retry bounded, per effettiva regressione revert. Una validazione riuscita ma deploy fallito non autorizza a chiamarlo online. Non rilanciare indefinitamente.
- **Dati sensibili o contenuti non autorizzati in repo pubblico:** sospendere nuove pubblicazioni, rimuovere o ruotare immediatamente i segreti/accessi, contattare responsabile, valutare rimozione dalla storia e cache secondo procedura ufficiale separata. Il revert non cancella le copie già distribuite.

### 2.5 Confine pubblico e privacy

Nel repo pubblico sono leggibili codice, workflow, configurazione CMS, doc, fixture valide, file JSON, immagini/caricamenti anche non ancora referenziati, commit, autori/committer, e storia con versioni rimosse; CI log/artifact secondo le regole GitHub. La copia web pubblicata espone HTML, parte dei file public e manifest. Non pubblicare informazioni personali non richieste, originali, licenze non autorizzate, nominativi/email di test non destinati al pubblico, chiavi SSH, cookie, PAT, segreti CMS, log contenenti dati sensibili. Non conservare bozze private, screenshot contenenti sessioni o backup nel repo. Sin dall'inizio privatezza degli originali separata da Git; la presenza di robots/noindex non protegge l'accesso. Verificare che gli asset e la storia da trasferire siano leciti e già sanitizzati. Il documento e i runbook non devono esporre dati riservati.

## 3. Editor: prima Pages CMS, poi eventuale alternativa locale

### 3.1 Configurazione da realizzare in P05

Pages CMS supporta JSON e campi strutturati, liste annidate riordinabili, form personalizzabili, campi immagine con upload/media library e filename con template ([P4],[P5]). La prova effettiva del round-trip è obbligatoria. La configurazione è adattatore, non fonte di verità dello schema. Non usare generatori AI del provider né funzionalità pro non necessarie. La pagina ufficiale Billing descrive il piano Free per editing, media e collaboratori, e riserva ruoli granulari/cloud storage al Pro ([P7]); non assumere quote/prezzi permanenti o acquisti necessari. L'uso di ruoli non è requisito per un solo autore proprietario, ma il perimetro di sicurezza va accettato esplicitamente.

L'App viene installata dal manager sul solo repo di test. Andrew riceve invito a email da lui confermata, senza ricevere token di Antonio né essere aggiunto come GitHub collaborator nel prototipo. In ciascun branch attivo esporre solo i moduli necessari: non considerare il branch selector una protezione, perché i collaboratori standard possono vedere più branch secondo la configurazione e non si presume l'accesso a ruoli Pro. Nessun branch con configurazioni più permissive, codice editabile o dati sensibili. Nessuna voce `actions`, file generici, source/config editor per collaboratore. Disabilitare rename/delete delle collezioni; media: verificare disponibilità dei controlli, e se deletion/replacement non disabilitabili sul piano adottato, la guida proibisce l'operazione e il validatore blocca media mancanti (non è una restrizione GitHub). Mappatura completa di campi, in lingua inglese proposta per Andrew:

```yaml
# Estratto SPECIFICATIVO: P05 deve completare e collaudare ogni campo.
media:
  input: public/media
  output: /media
  extensions: [jpg, jpeg, png, webp]
  maxsize: 2097152
  rename: random
settings:
  content:
    merge: true
  commit:
    identity: app
components:
  imageRef:
    type: object
    fields:
      - {name: src, label: Image, type: image, required: true}
      - {name: alt, label: Alternative text, type: string, required: true}
      - {name: caption, type: string}
      - {name: credit, type: string}
  credit:
    type: object
    fields:
      - {name: name, type: string, required: true}
      - {name: role, type: string, required: true}
      - {name: license, type: text, required: true}
content:
  - name: work
    label: Comic / Work
    type: collection
    path: content/work
    format: json
    filename: {template: "{primary}.json", field: create}
    subfolders: false
    operations: {rename: false, delete: false}
    view:
      primary: title
      fields: [title, date, category]
      default: {sort: date, order: desc}
    fields:
      - {name: title, type: string, required: true}
      - {name: summary, type: text, required: true}
      - name: date
        type: date
        required: true
        options: {format: "yyyy-MM-dd"}
      - name: category
        type: select
        required: true
        options: {values: [comic, illustration, sketchbook]}
      - {name: cover, component: imageRef, required: true}
      - {name: credits, component: credit, required: true, list: {min: 1, max: 20}}
      - {name: intro, type: rich-text}
      - name: sections
        type: object
        required: true
        list: {min: 1, max: 20}
        fields:
          - {name: heading, type: string, required: true}
          - {name: text, type: rich-text}
          - name: pages
            type: object
            required: true
            list: {min: 1, max: 50}
            fields:
              - {name: image, component: imageRef, required: true}
              - {name: description, type: rich-text}
  - name: journal
    label: Journal
    type: collection
    path: content/journal
    format: json
    filename: {template: "{primary}.json", field: create}
    subfolders: false
    operations: {rename: false, delete: false}
    view:
      primary: title
      fields: [title, date, category]
      default: {sort: date, order: desc}
    fields:
      - {name: title, type: string, required: true}
      - {name: summary, type: text, required: true}
      - name: date
        type: date
        required: true
        options: {format: "yyyy-MM-dd"}
      - name: category
        type: select
        required: true
        options: {values: [travel, photo, note]}
      - {name: cover, component: imageRef, required: true}
      - {name: credits, component: credit, required: true, list: {min: 1, max: 20}}
      - name: sections
        type: object
        required: true
        list: {min: 1, max: 30}
        fields:
          - {name: heading, type: string, required: true}
          - {name: text, type: rich-text}
          - {name: images, component: imageRef, list: {min: 0, max: 20}}
```

Specificare nel CMS help text che le immagini si inseriscono solo nel relativo campo, non nel rich-text; il Markdown generato deve essere accettato dal validatore. Ogni data è stringa (format esplicito), alt e credit conservati con reorder. Testare eventuale serializzazione `images` vuoto/optional e assenza di campo: se Pages CMS omette un array vuoto, l'adattatore del loader e il validatore devono normalizzarlo entrambi a [] (feedback esplicito in P05, aggiornare schema prima di integrare). Se il rich-text richiede opzioni per Markdown, usare solo quelle documentate dalla versione hosted. Se non evita inserimento HTML o immagini nel testo, aggiungere istruzione esplicita e validate; semplificare a `text` con Markdown se necessario e Andrew lo accetta. `settings.content.merge: true` tutela campi non esposti; schema strict comunque rifiuta chiavi inattese. Prova salva-apri-salva senza modifiche: confrontare valori semantici, non whitespace o ordine chiavi JSON; nessuna mutazione di tipi/ordine/path. Il filename viene proposto dal titolo al create ma può essere corretto nel campo dedicato; verificare collisioni, campo bloccato dopo creazione e operazioni disabilitate; se un tentativo di titolo duplicato sovrascrive una scheda, NO-GO. Il CMS non garantisce limiti cross-field (totali 80/60, slug riservati, crediti etc.): il validatore CI sì.

### 3.2 Prova end-to-end con Andrew

**Prerequisiti:** P01–P07 completi; URL di Antonio funzionante; non index; accesso CMS invitato, permessi annotati; immagini sintetiche neutre o fornite con autorizzazione. Non precompilare tutte le schede per Andrew: una entry minima solo per test tecnico; i due contenuti valutativi devono venire creati da lui dal form. Non richiedere password/OTP in chat. Usare stesso browser/dispositivo previsto per la pubblicazione, più test mobile come lettore. Guida di una pagina con 2 preferiti (editor e status), limite media, differenza Save vs online, correzione, contatto tecnico, niente Git. L'osservatore non interviene durante percorso normale.

| ID test | Compito | Successo osservabile |
|---|---|---|
| E01 | Accettare invito e riaprire CMS in nuova sessione | Andrew entra autonomamente via metodo autorizzato; non apre GitHub, vede solo i moduli e libreria previsti. Verificare assenza accesso config/azioni e identità commit. |
| E02 | Preparare/upload 9 asset web (cover + 8 tavole originali segnaposto, numerate chiaramente 01..08); categorie e crediti | Senza file manager Git, conversioni manuali complesse o hotlink; no originali. Se serve, una sola procedura di export nativa/repeatable. |
| E03 | Creare Fumetto stile lettura Flight (racconto fittizio di barchetta; due sezioni 4+4), scegliere cover, 8 alt, descrizione dove serve, crediti, data, slug stabile | Il form conserva ordine 01..08. Prima di Save scambiare tavole 03/04 e ripristinarle, spostare una tavola tra sezioni (se drag tra liste non disponibile, rimuovi/aggiungi scegliendo stesso file e riportando alt), poi riordinare sezioni e ripristinare ordine. |
| E04 | Save Fumetto e attendere | Commit creato tramite App su main; workflow push non manuale, ultimo manifest e pagina corrispondenti. Reader mostra 8 tavole in ordine e caption/credit; cover e alt corretti a 390px e desktop. |
| E05 | Creare Journal fittizio: 3 sezioni (testo + 2 foto, solo testo, foto + caption), cover, crediti e reorder foto | Salva e riapre senza perdita di campi; percorso Journal corretto, testo Markdown leggibile e link funzionanti. |
| E06 | Correggere titolo del Fumetto, alt della tavola 05 e invertire 06/07; correggere la didascalia del diario | Stessi slug/URL, nuovi commit automatici, modifica effettivamente online; nessuna duplicazione schede. |
| E07 | Provare record invalido (campo required, estensione non valida, file 2 MiB + 1 byte, slug duplicato) | Errore comprensibile o CI block per invarianti non esposte; nessun record preesistente sovrascritto. Ripristinare fixture senza dati reali. |
| E08 | Indurre failure CI controllato con file media referenziato assente su test tecnico, successiva correzione/revert | Manifest e sito rimangono alla release valida prima del deploy, errore individuato, recovery nuovo commit. Andrew sa interpretare "in corso/non online"; verifica failure o limite "non verificabile" nel caso status API indisponibile. |
| E09 | Simulare errore rete dopo upload e prima/durante Save; due finestre concorrenti sullo stesso record | Nessuna falsa conferma, recupero modifiche secondo modalità effettiva CMS, nessun overwrite silenzioso, nessun doppione. |
| E10 | Tre salvataggi ravvicinati in record diversi; poi stessa entry corretta | Final SHA HEAD oppure fallimento spiegato; ultimo contenuto di entrambi gli entry presente. Test commit/manifest/ordine come §2.2. |
| E11 | Verificare deployment project base e root simulata; tab tastiera, zoom 200%, no-JS, lenta rete mobile | Nessuna URL spezzata, no perdita contenuto o crop, immagini leggibili, rispetto §1.6. |
| E12 | Ripetizione autonoma a distanza di una giornata/sessione in nuovo login | Andrew ripete create/upload/reorder/save/verifica/correzione senza assistenza, guidato solo da una pagina di istruzioni. |

Per E01–E06/E12 la persona che esegue è Andrew, non un agente che simula l'usabilità. Indicazioni temporali di progetto: registrare elapsed Save→commit→workflow→deploy→verifica; target ≤5 minuti per la maggioranza delle pubblicazioni demo e ≤15 minuti per un caso isolato salvo outage, non SLA del fornitore. Dati di prova: timestamp UTC, actor/ref/SHA, lista file cambiati, workflow run id/URL, source SHA del manifest, URL pagina e 2 screenshot senza credenziali, esito/criticità e firma di accettazione di Andrew. Se una prova fallisce, ticket correttivo limitato, rieseguire caso e regressioni; non promuovere a go-live sulla sola documentazione o test eseguito dal tecnico.

#### Quando attivare piano B

NO-GO CMS hosted se, dopo una correzione ragionevole di configurazione e ripetizione del test, sussiste almeno un blocker:
- identità/accesso email impossibile o Andrew obbligato a usare direttamente GitHub ogni volta; piano/costo/permessi necessari non accettati;
- non è possibile creare e riordinare 8 tavole con alt e sezioni/foto senza perdita di dati, rename indesiderato, overwrite o operazioni troppo complesse;
- pubblicazione push non avviata o bloccata dalle regole non risolvibili in modo accettabile; impossibile verificare il contenuto o distinguere errori senza assistenza abituale;
- upload di normali export web è sistematicamente impraticabile; errori o collisioni frequenti, performance editor incompatibile con uso reale; il CMS impone formato proprietario o storage necessario non accettabile;
- Andrew giudica il percorso non gestibile da solo oppure il perimetro dell'App non accettabile per il proprietario.

Se il problema è Astro/Pages, immagini troppo pesanti o policy che blocca tutti i push, correggere la causa comune prima: cambiare editor da solo non la risolve. Esito registrato in ACCEPTANCE, con autorizzazione separata per costruire un editor. Non implementare la via locale in P01–P08.

### 3.3 Piano B, solo se autorizzato dopo NO-GO

Sistema operativo da confermare (Windows/macOS/Linux, versione, architettura CPU, diritti installazione). La proposta più semplice è **un solo client desktop installabile per l'OS effettivo**, due form identici allo schema e integrazione Git/SSH esistente, non un backend, non web server remoto, non nuovo hosting.
- Se macOS: implementazione nativa SwiftUI + invocazione controllata del Git/OpenSSH compatibile; Keychain, app bundle firmato/notarizzato secondo distribuzione effettiva. Se Windows: applicazione .NET LTS + WPF (se solo Windows) con Git/OpenSSH for Windows, credenziali in Windows Credential Manager/DPAPI, installer firmato. Se Linux, oppure vera necessità multipiattaforma: piccolo Tauri + frontend minimale e keyring nativo (macOS Keychain, Windows Credential Manager, Linux Secret Service); confermare disponibilità di vault e toolchain sul sistema. Non assumere che Andrew abbia Git installato: integrare o installare prerequisito con setup guidato, controllarne versione. Non costruire tre applicazioni: selezionare quella più semplice per il dispositivo reale e competenze di chi la mantiene.
- Config locale semplice: owner/repo, branch main, URL pubblico non segreti; working clone in app data dell'utente; validate tramite porting dello schema v1 con fixture comuni o invocazione della libreria condivisa, non seconda semantica. Form create/edit, reorder, preview locale facoltativa, esportazione immagini automatica coerente con §1.6. Le modifiche mai sincronizzate con un servizio esterno prima di publish. Un solo flusso esplicito: salva localmente → valida → fetch → allinea → commit atomic entry+media → push fast-forward → verifica manifest online e stato.
- Generare chiave SSH **sul dispositivo di Andrew**, es. Ed25519 con passphrase; mai generare per lui sul computer di Antonio o distribuire chiavi nell'installer/config/repo. File privato in directory utente con ACL/permessi restrittivi e passphrase conservata nel credential storage di sistema, sblocco via agente SSH; su piattaforme con vault disponibile non scrivere passphrase in log/env/argomenti. Verificare host key GitHub con fingerprint ufficiale in setup (non disabilitare StrictHostKeyChecking). Il tecnico guida una tantum ad aggiungere solo la chiave pubblica. Git remote SSH configurato per identità dedicata, IdentitiesOnly; niente chiave personale riutilizzata, PAT in chiaro o credenziali account integrate nel binario.
- Opzione minima: **deploy key scrivibile per quel repository**, associata al repo, non all'identità personale di Antonio. Verificare compatibilità del push con protezioni/trigger attraverso test analogo P07 dopo sostituzione del CMS. Le deploy key danno accesso al repository intero, con privilegi di scrittura ampi ([G8]); non limitano i diritti alla directory content. Il client deve confinare le modifiche a content/media e non eseguire codice proveniente dai contenuti, ma tale filtro non limita un attaccante che ruba la chiave. Preferire credenziali GitHub App circoscritte o altra modalità supportata se il modello di sicurezza lo impone; non incorporare una chiave privata App nel desktop. Andrew è proprietario finale, quindi l'accettazione del perimetro repo-level è decisione sua, non implicitamente del tecnico. Revoca dalla Settings Deploy keys (o disinstallazione/revoca App per altro metodo), rimozione dall'agent/keyring, cancellazione della copia locale, generazione nuova chiave se macchina persa/sostituita. Un compromise può richiedere audit della storia e workflow.
- **Rete assente:** modifiche e immagini rimangono solo nel clone o area staging locale; stato "salvato localmente, non pubblicato". Commit locale ammesso senza promettere consegna; push esplicito al ritorno rete. Prima di ogni publish fetch main, confrontare diff: se fast-forward e cambi disgiunti integrare controllatamente; se stesso JSON/media in conflitto, preservare entrambi i contenuti in copia privata fuori repo, interfaccia "mantieni versione online / locale / modifica combinata", ri-validare e push. In caso di push rejected/non-fast-forward ripetere fetch e risoluzione; mai force push, reset distruttivo o merge automatico cieco. Usare argv con subprocess e path confinati, non stringhe shell da contenuti. Dopo push interrotto verificare se commit raggiungibile in remote prima di riprovare, evitando doppioni. Retry manuale; niente servizio in background che pubblica contro volontà.
- Backup export web e modifiche locali non sincronizzate nella cartella lavoro privata, azione export/restore senza includere chiavi. Se la chiave viene revocata il client deve distinguere autenticazione fallita da offline.
- Test piano B (nuovi ticket autorizzati): installer su macchina pulita, bootstrap/revoca chiave e restore, E02–E12 equivalenti, conflitto, offline, push e verifica con SHA, nessun segreto in file e crash logs, rifiuto di path fuori content/media. Dopo scelta disinstallare/revocare accesso CMS non più usato; non tenere due editor operativi.

**Quando separare un secondo repo:** solo se Andrew/tecnico richiede vera boundary di sicurezza per non consentire alla credenziale editoriale di toccare codice e workflow, oppure policy di proprietà/permessi indipendenti. Non per convenienza dei form, non per distinguere Journal da Work. In tal caso dopo nuova approvazione: repo contenuti con soli JSON/media e credenziale editoriale; repo codice/Pages separato e read-only per editor; CI del codice preleva preciso SHA contenuti (sorgente esplicita), valida, registra SHA codice+contenuti e usa trigger cross-repo autorizzato. Chiave read-only distinta per fetch privato se serve, GitHub App con permessi mirati per dispatch se si aggiunge automazione (non un PAT generale, non GITHUB_TOKEN cross-repository). Il repo contenuti non deve avere workflow con segreti/privilegi di deployment. I trigger, permessi e branch rules andrebbero riprogettati e collaudati; niente polling, nessun merge implicito tra repo. Questa è modifica deliberata al vincolo monorepo, non deliverable MVP; preferire il repo unico se il proprietario accetta il perimetro.

## 4. Passaggio di proprietà ad Andrew e migrazione

### 4.1 Scelta del trasferimento

Andrew crea il proprio account, imposta recupero account/2FA, username confermato da lui, verificando che nome repo finale sia disponibile. Non promettere `stirfriedliver` come username o repository. La root di GitHub Pages dipende dall'username e dal repo esattamente `<owner>.github.io`, con un solo user site per account ([G1]). Se tale repo esiste e non può essere destinato al portfolio, usare project repo; non sovrascrivere un sito esistente. Nessun dominio custom necessario. Nessuna modifica account o DNS in questa analisi.

| Aspetto | Trasferimento GitHub nativo, via principale | Repo finale nuovo + copia storia, fallback |
|---|---|---|
| Git e identificazione | Cambia proprietario (e nome durante transfer o rename concordato), conserva commit/storia; mantiene dati repository secondo documentazione. | Nuovo repository, stessi commit/branch/tag Git se import corretto; nuovo ID. |
| Issues/PR/settings | GitHub conserva issues/PR/release e varie impostazioni; verificare Actions, environment, App, deploy key, webhook/secret. | Non copia automaticamente issues/PR, settings, secrets, App, Actions history/artifact o environment. Ricreare configurazione essenziale; export degli elementi utili. |
| Reversibilità | Repo precedente non disponibile come ambiente indipendente; owner precedente aggiunto come collaboratore secondo docs, va rimosso o mantenuto solo su consenso. Backup obbligatorio. | Prototipo rimane disponibile durante test di cutover; rischio divergenza (freeze, unico writer) e doppione pubblico. |
| URL | Redirect Git del repository e web GitHub secondo docs; **non** redirect di GitHub Pages. | Nessun redirect Git o Pages automatico, vecchio sito resta se tenuto attivo. |
| Costo operativo | Minore, storia e metadata già nel repo. | Più riconfigurazione ma migliore isolamento del prototipo/cutover. |

Motivazione: preferire trasferimento nativo perché c'è un singolo repository MVP e nessuna necessità di fork. GitHub documenta che il destinatario deve poter ricevere e accettare il trasferimento, il nome non deve confliggere, e i redirect del repository non comprendono il sito Pages ([G10]). Secrets/deploy keys/webhook possono restare associati al repo nel trasferimento: non basarsi sul presupposto che siano stati revocati; inventariare e rimuovere/ruotare. Eventuali GitHub App installate sono legate all'account/installazione: reinstallare/riconfigurare con Andrew e provarne accessi, non presumere continuità. Il fallback è preferibile se transfer non possibile, necessità di mantenere il test pubblicato nella transizione, impostazioni legacy inaccettabili o destinatario vuole mantenere ID/repo completamente nuovo. Durante la migrazione può esistere temporaneamente un secondo repo copia, non due sorgenti operative permanenti.

### 4.2 Checklist Handoff (eseguire in futuro solo con autorizzazione)

**Preparazione (H01):**
- [ ] Andrew conferma username, lingua, piattaforma, eventuale costo/permesso accettato, titolare account e contatto pubblico; identifica chi avrà ruolo tecnico dopo rilascio (non assumere Antonio).
- [ ] Verifica nome finale disponibile (root preferita oppure project fallback) e account target non contiene repo/sito confliggente; verifica piano/visibilità/limiti effettivi GitHub Free e CMS hosted. Non creare domini o CNAME.
- [ ] Inventario branch/tag, App, deploy keys, collaboratori, repository/environment secrets/variables, webhook, Actions permissions, protezioni e CMS invitations. Elenco senza valori segreti. Nessun token necessario nella strategia base eccetto token effimero Actions.
- [ ] Freeze editoriale breve (nessuna revisione di routine); attendere run e verificare ultimo SHA valido. Rimuovere dati demo o lasciare solo ciò che è autorizzato per finale; pulire riferimenti, guide, repo links hardcoded. Non riscrivere storia del prototipo come prassi: i demo pubblici devono essere autorizzati fin dall'inizio.
- [ ] Backup **verificato** in possesso di Andrew/proprietario autorizzato: mirror Git di branch/tag + bundle e checksum, settings/rules documentati, export delle evidenze, archivio originali separato. Non salvare segreti; vault separato. Test ripristino in cartella locale e build root e project su checkout recuperato. Esempio futuro:
```sh
git clone --mirror https://github.com/<source-owner>/<source-repo>.git backup.git
git -C backup.git fsck --full
git -C backup.git bundle create ../stirfriedliver-backup.bundle --all
git -C backup.git bundle verify ../stirfriedliver-backup.bundle
git -C backup.git rev-parse refs/heads/main
# Ripristino in una directory nuova, con verifica SHA e build.
git clone -b main stirfriedliver-backup.bundle restore-check
```
  Gli angolari sono placeholder da sostituire prima di eseguire; nessun comando eseguito qui. Conservare checksum (sha256sum o equivalente OS), SHA main/tag e readme di ripristino. Conservare una copia privata esterna a GitHub e aggiornarla a milestone o prima di interventi tecnici; niente scheduler nell'MVP.

**Transfer (H02A):**
- [ ] Antonio avvia Transfer ownership solo dopo accordo; Andrew accetta personalmente via procedura GitHub ([G10]); rinominare repo finale concordato (durante transfer se consentito/necessario). Verificare admin effettivo Andrew e HEAD/tag invariati; aggiornare remote del tecnico autorizzato.
- [ ] Verificare/riabilitare Pages source Actions, workflow enabled, ambiente github-pages (main, nessuna approvazione di routine), permissions, branch/rulesets coerenti. Rimuovere eventuale CNAME non richiesto, aggiornare flag di indicizzazione finale **solo** al go-live; base/origin rilevati da metadata e nessun path Antonio.
- [ ] App Pages CMS reinstallata sull'account di Andrew, accesso only selected repo, nuovo project/branch e invito editor corretto; verificare eventualmente ruolo manager dell'owner e percorso operativo editor email. Rimuovere accessi/inviti prototipo e l'installazione di Antonio per quel repo, evitando effetti sugli altri repo. Nessuna credenziale copiata da un account all'altro.
- [ ] Rimuovere deploy key e token non necessari, ruotare eventuali segreti effettivamente utilizzati (se un valore non è conosciuto, rigenerarlo), webhook e accessi collaboratori non concordati. Andrew approva diritti residui e controlla che Antonio non resti implicitamente titolare/billing owner. Ri-verificare da account finale.

**Fallback (H02B):**
- [ ] Andrew crea repo vuoto pubblico con nome finale, senza README/license iniziali. Non è un fork. Sorgente congelata; clone bare/mirror verificato. GitHub documenta copia via bare clone e mirror push ([G11]); per evitare di copiare ref server-side/PR o cancellare destinazione per errore, preferire push espliciti di branch e tag da mirror **solo** verso repo vuoto autorizzato.
```sh
git clone --bare https://github.com/<source-owner>/<source-repo>.git migration.git
git -C migration.git remote add target https://github.com/<owner>/<final-repo>.git
git -C migration.git push target --all
git -C migration.git push target --tags
```
- [ ] Verificare HEAD e refs rilevanti e `git fsck` da clone finale; ricreare impostazioni, Pages/Actions, installazione CMS, revoche e check di proprietà come H02A. Nessuna nuova commit iniziale che alteri storia intenzionalmente. Vecchio repo prototipo read-only/freeze, CMS scollegato; dopo go-live disabilitare Pages/archiviare secondo decisione. Non tenere due editor attivi.

**Prova definitiva (H03):**
- [ ] Avviare deploy iniziale tecnico via workflow_dispatch main se necessario. Verificare URL restituita da deploy-pages e visitabile in browser anonimo HTTPS; home/Work/Journal/About/Contact, manifest SHA, immagini/reader, canonical, sitemap, 404 e status. Per root nessun prefisso repo, per project prefisso una sola volta.
- [ ] Andrew accede *dal proprio account/config CMS finale* e salva una modifica test autorizzata evidente (titolo temporaneo innocuo o una nota); raccogliere commit SHA/event, run id, sourceSHA pubblico, screenshot mobile/desktop e digest. Corregge/annulla testo test con nuovo save. Entrambi deploy automatici senza assistenza e senza accesso al GitHub UI di Antonio. Se fallisce, mantenere freeze/correggere e ripetere, non fare migrazione Wix.
- [ ] Aggiornare guide e bookmark di Andrew con URL finali editor/status/sito, confermare modo di aprire ticket/contatto tecnico, distribuire backup e runbook. Verificare restore su clone locale dal backup aggiornato, non su repo vivo. Eliminare o marcare stale prototipo secondo accordo, non promettere redirect Pages automatico. Se si conserva una copia pubblica temporanea, noindex e link visibile al sito nuovo quando tecnicamente possibile.

**Rollback del passaggio (H04):** prima di una pubblicazione reale, se finale non funziona, mantenere Wix invariato. Se fallback, vecchio progetto resta backup congelato e può essere riattivato solo con accordo: prima recuperare eventuali nuovi commit dal finale, evitare split brain. Se transfer, ripristinare da backup nella proprietà di Andrew e correggere impostazioni; trasferire indietro solo se espressamente concordato e possibile (nome e permessi non garantiti). Nessuna cancellazione irreversibile del repo per risolvere un singolo errore. Per perdita accesso account seguire procedura ufficiale di recovery con Andrew, non condividere password/OTP. Ogni rollback di contenuto è un nuovo commit e deploy. Documentare esito e quale URL resta autorevole.

### 4.3 Migrazione Wix (fase distinta M01–M03)

Non usare Wix come backend del nuovo sito. Inventario read-only solo nella fase autorizzata, non implementato in questa analisi. Wix dichiara che l'export diretto dei post Blog verso altre piattaforme non è disponibile ([W1]); non promettere un dump automatico o porting 1:1, verificare tipologia pagine/portfolio/blog/media presenti, strumenti ufficiali disponibili e permessi effettivi. Strategia MVP: import manuale assistito da script di normalizzazione locale, solo per contenuti autorizzati. Se fosse utile una API ufficiale, richiede ricerca/approvazione separata e verifica accesso, niente scraping autenticato o credenziali in repo.

1. Inventario con URL attuale, tipo elemento, titolo, data, testo, immagini, ordine, alt/caption/credit, licenza, link in entrata/interni noti, decisione import/esclusione e nuova URL. Acquisire copie autorizzate da originali di Andrew o export consentito; evitare hotlink di Wix, rimuovere metadata privati. Conservare backup/inventario privato. Mappare Work vs Journal; elementi statici in site.json; concordare necessità di testi/immagini mancanti.
2. Generare JSON v1 e media web, verificare contenuti visualmente (comics: ordine, impaginazione, alt/trascrizioni), convertire link interni verso slug stabili. Confrontare conteggio inventory ↔ record validi ↔ URL pubblicati; non copiare componenti/layout proprietari di Wix. Eventuali differenze motivate nell'inventario. Prova su branch tecnico o checkout locale non pubblicato prima di integrare main (Git pubblico comunque non è adatto a materiale riservato). Import autorizzato via commit, non manualmente in GitHub da Andrew.
3. **URL mapping**: mantenere slug già condivisi quando compatibili. Creare `docs/MIGRATION_WIX.md` con tabella old URL assoluta → new URL assoluta → strategia → risposta attesa/verificata. Se la vecchia URL vive su un host Wix, il nuovo sito Pages non può rispondere per quell'host; serve mantenere Wix raggiungibile e configurare redirect 301 presso il vecchio host/servizio se il piano e tipo URL lo consentono. Wix documenta URL Redirect Manager con target esterno ([W2]); verificare in concreto disponibilità, dominio/vecchio URL, limiti e possibilità su account di Andrew, senza dedurli dal solo documento. Se non disponibile, mantenere pagina/link "moved" dove permesso o lasciare Wix invariato dichiarando che i vecchi link non reindirizzano. GitHub Pages statico non offre arbitrari 301 server-side configurabili nel repo; per alias sullo stesso host Pages si può generare HTML compatibile con meta-refresh/canonical/link esplicito (non è un 301 HTTP), solo se necessario in migrazione. Non usare script redirect generici/open redirect.
4. Cutover solo dopo H03, approvazione Andrew e backup Wix/inventario. Verificare 100% mapping delle URL prioritarie e internal links, con `curl -I`/browser per 301 e target, no catene/loop, 404 motivati, URL finale canonical e sitemap/noindex di produzione. Se non esiste dominio custom, non è possibile trasferire automaticamente la vecchia indicizzazione a github.io; conservare vecchio sito finché deciso. Non disattivare Wix/abbonamenti né fare DNS di propria iniziativa.
5. Rollback migrazione separato: revoca temporanea redirect dove fattibile e autorizzata, Wix resta originale fino ad approvazione formale; nuovo sito ripristinabile via revert/import inventory. Se un vecchio URL non è recuperabile, dichiararlo prima del cutover.

### 4.4 Responsabilità dopo go-live

| Andrew, proprietario/autore | Responsabile tecnico (da nominare) |
|---|---|
| Account, 2FA, recovery, gestione accessi primari e decisioni costi/servizi. | Manutenzione versioni, dipendenze/lockfile, workflow, sicurezza permessi, supporto guasti e verifica backup. |
| Autorizzazione testi/immagini, export web e archivio originali, alt e crediti, due form, reorder, Save, verifica pubblica e correzione. | Schema/config CMS, eventuali cambi URL, Home/About/Contact, restore/revert complessi, cleanup asset, ottimizzazione budget e audit dei limiti provider. |
| Controllo manuale stato e segnalazione con URL/messaggio al bisogno; nessun terminale o approvazione abituale. | Diagnosi di CI/errori provider e aggiornamento documentazione; non deve fare da gate per ogni post. |

La persona che riveste il ruolo tecnico può essere Andrew, Antonio su accordo, un altro professionista o agente supervisionato; nessun accesso duraturo di Antonio per implicazione. Andrew deve possedere runbook, backup, accessi e sapere a chi rivolgersi. Se nessuno accetta manutenzione residua, questo è rischio operativo esplicito da valutare, non promessa di "zero manutenzione".

## 5. Piano esecutivo assegnabile ad agenti

### 5.1 Regole per esecuzione e parallelismo

Fasi separate: **P** prototipo (solo sul repo di Antonio, quando autorizzato), **H** handoff proprietà (solo dopo GO P), **M** import e migrazione Wix (solo dopo GO H e decisione Andrew). **B** alternativa locale condizionale; non implementare insieme al prototipo. Questo documento non autorizza alcuna delle azioni esterne. Gli agenti devono lavorare con branch temporanei per ticket tecnici, worktree isolati e applicare modifiche solo ai file assegnati. Non introdurre servizi, nuove collezioni, librerie non concordate, funzionalità extra. Un agente di integrazione P01/P06 mantiene package.json e lockfile; gli altri registrano richieste di dipendenza e l'integratore le applica in un commit coordinato. Nessun agente modifica contemporaneamente lo stesso file condiviso, in particolare schema, astro.config, .pages.yml e script CI. Test prima di integrare; descrivere output ed eventuali limiti in handoff. Non serve imporre PR/approvazioni a pubblicazioni editoriali di Andrew.

Per ogni ticket consegnare: (a) diff e commit/branch; (b) file e decisioni; (c) comandi eseguiti ed exit status; (d) prove rilevanti e limitazioni; (e) conferma dei criteri; (f) nuovo rischio/blocco con proposta motivata. Log sanitizzati. Se una assunzione documentata risulta falsa, fermare il ticket e aggiornare qui la decisione, non cambiare arbitrariamente il formato. Un integration owner coordina, non costituisce un approvatore giornaliero di contenuti.

```mermaid
flowchart TD
  P00[P00 prerequisiti] --> P01[P01 scaffold]
  P01 --> P02[P02 schema e URL]
  P02 --> P03A[P03A media]
  P02 --> P03B[P03B markdown e dati]
  P02 --> P05[P05 config CMS]
  P03A --> P04A[P04A layout e media]
  P03B --> P04A
  P04A --> P04B[P04B reader / Work]
  P04A --> P04C[P04C Journal e pagine]
  P04A --> P04D[P04D metadata e status]
  P04B --> P06[P06 CI e deploy]
  P04C --> P06
  P04D --> P06
  P05 --> P06
  P06 --> P07[P07 prova App / branch]
  P07 --> P08[P08 UX ed E2E]
  P08 --> G{GO CMS?}
  G -->|NO, autorizzato| B01[B01 decisione locale]
  B01 --> B02[B02 client]
  B02 --> B03[B03 collaudo e GO]
  G -->|Sì| H01[H01 backup e freeze]
  B03 --> H01
  H01 --> H02[H02A transfer o H02B copia]
  H02 --> H03[H03 prova proprietà]
  H03 --> H04[H04 recovery e chiusura]
  H04 --> M01[M01 inventory Wix]
  M01 --> M02[M02 import]
  M02 --> M03[M03 cutover autorizzato]
```

H04 è la chiusura con recovery verificato e procedura di rollback disponibile; non esegue rollback del transfer se non necessario. M01 può preparare un inventario read-only in parallelo *solo se autorizzato separatamente*; il default qui è attenderlo al termine di H.

### 5.2 Fase P — prototipo

| ID / dipendenze / esecutore | File da toccare e deliverable | Test e accettazione (pass/fail) |
|---|---|---|
| P00 / nessuna / coordinatore | docs/TECHNICAL_DESIGN.md, lista prerequisiti in docs/ACCEPTANCE.md; confermare account test, nome disponibile, permessi, autorizzazione al prototipo pubblico, immagini segnaposto, lingua e disponibilità Andrew. | GO esplicito alla fase build; repo di prova non ancora creato in questo incarico. Nessuna azione su Wix/account finale. Se non autorizzato, stop. |
| P01 / P00 / integrazione | Repository autorizzato, branch main, .gitignore, .node-version, package.json, package-lock.json, tsconfig.json, skeleton astro.config.mjs, README tecnico. Inserire script npm contratto, versioni e motivazione; versionare questo design. | `npm ci` da clone pulito, toolchain compatibile verificata, smoke build con scheletro, nessun segreto, working tree pulito dopo build. Config GitHub Pages non necessaria fino P06. |
| P02 / P01 / data architect | schema/content.ts, src/content.config.ts, src/lib/urls.ts, scripts/validate-content.ts (schema/path/referenze, integrazione check media P03A), content/site.json, content/work e journal con esempi minimi, tests/fixtures e tests/unit/schema*, urls*. Coordinare astro.config.mjs con P01. | Schema test positivi/negativi: slug pattern/reserved, basename, duplicate, invalid date, campi extra, crediti/alt mancanti, array fuori limiti, ref traversal/remote, Markdown pericoloso respinto via modulo futuro P03B; id coerente e URL root/project. Stessa libreria schema per loader/CLI. |
| P03A / P02 / media engineer | scripts/prepare-media.ts, src/lib/media.ts, tests/unit/media*, public/media segnaposto minimi compatibili con JSON P02, validatore modulo media (integrare via interfaccia di P02 senza riscrivere il file). | Decode reale, limite bytes/dimensioni, metadati privati, file non validi, riferimento mancante, orfani warn, nessun upscale, manifest dimensioni/hash/varianti e determinismo due build; no output generato in Git. |
| P03B / P02 / contenuti/render | src/lib/markdown.ts, src/data/*, tests/unit/markdown*, data*. Interfacce schema già definite; helper URL P02. | Test Markdown escape, link interni con base, HTTPS, rifiuto script/traversal/inline image, ordinamento data/slug, empty collections. Nessuna dipendenza runtime da CMS. |
| P05 / P02 / CMS specialist (in parallelo a P03A/B) | .pages.yml, docs/EDITOR_GUIDE.md prima bozza, tests/unit/cms-contract* (verifica YAML, identità campi schema, esempio serializzazione), nota permessi/piano. Non installare App fino P07. | Due collezioni, mapping completo nested, JSON filename stable/rename disabilitato, media maxsize, alt/credit, nessuna action/file/config extra. Config valida secondo docs ufficiali; prova UI e round-trip reale ancora pending. |
| P04A / P03A+B / UI foundation | src/layouts/BaseLayout.astro, src/styles/*, src/components/{SiteHeader,Footer,MediaImage,WorkCard,JournalCard}.astro, public/site solo asset autorizzati, tests/e2e/layout*. | Mobile 320–1440, nav con base, srcset e sizes reali, lazy vs eager, contrasto/tab/zoom/semantica, no JS per lettura, nessun asset erroneo. |
| P04B / P04A / Work agent | src/pages/work/**, src/components/ComicReader.astro, tests/e2e/work*. | Tutte categorie e dettaglio da getStaticPaths, ordine array esatto (8 tavole una volta completata fixture), alt/caption/credit/descrizione, no crop, title edit non cambia URL. |
| P04C / P04A / Journal agent | src/pages/index.astro, journal/**, about/index.astro, contact/index.astro, 404.astro, componenti privati di Journal, tests/e2e/journal*, pages*. | Home authoriale e selezione deterministica; journal sezioni miste e vuote consentite secondo schema, contact senza dati inventati, 404/nav validi, collezioni vuote e root/project. |
| P04D / P04A / release UI agent | src/pages/{publication/index.astro,build-info.json.ts,robots.txt.ts,sitemap.xml.ts}, src/lib/build-info.ts condiviso con verify, tests/unit/build-info*, tests/e2e/status*. | Canonical/OG da layout P04A con interface concordata, noindex prototipo, sitemap percorso base, manifest digest immutabile, status click-only e test mock API success/fail/canceled/unknown; senza JS leggibile ultimo manifest. Nessuna chiave e API non richiesta dai visitatori. |
| P06 / P04B+C+D, P05 / integrazione CI | .github/workflows/{validate,deploy}.yml, scripts/{check-dist,verify-live}.ts, package scripts/lock coordinati, docs/RUNBOOK.md, tests/e2e/integration*. Configurare Pages test e regole solo previa autorizzazione P00. | Build root e project su checkout pulito; link checker verifica base una volta, no missing asset, budget e test. Deploy manuale iniziale autorizzato, manifest pubblico e SHA verificati. Run fallito pre-deploy mantiene precedente; test status API pubblica; permessi job minimi. |
| P07 / P06 / GitHub+CMS specialist | .pages.yml solo se necessario, docs/ACCEPTANCE.md e RUNBOOK evidenze. Installare App sul solo repo test, configurare branch, invitare Andrew; prova iniziale tecnica con collaboratore di test autorizzato. | Save isolato → commit reale su main → evento push → build/deploy SHA → marker HTTP e pagina. Registrare actor/ref/event/source SHA/run ID. Protezioni anti-force/delete se disponibili e compatibili, niente PR obbligatoria/check preventivo. Eseguire Save round-trip e prove di upload, limiti, rename, confronto dati/digest, no segreto. Niente bypass non concordato. |
| P08 / P07 / QA + Andrew effettivo | docs/ACCEPTANCE.md, docs/EDITOR_GUIDE.md finale, test fixture E01–E12, tests/e2e/regression*, RUNBOOK aggiornato. Rimuovere demo non destinati alla release solo dopo prova e backup. | E01–E12 eseguiti e documentati; Andrew autonomo e approva; prove push ravvicinati e rollback, status, mobile/accessibilità, SLA osservato; decisione GO/NO-GO CMS. Nessuna migrazione automatica. |

P03A e P03B possono lavorare contemporaneamente al P05 dopo P02; P04B/C/D in parallelo su file disgiunti dopo P04A. P06 può preparare workflow, ma non unire prima dell'integrazione dei contratti P04/P05. Dati di esempio dichiarati in P02, bytes creati in P03A; finché P03A non è integrato il build completo con immagini è atteso incompleto. L'ownership dello helper Markdown è P03B; P02 definisce schema e path, il test Markdown si completa dopo P03B. Nessun test "pass" presunto su file mancanti. QA indipendente verifica risultati, non crea workflow editoriali. Integrare a blocchi piccoli con diff review tecnica; usare un unico worktree di release controllato.

### 5.3 Fase B — eventuale alternativa, condizionale

| ID / dipendenze | File e deliverable | Accettazione |
|---|---|---|
| B01 / P08 NO-GO e decisione Andrew | docs/EDITOR_LOCAL_DESIGN.md, revisione di questo design; OS e credenziali confermati, stack unico, prototipo di interfaccia e rischi, nessuna adozione automatica di secondo repo. | Accordo esplicito su sicurezza repo-level o nuovo disegno data/code separati, costo/packaging e manutenzione. |
| B02 / B01 | Solo dopo approvazione, tools/editor/ nel repo unico (eventuale posizione diversa documentata), installer senza segreti, schema/adattatore e fixture, guide. | Test E02–E06 equivalenti, chiave generata e archiviata sul dispositivo, API remote path filtrati, commit+push e stato. Nessun cambio formato v1 per lock-in. |
| B03 / B02 | docs/ACCEPTANCE.md, RUNBOOK, guide backup/revoca/recovery. | E07–E12 equivalenti, revoca reale, offline/conflitti/push rejection/retry senza perdita, installer su OS reale, Andrew autonomo. GO a H solo dopo esito positivo. |

### 5.4 Fase H — proprietà (non parallelizzare i cambi account)

| ID / dipendenze | File e deliverable | Accettazione |
|---|---|---|
| H01 / P08 GO o B03 GO | docs/HANDOFF.md, RUNBOOK, backup esterno, inventario refs/permessi/versioni e freeze. | Account/nome scelti, requisiti approvati, bundle verificato con restore e build; dati demo e proprietà intellettuale verificati. |
| H02A oppure H02B / H01 | Handoff native transfer oppure copia storia, update config/documentazione minima e bookmark; nessuna duplicazione sorgente permanente. | Andrew owner, root/project corretta, repo/history integri, Pages Actions configurati, CMS/chiave reinstallati e accesso Antonio revocato o formalizzato. |
| H03 / H02 | docs/ACCEPTANCE.md e HANDOFF, commit di prova dall'editor finale e sua correzione. | App sul repo finale (o key su OS finale), event push, manifest e URL nuovi verificati end-to-end con rendering, Andrew autonomo; nessun hostname Antonio in dist salvo link volutamente autorizzato. |
| H04 / H03 | RUNBOOK di recovery testato, backup nuovo, consegna accessi/ruolo tecnico, decisione vecchio prototipo; freeze revocato sul solo repo finale. | Restore locale riuscito, procedura revert documentata, responsabilità assegnata e GO finale ownership. Nessun rollback/cancellazione senza motivo e approvazione. |

### 5.5 Fase M — migrazione contenuti Wix (autorizzazione separata)

| ID / dipendenze | File e deliverable | Accettazione |
|---|---|---|
| M01 / H04 GO e permesso read-only | docs/MIGRATION_WIX.md (inventario, mapping URL, metodo import, diritti, quantità) e backup privato. | Conteggio per tipo, media autorizzati e plan vecchi URL; decisioni su esclusioni e redirect. Nessuna modifica account Wix. |
| M02 / M01 e autorizzazione import | content/work, content/journal, site.json, public/media; eventuale script una tantum scripts/import-wix.ts senza credenziali; mapping e report. | Conteggi e diff, schema valid, tutte le immagini/alt/ordine corrette, internal links verificati; commit e deploy validi sul repo finale, Andrew approva contenuti. |
| M03 / M02 e approvazione cutover | Solo operazioni Wix/redirect esplicitamente autorizzate; aggiornamento robots/canonical/sitemap se non già finali e docs/MIGRATION_WIX.md. | 100% mapping URL prioritarie verificato o eccezioni approvate, nessun loop, recovery documentato, conferma Andrew. Wix non eliminato o disattivato senza decisione. |

## 6. Decisioni motivate, rischi, verifiche aperte e go/no-go

### 6.1 ADR sintetiche (adottate nella proposta)

| ADR | Decisione | Motivazione / alternativa respinta per MVP |
|---|---|---|
| D01 | Monorepo pubblico, Astro statico | Unica fonte di storia, semplicità, host senza server. Repo contenuti separato aumenta trigger/permessi e backup; solo se security boundary richiesta. |
| D02 | JSON strutturato e Markdown in campi, Zod condiviso | Evita form proprietari, ordine immagini esplicito, date stringa stabili, niente parser frontmatter ambiguo; possibile usare Markdown frontmatter puro, ma oggetti nested e date JSON semplificano interoperabilità. |
| D03 | Slug filename immutabile e URL indipendente dalla categoria | Nessuna duplicazione di slug in campo e filename, correzioni titolo non rompono link. Rinuncia a path data/category-specific per dettagli. |
| D04 | Pages CMS hosted con invito email, due moduli | Costo di sviluppo editor vicino a zero se prova passa; self-hosting/desktop solo se necessario. |
| D05 | Main diretto, gate CI pre-deploy, build snapshot serializzato | Andrew pubblica da solo; tradeoff contenuto invalido può stare in main pubblico e App ha write repo-level. No PR obbligatorie o routine di approvazione. Manifest chiarisce differenza event SHA/source SHA. |
| D06 | Media web in Git, derivati statici build, master separati | Portabilità senza SaaS immagini; crescita monitorata. Niente Git LFS o bucket in MVP. |
| D07 | Transfer nativo principale, nuovo repo + storia fallback | Riduce riconfigurazione quando possibile; copia utile per isolamento/mantenere prototipo temporaneo. URL Pages sempre verificata. |
| D08 | Status leggero, manifest pubblico, API on-demand opzionale a degradazione | Nessun nuovo backend/cron/editor; Andrew vede conferma indipendente. Non si presume monitor di ogni push nativo in Pages CMS. |
| D09 | Migrazione Wix separata | Non vincolare MVP a export/redirect incerti, evitare cutover senza prova. |

### 6.2 Registro rischi

| Rischio | Gravità | Mitigazione / verifica |
|---|---|---|
| CMS hosted cambia quote, UX o configurazione | Alta editorialmente | P05/P07/P08 e verifica piani effettivi; formato indipendente, B solo se necessario. |
| App non compatibile con protezione o permessi GitHub | Alta | Gate P07 e H03, regole minimaliste, app scoped; valutare perimetro con proprietario, niente bypass cieco. |
| App/key scrivibile può toccare intero repo | Alta | Installazione selezionata, no altri writer, no segreti/PR privilegiati, revoca e audit; repo separato se richiesto. UI non boundary. |
| Pubblicazione fallisce mentre Git contiene versione invalida | Alta | CI fail-closed, manifest, correzione o revert, nessuna promessa di bozza privata. |
| Coda Actions e cache Pages/API | Media | Concurrency whole workflow, source SHA esplicito, retries bounded, distinguere stato non verificabile da failure. |
| Compressione qualità o export troppo complesso | Media/alta | Prova 8 tavole, apertura alta risoluzione, budget e controllo visivo, export guide e NO-GO se Andrew non riesce. |
| Crescita repo/media e quote provider | Media | Soglie §1.6 e backup; valutare alternative solo se osservato. |
| Perdita account o macchina | Alta | 2FA/recovery di Andrew, backup Git e originali, vault, revoca, restore verificato. |
| URL finale diversa o nome non disponibile | Media | Config base da metadata, fallback project, backup e test no path hardcoded. |
| Contenuti/crediti pubblici non autorizzati | Alta | Controllo titolare prima del commit anche degli upload, niente dati privati, noindex non è privacy. |
| Vecchi URL Wix senza redirect | Media/alta | Inventory, verifica piano/percorso effettivo, mantenere Wix con link se necessario; non promettere 301 su Pages. |
| Nessun manutentore dopo trasferimento | Alta | Assegnare responsabilità e consegnare runbook/backup, esplicitare rischio prima del GO H. |

### 6.3 Verifiche aperte (non fatti accertati)

- [ ] Autorizzazione avvio e disponibilità del nome neutro su amattis96; nessun repo creato oggi.
- [ ] OS/dispositivo di Andrew, lingua editor/sito/guida, preferenze estetiche, materiali e canale Contact approvati.
- [ ] Username dell'account finale, disponibilità esatta del repo root, eventuale user site già esistente, scelta finale root/project.
- [ ] Release Astro/Node/Actions e schema Zod realmente compatibili; compatibilità dei campi CMS annidati/filename/array vuoti/reorder/Markdown/collisioni, limiti upload e modello d'invito effettivo.
- [ ] Permessi installazione Pages CMS, autenticazione app collaborator e trigger push reali; branch protection/rulesets disponibili su account personale/repo pubblico; policy di deployment/Pages environment. Test reali su entrambi gli owner.
- [ ] API status REST anonima e CORS/rate limits nel browser di Andrew; se non funziona, accettazione del limite o decisione piano B.
- [ ] Tempo di upload/deploy osservato, qualità tavole e fruizione da mobile; nessun risultato dichiarato in anticipo.
- [ ] Diritti sugli originali, export web, percorso di backup/recovery, ruolo tecnico residuo e approvazione per visibilità repo.
- [ ] Inventory Wix, export/API applicabili e mantenibilità/redirect vecchie URL; nessuna modifica in questa fase.

### 6.4 Checklist gate finali

**GO P (prototipo/editor)**
- [ ] Repo unico e build root/project testata su artifact; non ci sono riferimenti hardcoded a owner/repo.
- [ ] Due moduli realmente funzionanti; contenuto JSON portabile e round-trip senza perdita; E01–E12 superati con evidenze o eccezioni minori esplicitamente accettate.
- [ ] Andrew pubblica/corregge da solo con metodo autorizzato e non usa GitHub UI di routine.
- [ ] App/branch compatibili, push automatico provato con actor/ref/event SHA e source SHA pubblico; CI blocca payload invalido e recover/rollback provato; coda di push preserva ultime modifiche.
- [ ] UX mobile/tastiera/no-JS, otto tavole e diario, limiti media e alt/credit verificati.
- [ ] Nessun blocker privacy, costi, policy, account; status editoriale compreso. Se fallisce, NO-GO CMS e revisione o B autorizzato.

**GO H (ownership)**
- [ ] Nome e account finali realmente controllati da Andrew, backup verificato, accessi ruotati/revocati e responsabilità definite.
- [ ] App finale (o client B) ed editor su main provati, una correzione effettiva online sul commit appropriato; URL host/path nuovo verificato.
- [ ] Sito finale pubblicato con contenuti approvati e linee guida, nessuna dipendenza operativa quotidiana da account Antonio; Wix invariato.
- [ ] Andrew accetta handoff e recovery; vecchio prototipo non è seconda fonte operativa.

**GO M (Wix)**
- [ ] Inventario e mapping approvati, migrazione validata e visualmente verificata, nessun originale o dato privato aggiunto a Git.
- [ ] Strategia vecchi URL provata o limiti esplicitamente accettati; redirect/DNS esclusi salvo nuova autorizzazione.
- [ ] Cutover e rollback autorizzati, nuovo URL canonical/sitemap e indicizzazione verificati, conservazione Wix concordata.

In assenza di uno dei gate obbligatori, non dichiarare completato il relativo rilascio. Il risultato di questa fase resta esclusivamente il documento tecnico.

## Appendice A — fonti ufficiali consultate

Riferimenti consultati il 18 dicembre 2026 attraverso la documentazione pubblica indicata. I link sono fonti di comportamento e vincoli, non prove di configurazione del nostro repository: quelle devono essere prodotte nei ticket. Rileggere le release/condizioni correnti al momento di P01, P05–P07 e H03. Le scelte di budget, schema, UX e processo qui specificate sono decisioni di progetto, non limiti attribuiti ai fornitori.

### GitHub

- [G1] [What is GitHub Pages?](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages): siti user e project, naming, visibilità/piani.
- [G2] [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits): dimensioni e limiti del servizio.
- [G3] [Triggering a workflow](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow) e [GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token): differenza tra token Actions e credenziali App esterne.
- [G4] [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches): direct push, required PR/checks.
- [G5] [Available rules for rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets): protezioni e bypass.
- [G6] [Using custom workflows with GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) e [Configuring a publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site): artifact, ambiente e permessi.
- [G7] [Control the concurrency of workflows and jobs](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency): pending e cancellazioni, ordine non garantito.
- [G8] [Managing deploy keys](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/managing-deploy-keys): scope repo e write permission.
- [G9] [Workflow runs REST API](https://docs.github.com/en/rest/actions/workflow-runs#list-workflow-runs-for-a-workflow), [Commits REST API](https://docs.github.com/en/rest/commits/commits#get-a-commit): lettura pubblica e lookup per workflow/commit.
- [G10] [Transferring a repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository): prerequisiti, metadata e distinzione redirect Git/Pages.
- [G11] [Duplicating a repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/duplicating-a-repository) e [Backing up a repository](https://docs.github.com/en/repositories/archiving-a-github-repository/backing-up-a-repository): clone bare/mirror e backup.

### Astro

- [A1] [Deploy your Astro Site to GitHub Pages](https://docs.astro.build/en/guides/deploy/github/): site/base e static deploy.
- [A2] [Content collections](https://docs.astro.build/en/guides/content-collections/): schema, glob loader e entry.
- [A3] [Images](https://docs.astro.build/en/guides/images/): public vs asset pipeline, dimensioni e ottimizzazione.

### Pages CMS

- [P1] [How it works](https://pagescms.org/docs/how-it-works/): repository/branch, commit per save, conflitti, distinzione publish.
- [P2] [Invite collaborators](https://pagescms.org/docs/guides/collaborators/): email, GitHub App, limitazioni e commit identity.
- [P3] [Quick start](https://pagescms.org/docs/quick-start/) e [Settings](https://pagescms.org/docs/configuration/settings/): installazione e attribuzione commit, merge dei campi.
- [P4] [Configuration overview](https://pagescms.org/docs/configuration/), [Configuration reference for agents](https://pagescms.org/docs/reference/), [Collections and files](https://pagescms.org/docs/configuration/content/), [Filenames](https://pagescms.org/docs/configuration/content/filename/), [Fields](https://pagescms.org/docs/configuration/fields/), [Date](https://pagescms.org/docs/configuration/fields/date/): schema CMS, oggetti/liste/filename e formati.
- [P5] [Media](https://pagescms.org/docs/configuration/media/), [Image field](https://pagescms.org/docs/configuration/fields/image/) e [Astro integration](https://pagescms.org/docs/integrations/astro/): path, limiti upload, CMS indipendente da build.
- [P6] [Run actions](https://pagescms.org/docs/guides/actions/) e [Actions](https://pagescms.org/docs/configuration/actions/): azioni di dispatch e status relative.
- [P7] [Plans and billing](https://pagescms.org/docs/billing/) e [Roles and permissions](https://pagescms.org/docs/guides/roles/): collaboratori, ruoli e differenza Free/Pro. Verificare sempre piano attuale e capacità effettiva; nessuna sottoscrizione eseguita.

### Wix

- [W1] [Wix Blog Request: Exporting Blog Posts to Other Platforms](https://support.wix.com/en/article/wix-blog-request-exporting-blog-posts-to-other-platforms): export diretto non supportato secondo pagina ufficiale.
- [W2] [Setting Up a 301 Redirect for a Page on Your Site](https://support.wix.com/en/article/setting-up-a-301-redirect-for-a-page-on-your-site): gestore redirect, compreso target esterno; applicabilità da verificare sul vecchio URL e account.

