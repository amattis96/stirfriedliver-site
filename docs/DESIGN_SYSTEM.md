# Stir Fried Liver: Design System "Velatura"

Stato: **v0.2, approvata e applicata al sito** (22 dicembre 2026). Sostituisce per intero "Passaporto di tavola" v0.1, scartato e consultabile nella cronologia Git.
Questo documento integra [TECHNICAL_DESIGN.md](TECHNICAL_DESIGN.md); in caso di conflitto prevale il Technical Design.

| Cosa | Dove |
|---|---|
| Prototipo di riferimento (copia congelata, non più da aggiornare) | [design/velatura/index.html](design/velatura/index.html) |
| Token (fonte unica dei valori) | [src/styles/tokens.css](../src/styles/tokens.css) |
| Stili condivisi | [src/styles/global.css](../src/styles/global.css) |
| Piè di pagina | [src/components/SiteFooter.astro](../src/components/SiteFooter.astro) |
| Barra, goccia e tema | [src/components/SiteHeader.astro](../src/components/SiteHeader.astro) |
| Vignette | [src/components/Scene.astro](../src/components/Scene.astro), maschere in `src/assets/washes/` |
| Inchiostro in acqua | [src/lib/ink.ts](../src/lib/ink.ts), usato da [WorkCard.astro](../src/components/WorkCard.astro) |
| Lettore a schermo intero | [src/components/Viewer.astro](../src/components/Viewer.astro), comportamento in [src/lib/viewer.ts](../src/lib/viewer.ts) |
| Galleria | [src/components/Gallery.astro](../src/components/Gallery.astro) |
| Fine lettura | [src/components/NextComic.astro](../src/components/NextComic.astro) |
| Generatore di macchie e vignette | [scripts/generate-washes.ts](../scripts/generate-washes.ts) |
| Controllo dei contrasti | [scripts/check-contrast.ts](../scripts/check-contrast.ts) |

---

## 1. L'idea

In pittura la **velatura** è uno strato di colore trasparente steso su un altro già asciutto: dove si sovrappongono nasce un terzo colore. È il nostro equivalente del Liquid Glass. Il vetro di Apple *rifrange* ciò che ha sotto; il nostro materiale lo *mescola*.

Tre parole guida: **bagnato, inchiostrato, accogliente**.

### 1.1 Direzioni valutate

| Direzione | Pro | Perché sì o no |
|---|---|---|
| Vetro liquido con texture ad acquerello | Effetto immediato | No: la texture sarebbe un adesivo sul vetro di qualcun altro, e la rifrazione via SVG in `backdrop-filter` non è affidabile fra i browser |
| Taccuino illustrato: carta, schizzi, scrittura a mano ovunque | Caldo, vicino a Pratt | No: decorazione senza sistema, compete con le tavole e stanca nella lettura |
| **Velatura: il colore si mescola dove i piani si toccano** | Un solo principio spiega colore, navigazione e movimento | **Sì**: è pittorica nella sostanza e usa `mix-blend-mode`, supportato da tutti i browser attuali |

### 1.2 Cosa prendiamo dai riferimenti

Sono linguaggi, non fonti da copiare: nessun personaggio, tavola o marchio altrui entra nel sito.

- **Tim Sale**: grandi masse nere piene al posto dei contorni; notti blu, mai nere; una luce sottile sul bordo.
- **Hugo Pratt**: acquerello lasciato respirare, bianco della carta come colore, segno veloce.
- **Katsuhiro Otomo**: precisione, e un solo colore saturo che guida l'occhio.

---

## 2. I quattro strati

L'ordine è una regola, non un suggerimento.

| Strato | Contiene | Regole |
|---|---|---|
| **1. Carta** | Fondo e macchie d'acquerello | Le macchie stanno sempre dietro, sono decorative (`aria-hidden` o pseudo-elementi) |
| **2. Opera** | Tavole, illustrazioni, foto | Mai filtri, tinte, fusioni o ritagli, in nessun tema. Unica eccezione: le copertine larghe nelle card, che indicano la parte da tenere (`cover.focus`). Le tavole da leggere tengono i loro angoli: si arrotonda solo la cornice. Le **anteprime** (card, gallerie, fine lettura, apertura della home, ritratto) seguono la cornice con una superellisse concentrica |
| **3. China** | Testo, icone, masse nere | Porta la leggibilità. È il colore dell'azione principale |
| **4. Velatura** | Barra di navigazione, strumenti del lettore, menu | Solo comandi. **Mai velatura su velatura**, mai per card o testi lunghi |

