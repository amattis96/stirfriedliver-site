# Stir Fried Liver: Design System

Stato: **bozza v0.1, concept approvato come punto di partenza** (18 dicembre 2026).
Nessun file di brand definitivo: valori, timbri e icone sono da rifinire.
Questo documento integra [TECHNICAL_DESIGN.md](TECHNICAL_DESIGN.md) e non ne modifica architettura o contratti; in caso di conflitto prevale il Technical Design finché non viene aggiornato.

Riferimento visivo: style tile interattiva "Passaporto di tavola" v0.1 (artifact privato del progetto, da esportare in `docs/` quando verrà condivisa con Andrew).

---

## 1. Concept: "Passaporto di tavola"

Il sito è un viaggio nei mondi del fumetto e dell'arte pop, stampato con una sola grammatica di produzione.

- **Racconto (A, "Passaporto pop")**: ogni sezione è un "paese" del fumetto con un timbro proprio; muoversi nel sito significa collezionare timbri.
- **Sistema (B, "La tavola")**: tutte le sezioni condividono gli stessi materiali di stampa: carta, china, retino, crocini di registro, matita blu non fotografica, barra CMYK. Per sezione cambiano solo **colore, retino, timbro e tono dei titoli**. Layout, griglia, testo e componenti restano comuni: personalità sì, carnevale no.
- **Minimale, ma non piatto**: le tavole di Andrew sono protagoniste e hanno respiro, ma la superficie è materica (grana della carta, nero di china, bordi delle vignette con peso, titoli pieni). Da evitare l'estetica piatta pastello con font sottili.
- I riferimenti (pop art, manga, Hugo Pratt, lianhuanhua…) sono **linguaggi**, non citazioni: non si riproducono personaggi, tavole o marchi altrui.

### 1.1 Sezioni

| Sezione | Timbro | Mondo pop | Traduzione nel design | Retino |
|---|---|---|---|---|
| Home | 首 | Copertina pop art | Testata da rivista, indice a linguette colorate verso le sezioni | Ben-day |
| Work › Comics | 漫 | Manga | Retini, linee cinetiche, titoli SFX, elenco serie a vignette | Retino fine + linee cinetiche |
| Work › Illustrations | 画 | Poster e serigrafia | Galleria a "manifesti", sigillo rosso come firma | Tratteggio diagonale |
| Work › Sketchbook | 稿 | Taccuino, 未完成 | Quadretti a matita blu, nastro adesivo, layout più libero | Griglia |
| Journal | 旅 | Carnet de voyage (alla Pratt) | Acquerello, mappe, didascalie, carta ingiallita | Macchia ad acquerello |
| About | 我 | Lianhuanhua 连环画 | Biografia in tavole con didascalia sotto ogni immagine | Gabbia a vignette |
| Contact | 信 | Posta dei lettori, fanzine | Cartolina, rosa risograph, timbro postale | Righe risograph |

---

## 2. Colore e temi

Temi nativi **Sistema / Chiaro / Scuro**: default `prefers-color-scheme`, scelta manuale persistita lato client, nessun flash al caricamento. Il tema scuro è la "tavola notturna": cambiano fondi e testi, **le immagini delle opere non vengono mai alterate** (niente filtri o inversioni).

### 2.1 Neutri

| Token | Chiaro | Scuro | Uso |
|---|---|---|---|
| `--paper` | `#F6F2EA` | `#121317` | Fondo pagina |
| `--paper-2` | `#EDE7DA` | `#1C1E24` | Superfici secondarie |
| `--ink` | `#121317` | `#F1ECE2` | Testo, bordi, icone (16.6:1) |
| `--muted` | `#5E5A52` | `#A8A397` | Testo secondario (6.2:1 / 7.4:1) |
| `--line` | `rgba(18,19,23,.18)` | `rgba(241,236,226,.18)` | Filetti |
| `--pencil` | `#6FC3DF` | `#6FC3DF` | Matita blu: focus, bozze, stati "in lavorazione" (mai testo) |

### 2.2 Accento per sezione

Ogni sezione espone `--accent` (testo e bordi, AA garantito) e `--accent-fill` (superfici e retini, nessun requisito di testo).

| Sezione | Colore | `--accent` chiaro | Contrasto | `--accent` scuro | Contrasto |
|---|---|---|---|---|---|
| Home | Giallo pop | `#806200` (fill `#F2C230`) | 5.1:1 | `#F2C94C` | 11.7:1 |
| Comics | Indaco tankōbon | `#3D4FC4` | 6.0:1 | `#9AA6FF` | 8.2:1 |
| Illustrations | Vermiglio 朱 | `#B8321F` | 5.4:1 | `#FF7A66` | 7.3:1 |
| Sketchbook | Blu matita | `#1F6E8C` (fill `#8FD3EA`) | 5.1:1 | `#8FD6EE` | 11.5:1 |
| Journal | Ocra-seppia | `#8C5A1E` | 5.2:1 | `#E0A35C` | 8.5:1 |
| About | Giada 翠 | `#22775A` | 4.9:1 | `#6BD3A8` | 10.2:1 |
| Contact | Rosa risograph | `#C42D63` | 4.8:1 | `#FF7FA8` | 7.8:1 |

Contrasti calcolati (WCAG 2.x) su `--paper` del rispettivo tema. Ogni modifica va ricalcolata; l'accento non è mai l'unico segnale di stato (serve anche forma, testo o icona).

---

## 3. Tipografia

Tutti i font sono **SIL OFL 1.1**, self-hosted in `public/site/fonts/` (niente CDN di terze parti in produzione), con `font-display: swap`. Licenze verificate il 18/12/2026 su Fontsource/Google Fonts.