Il quarto punto segue l'indicazione di Apple, che riserva Liquid Glass allo strato funzionale di controlli e navigazione, sopra i contenuti ([HIG, Materials](https://developer.apple.com/design/human-interface-guidelines/materials)).

**Regola d'oro: quando arriva un'opera, l'acquerello si fa da parte.** In un episodio aperto non ci sono macchie: solo carta, tavola e comandi.

### 2.1 Ricetta della velatura

1. **Velo**: `--veil`, carta all'84% (chiaro) o notte all'86% (scuro).
2. **Umido**: `backdrop-filter: blur(9px) saturate(1.7)`. Poco sfocato: sotto si deve intuire il colore.
3. **Bordo di pigmento**: filetto più alone interno in `--pigment`. È il colore che si accumula sul margine quando la macchia asciuga, e sostituisce il riflesso speculare del vetro.
4. **Goccia**: la voce attiva è una goccia di pigmento. Al passaggio del mouse un'altra voce si bagna di un velo più diluito, della stessa forma. Se è accanto a quella attiva, **bagnato su bagnato**: nel punto d'incontro nessuna delle due ha un bordo, ciascuna sfuma dentro la vicina e in mezzo nasce il terzo colore (`multiply` di giorno, `screen` di notte). Mai due bordi accavallati: sembrano un errore. Al clic il velo si carica e il vecchio pigmento si asciuga (§8).

---

## 3. Colore

### 3.1 Neutri

| Token | Chiaro | Scuro | Uso |
|---|---|---|---|
| `--paper` | `#F8F8F5` | `#1B1E2A` | Fondo. Carta cotone, non crema; notte blu, non nera |
| `--paper-2` | `#EEEFED` | `#262A39` | Cornici, stati disattivati |
| `--ink` | `#23252F` | `#ECEBF0` | Testo e masse |
| `--muted` | `#5A5D6C` | `#ABAEBF` | Testo secondario |

### 3.2 Un pigmento per sezione

Le sezioni sono cinque: **Home, Work, Journal, About, Contact**. Ogni pigmento ha quattro diluizioni.

| Sezione | Pigmento | `--wash` | `--pigment` | `--deep` | `--vivid` |
|---|---|---|---|---|---|
| Home 首 | Azzurro di china | `#DCE4F3` / `#2B3652` | `#8FA6D3` / `#5F78AE` | `#3E5590` / `#B4C6EE` | `#2F5BD0` / `#82A4FF` |
| Work 作 | Cinabro | `#F7DFD8` / `#4A3231` | `#E39A86` / `#B06A5A` | `#94402E` / `#F0B8A8` | `#C93A21` / `#FF8E75` |
| Journal 旅 | Verderame | `#D3E9E4` / `#24403F` | `#7DB8AC` / `#4A877D` | `#1F665B` / `#9AD6CA` | `#0A7A69` / `#4FD0B8` |
| About 我 | Miele | `#F4E6C8` / `#443A28` | `#DDB46C` / `#A07F42` | `#775211` / `#E8CB92` | `#955F00` / `#F0B84A` |
| Contact 信 | Malva | `#EEDFEF` / `#3F3047` | `#C598C6` / `#8D6592` | `#7A427E` / `#DDB9E0` | `#A33BAB` / `#E595EC` |

- **wash**: riempimenti. **pigment**: macchie e bordi, mai testo. **pigment-2**: il compagno con cui si mescola in acqua. **deep**: testo e link. **vivid**: la goccia pura.
- **Il saturo è raro.** `--vivid` serve solo per focus, errori e al massimo un invito all'azione per vista.
- **Comics, Illustrations e Sketchbook** restano dentro Work e usano il cinabro a tre carichi (100%, 70%, 45%). Si distinguono per nome e impaginazione, non per una nuova tinta.
- Un secondo pigmento può comparire in una sezione solo come ospite, per mescolarsi con quello di casa.

### 3.3 Temi

Tre scelte: **System** (predefinita), **Light** e **Dark**, senza lampeggi al caricamento. System segue il browser anche a pagina aperta, quando il dispositivo passa da giorno a notte; Light e Dark restano salvate sul dispositivo (`sfl-theme`) e valgono anche nelle altre schede aperte. Tornare a System cancella la preferenza salvata.

Di giorno i pigmenti sottraggono luce alla carta (`multiply`); di notte la aggiungono (`screen`), come gouache su carta blu. Le vignette del sito sono maschere tinte via CSS, quindi un solo file per i due temi; **le opere di Andrew hanno una sola versione**, uguale in entrambi.

`data-theme` è la scelta, `data-scheme` è il tema effettivamente dipinto: fusioni e carichi seguono il secondo, l'icona nella barra la prima. Li scrive un solo script in testa alla pagina.

---

## 4. Forma

- **Solo superellissi**: `corner-shape: squircle`. Nessuno spigolo vivo nell'interfaccia; nelle tavole da leggere decide l'autore.
- **Concentricità**: raggio interno = raggio esterno − spazio, con minimo `--r-min` (6px).

```css
.sq    { border-radius: calc(var(--r) * var(--sq)); corner-shape: squircle; }
.inner { --r: max(calc(var(--r-outer) - var(--gap)), var(--r-min)); }
```

- **Perché 1,84**: a parità di raggio uno squircle sembra meno tondo di un arco. Sulla diagonale il rapporto è (1 − 2^−½) / (1 − 2^−¼) ≈ 1,84. Moltiplicando entrambi i raggi per lo stesso valore, lo spazio fra i bordi resta uguale anche in curva.
- **Supporto**: Chrome 139 e Safari 27.3; Firefox solo in anteprima (MDN browser-compat-data 8.1.14, 17/12/2026). Altrove si vede un normale angolo circolare, ugualmente concentrico.

| Token | Valore | Uso |
|---|---|---|
| `--r-sheet` | 36px | Lettore, finestre |
| `--r-panel` | 28px | Cornici, card |
| Barra / goccia | 26px / 20px | Spazio di 6px |
| `--r-control` | 18px | Pulsanti e campi |

---

## 5. Spazio

Scala con ragione di circa 1,6: `4 8 12 20 32 52 84 136`. Gli intervalli crescono in fretta, così i gruppi si leggono senza riquadri né filetti.

- Contenuto fino a 1200px, testo fino a 62 caratteri per riga, margini laterali da 16 a 64px.
- Il vuoto è carta bianca: non va riempito con altre macchie. **Una scena per schermata.**

---

## 6. Tipografia

Tutti i font sono SIL OFL 1.1 e disponibili su Fontsource (verificato il 21/12/2026). Sono serviti dal sito: Fontsource per i primi due e per Ma Shan Zheng (solo i ritagli con i segni usati), `lxgw-wenkai-webfont` per il cinese, diviso in circa cento ritagli scaricati solo se servono. Il prototipo usa Google Fonts.

| Ruolo | Font | Perché |
|---|---|---|
| Titoli | **Averia Libre** 700 | Nasce dalla media di centinaia di caratteri sovrapposti: una velatura fatta di lettere, con bordi da inchiostro assorbito |
| Testo e interfaccia | **Zen Maru Gothic** 500, 700 | Terminali tondi come gli angoli, struttura seria, regge i testi lunghi |
| Cinese, testo | **LXGW WenKai** | Confermato dalla v0.1 |
| Cinese, segni di sezione | **Ma Shan Zheng** | A pennello; solo i segni di sezione (anche nel menu, accanto alla voce o sopra negli schermi stretti), di stanza e 完, quindi un subset minimo |