| Ruolo | Font | Assi / pesi | Note |
|---|---|---|---|
| Testo e titoli di pagina | [Bricolage Grotesque](https://fontsource.org/fonts/bricolage-grotesque) | opsz 12–96, wdth 75–100, wght 200–800 | Testo: opsz ~14, 400. Titoli: opsz 96, wdth 75, 800 |
| Titoli SFX / onomatopee | [Anybody](https://fontsource.org/fonts/anybody) | wdth 50–150, wght 100–900 | L'asse width si anima per l'effetto "stirato" |
| Cinese, testo | [LXGW WenKai](https://fontsource.org/fonts/lxgw-wenkai) | 300 / 500 | Kaishu morbido per i brani esplicativi |
| Cinese, titoli e timbri | [Smiley Sans 得意黑](https://fontsource.org/fonts/smiley-sans) | 400 obliquo | Nome riservato "Smiley"/"得意黑": le versioni subsettate vanno servite con un nome di famiglia diverso |
| Cinese, ripiego | Noto Sans SC / Noto Serif SC | | Fallback di copertura |

### 3.1 Cinese

- Andrew **scrive in cinese semplificato**: ogni brano porta `lang="zh-Hans"` (lettori di schermo, sillabazione, selezione del font via `:lang(zh-Hans)`).
- Parole spiegate: `<ruby>` con pinyin in `<rt>`, nel font del testo latino.
- Prestazioni: WenKai completo pesa ~7 MB per peso. Servire **blocchi `unicode-range`** (approccio Fontsource) o subset per pagina generato in build; il font cinese si scarica solo dove c'è testo cinese.

---

## 4. Movimento

Requisito: le pagine devono sembrare vive **su ogni dispositivo**, senza compromettere l'accessibilità. Due registri:

| | Registro pieno | Registro quieto |
|---|---|---|
| Quando | Default | `prefers-reduced-motion: reduce` |
| Ingresso contenuti | Vignette che scorrono e si assestano | Rivelazione a inchiostro (`clip-path`), nessuno spostamento |
| Titoli SFX | Stiramento sull'asse width | Variazione di peso o colore |
| Cambio pagina | "Girata di tavola" | Dissolvenza con timbro |
| Retini | Si muovono con lo scroll | Cambiano densità |

Regole:

- Il registro quieto **sostituisce** il pieno, non lo spegne: niente movimenti ampi, parallasse o rotazioni, ma la pagina resta animata.
- Ogni animazione automatica oltre 5 s ha un comando di pausa (WCAG 2.2.2); nessun lampeggio oltre 3 Hz (WCAG 2.3.1).
- Nessuna dipendenza dall'hover: inneschi da scroll e tap; l'hover è solo un extra.
- Si animano solo `transform`, `opacity`, `clip-path` e assi variabili dei font.
- Il contenuto non dipende mai dall'animazione: senza supporto, senza JS o in pausa la pagina è completa. Nessuno scroll hijacking (TECHNICAL_DESIGN §1.6).
- Tecnologie CSS native, senza librerie: animazioni guidate dallo scroll (Baseline da ottobre 2026: Chrome 115, Safari 26, Firefox 159) e View Transitions tra documenti (Baseline dall'8/12/2026: Chrome 126, Safari 18.2, Firefox 162), sempre con `@supports` come miglioramento progressivo.

---

## 5. Icone e componenti base

- **Timbri di sezione**: carattere cinese in Smiley Sans dentro un sigillo con bordo dell'accento, ruotato di -8°. Sempre affiancati dall'etichetta inglese. Disegnati da noi; una versione a mano di Andrew è un'evolutiva futura.
- **Icone di servizio** (menu, frecce, tema, chiudi, trascrizione balloon): tratto 2–2.4 px, terminali arrotondati, `currentColor`. Base di partenza: un set open (Lucide o Phosphor) ridisegnato con questo tratto.
- **Area toccabile**: minimo 44 px per i comandi principali (24 px assoluto, WCAG 2.5.8).
- **Pulsante**: bordo 2 px china, ombra piena 4 px dell'accento invece dei gradienti; premuto = traslazione di 4 px ("affonda" nella carta).
- **Focus**: anello doppio, china 2 px più matita blu esterna, sempre visibile e mai rimosso. La sola matita blu sulla carta non raggiunge 3:1 (WCAG 1.4.11), quindi la china garantisce il contrasto e la matita il carattere.
- **Crocini di registro**: elemento decorativo comune (`aria-hidden`) agli angoli dei blocchi principali.

---

## 6. Accessibilità (integrazione a TECHNICAL_DESIGN §1.6)

- Contrasto AA per ogni token in entrambi i temi; supporto `forced-colors`.
- **Trascrizione testuale dei balloon** per ogni episodio, apribile a richiesta: serve ai lettori di schermo, alla SEO e alle traduzioni. Da valutare come campo del contratto dati Work (richiede aggiornamento di TECHNICAL_DESIGN §1.5.1 prima dell'implementazione).
- Testo alternativo obbligatorio nello schema CMS; mobile-first da 320 px, zoom 200%.

---

## 7. Decisioni aperte

1. Rifinitura di timbri e icone (bozze nella style tile).
2. Nome definitivo dei token CSS e loro posizione in `src/styles/`.
3. Trascrizione dei balloon: campo dati sì/no e formato.
4. Presentazione del concept ad Andrew, che preferisce uno stile minimale: proporlo come "tavole protagoniste e molto respiro".