- Titolo d'apertura da 44 a 84px, titoli da 32 a 48px, testo 17px con interlinea 1,65, minimo 13px.
- Niente maiuscole spaziate, niente etichette sopra ogni titolo, niente corsivi simulati.
- Il cinese porta `lang="zh-Hans"`. Zen Maru Gothic è giapponese: per `:lang(zh-Hans)` va sempre impostato WenKai, altrimenti alcuni caratteri avrebbero forme giapponesi.

---

## 7. Componenti

| Componente | Anatomia | Stati |
|---|---|---|
| **Barra** | Velatura, 5 voci (4 finché il Journal è vuoto) con il segno a pennello nel pigmento della sezione, comando tema. In alto oltre 51,25em (820px con testo normale), in basso sotto. La soglia in `em` fa scattare la barra bassa anche con caratteri molto ingranditi, sempre senza menu a scomparsa. Nelle pagine di lettura su schermo piccolo sta in cima e lascia il fondo agli strumenti | Attiva: goccia, grassetto e `aria-current`. Hover con mouse: velo diluito, che si fonde con la goccia se è accanto. Focus: solo anello, nessun movimento |
| **Tema** | Pulsante con l'icona della scelta; apre un foglio di carta piena, non di velatura, con tre opzioni | Radio nativi: frecce per scegliere, Esc per chiudere. Con il mouse si chiude alla scelta |
| **Pulsante china** | Massa `--ink`. L'azione principale | Hover: il pigmento trabocca di 5px in 320ms, allargandosi e prendendo colore insieme. Premuto: scende di 2px |
| **Pulsante acqua** | `--wash` + `--deep`. Secondario | Come sopra |
| **Pulsante linea** | Solo contorno. Annulla, terziario | Come sopra |
| **Pulsante goccia** | `--vivid`. Al massimo uno per vista | Come sopra |
| **Card opera** | Cornice con filetto (di giorno carta su carta, senza filetto si perde) e titolo. A riposo nessuna macchia: dietro c'è acqua | Hover: l'inchiostro si allarga dietro la card e segue il mouse. Focus: solo anello |
| **Strumenti del lettore** | Velatura sul fondo: precedente, pagina, successiva, trascrizione | Pulsanti da 48px. Agli estremi `aria-disabled`, così il focus non si perde. «n of 6» è uno stato annunciato. Compaiono solo con una tavola a schermo e se le tavole sono più di una |
| **Lettore a schermo intero** | Solo carta, tavola e una velatura di comandi con una fascia propria: copre la tavola solo quando è ingrandita. Si apre da ogni tavola, da «Read full screen» e dagli strumenti del lettore | Swipe, frecce, clic ai lati per voltare pagina; clic al centro, doppio tocco, pizzico o `+` `-` `0` per lo zoom. Nei fumetti due tavole verticali dello stesso capitolo stanno affiancate, se ci entrano senza rimpicciolirsi. Esc, Chiudi e il gesto Indietro riportano alla tavola che si stava leggendo. Senza JavaScript i link aprono l'immagine |
| **Fine lettura** | Chiude ogni fumetto, sulla pagina e come ultimo foglio a schermo intero: copertina, titolo e un solo pulsante verso il fumetto successivo. Dopo l'ultimo si ricomincia dal primo | Da schermo intero si prosegue a schermo intero |
| **Ripresa** | «Resume from page N», solo nei fumetti a episodi. La pagina più avanzata resta sul dispositivo e si azzera arrivando all'ultima | Porta alla tavola; senza memoria del browser non compare |
| **Anteprima social** | 1200 × 630 px su carta: copertina e prime tavole intere, affiancate finché ci stanno. JPEG, generata da [scripts/prepare-media.ts](../scripts/prepare-media.ts) per ogni opera, nota e per il ritratto; le altre pagine usano il fumetto in apertura della home | Nessuno: si vede solo dove il link viene condiviso |
| **Galleria** | Per illustrazioni e taccuini senza note scritte: righe di pari altezza, tavole mai ritagliate. Una stanza con una sola raccolta la mostra subito, senza card in mezzo | Hover: filetto di pigmento. Clic: lettore a schermo intero, una tavola alla volta |
| **Piè di pagina** | L'ultimo foglio: carta tinta con l'acqua della sezione, angoli alti a `--r-sheet`, due macchie che si mescolano dietro testo in `--ink`. Nome, social, voci con il segno a pennello, stanze di Work. Accanto a un'opera aperta è solo carta con un filetto | Voce corrente in grassetto con `aria-current`. Su schermo piccolo lascia sotto il posto alla barra |
| **Filtro** | Acqua; selezionato in `--deep`. Sono link: ogni stanza di Work ha il suo indirizzo. Senza numeri: conterebbero le raccolte, non le immagini | `aria-current` |
| **Campo** | Contorno `--muted`, etichetta sempre visibile | Errore: `--vivid` del cinabro, più testo e icona |

**Icone**: tratto 2,2px, terminali tondi, `currentColor`. Nei pulsanti stanno prima del testo e dicono dove si va (libro: leggere; pennello: opere; aeroplano: scrivere); la freccia dopo il testo indica solo «avanti». I social hanno il proprio marchio e pulsanti di pari larghezza. **Aree toccabili**: almeno 44px, 48 nella barra.

---

## 8. Movimento: l'acqua scorre, poi asciuga

Il movimento risponde a un gesto o accompagna un ingresso, una volta sola. Niente gira in continuo.

| Momento | Pieno | `prefers-reduced-motion` |
|---|---|---|
| Hover su una voce | Dopo 50ms il velo affiora sul posto in 380ms; accanto alla voce attiva i due bordi si sciolgono insieme, nello stesso tempo. Attraversare la barra di corsa non lo accende | Dissolvenza, 160ms |
| Cambio voce | Il bordo davanti arriva in 280ms, quello dietro in 460ms: il ritardo la rende liquida. Il vecchio pigmento segue, si mescola e svanisce. Fra una pagina e l'altra la nuova riparte da dove si trovava la goccia. Con il mouse sulla barra non c'è viaggio: la voce è già bagnata, si carica dove sta | Dissolvenza sul posto, 160ms |
| Cambio voce da tastiera | Istantaneo | Istantaneo |
| Ingresso della vignetta | Prima la china (260ms), poi ogni macchia si espande in 720ms, a 60ms una dall'altra | Dissolvenza, 200ms |
| Testo d'apertura | Sale di 10px in 420ms, a 50ms una riga dall'altra | Nessuno |
| Mouse sull'apertura | Le macchie si spostano di pochi pixel, ognuna per conto suo; si fermano con il mouse | Nessuno |
| Mouse su una card | Dopo 60ms l'inchiostro entra dal punto in cui arriva il mouse e in circa un secondo si allarga dietro la card: **una sola macchia**, che ne segue il contorno. Si gonfia verso il puntatore, si lascia trascinare con un po' di ritardo e poi riprende forma; il secondo pigmento si raccoglie vicino al mouse. All'uscita si ritira sotto la card | Macchia ferma, dissolvenza 260ms |
| Card su touch | La stessa macchia, una volta, dietro la card che arriva a metà schermo | Nessuno |
| Pressione | 140ms | Nessuno |
| Voltare pagina a schermo intero | Scorrimento nativo; da tastiera istantaneo | Istantaneo |
| Apertura del lettore | Dissolvenza, 200ms | Nessuno |
| Cambio tema | Dissolvenza, 450ms | Istantaneo |

- Tutto è **interrompibile**: un nuovo clic riparte dal punto in cui si trova la goccia.
- Si animano opacità, traslazione e scala. Unica eccezione le due gocce, che muovono `left` e `right`: scalarle deformerebbe gli angoli. Sono fuori dal flusso, quindi non spostano altro.
- L'inchiostro è una simulazione di fluido (WebGL2): l'acqua lo muove, ma una forza lo richiama sempre al contorno della card, quindi resta raccolto: niente schizzi. Svanisce prima dei testi. Quando si ferma non consuma nulla. Senza WebGL2 o JavaScript resta la macchia ferma.
- Su touch non c'è velo di hover nella barra: al tocco parte solo il cambio voce.
- Nessuno scroll forzato, nessun contenuto che dipende dal movimento.

---

## 9. Accessibilità

`npm run check:contrast` verifica i token in entrambi i temi e fallisce sotto soglia. I casi peggiori sono inclusi:

- testo su velatura con dietro un'opera **tutta nera** o **tutta bianca**;
- testo sulla goccia attiva nelle stesse condizioni;
- testo dove si sovrappongono **le due gocce meno favorevoli**;
- testo su una macchia dipinta a pieno carico.

Altre regole:

- Focus: anello `--vivid` da 3px, staccato di 3px, almeno 3:1 sulla carta. **Sopra un'opera** il focus resta dentro la velatura.
- Il colore di sezione non è mai l'unico segnale: lo accompagnano nome, peso o `aria-current`.
- `prefers-reduced-transparency`, `prefers-contrast: more` e assenza di `backdrop-filter`: la velatura diventa carta piena.
- `forced-colors`: spariscono gocce e macchie, tornano i bordi di sistema.
- Dove si sovrappongono le macchie di due card non va messo testo.
- Tutto ciò che si trascina si può anche toccare e posare, o spostare con le frecce.

### 9.1 Prove, 22 dicembre 2026

| Prova | Dove | Esito |
|---|---|---|
| Contrasti, entrambi i temi (parte di `npm run build`) | Token | Superata |
| 12 pagine a 320, 375, 640, 821, 1024 e 1280px: niente scorrimento orizzontale, un solo `h1`, titoli in ordine, aree da 44px | Sito | Superata |
| Tema: System che cambia a pagina aperta, Light e Dark forzati, ritorno a System | Sito | Superata |
| Goccia fra pagine, strumenti del lettore, trascrizione | Sito | Superata |
| Inchiostro: due temi, tocco emulato, zero fotogrammi a riposo, acqua pulita all'uscita | Sito | Superata |
| Percorso base di GitHub Pages (`SITE_BASE`) | Sito | Superata |
| Movimento ridotto, trasparenza ridotta, contrasto elevato, colori forzati | Prototipo | Superata |
| **Safari come app, Firefox, telefono reale, VoiceOver** | Sito | **Da fare** prima della pubblicazione |

---

## 10. Immagini del sito

Macchie e vignette sono **originali**, generate da codice in modo deterministico. Il modello è ottico: ogni strato ha una densità di pigmento, con bordo carico, fioriture e grana della carta, e gli strati si moltiplicano come le velature vere.

- **Vignette**: wok, pennello, barca, gatto, aeroplanino. Una per sezione, divisa in una maschera per macchia più china e lumi: il browser le tinge e le fonde davvero, e ogni macchia può muoversi da sola.
- **Macchie** (WebP, solo trasparenza): una maschera colorata via CSS con il pigmento della sezione. Un file serve cinque sezioni e due temi.
- Peso da rispettare: massimo 260 KB per l'intera vignetta d'apertura (oggi la più pesante, il wok) e 165 KB per macchia. I file valgono per entrambi i temi.
- **Opere segnaposto**: rimosse il 22 dicembre 2026 e sostituite dalle opere reali, vedi [MIGRATION_WIX.md](MIGRATION_WIX.md).
- Sono segnaposto dignitosi: quando Andrew vorrà disegnare le proprie, basterà sostituire i file.

---

## 11. Adozione

Completata il 22 dicembre 2026: fondamenta, guscio, Home e Work, lettore, Journal, About, Contact, 404. Gli indirizzi delle pagine non sono cambiati. Sono usciti `patterns.css`, `CropMarks`, `SectionStamp`, `ThemeToggle`, Bricolage, Anybody e Smiley Sans.

Per ogni modifica futura: contrasti verdi, prova a 320px e con zoom al 200%, tastiera, movimento ridotto.

---

## 12. Decisioni aperte

1. Il wok come immagine d'apertura: gioca sul nome del sito, ma deve piacere ad Andrew.
2. Logotipo: ora è testo in Averia Libre. Una scritta a pennello di Andrew sarebbe l'ideale.
3. Trascrizione dei balloon come campo dati (aperta dalla v0.1, tocca TECHNICAL_DESIGN §1.5.1).
