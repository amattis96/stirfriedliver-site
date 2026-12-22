# Migrazione da Wix — inventario

Import in sola lettura da `https://www.stirfriedliver.com` del 22 dicembre 2026. Il sito Wix non è stato modificato; nessun redirect è attivo.

## Pagine

| Vecchio URL | Nuovo percorso | Contenuto |
| --- | --- | --- |
| `/` | `/`, `/about/`, `/contact/` | copertina di Flight, bio, ritratto, link social |
| `/flight` | `/work/flight/` | 8 tavole |
| `/boyfriend` | `/work/boyfriend/` | 5 tavole |
| `/language-personality` | `/work/language-personality/` | 2 tavole, link a Best Text Collection |
| `/the-colour-of-the-universe` | `/work/the-colour-of-the-universe/` | sinossi, nota di pausa |
| `/tctu1` | `/work/the-colour-of-the-universe/#chapter-1` | 5 tavole |
| `/tctu2` | `/work/the-colour-of-the-universe/#chapter-2` | 7 tavole |
| `/tctu3` | `/work/the-colour-of-the-universe/#chapter-3` | 10 tavole |
| `/illustrations` | `/work/illustrations/` | 12 illustrazioni |
| `/l-imperfetto` | `/work/sketchbook/` | testo, 24 fogli |

Totale: 73 tavole, più copertina di Flight e ritratto. La copertina di *The Colour of the Universe* ripete l'illustrazione 9, come sul vecchio sito: con la copertina di *Language and Personality*, un particolare della prima tavola, sono 77 file in `public/media`.

Finché una stanza ha una sola raccolta, è la stanza a mostrarla: `/work/selected-illustrations/` e `/work/l-imperfetto/` rinviano lì. Journal entra nel menu con la prima nota.

## Scelte

- **Testi**: ripresi alla lettera. La frase di riepilogo di *L'imperfetto* è estratta dal suo testo.
- **Ordine**: quello del vecchio sito.
- **Date**: il vecchio sito non ne riporta, quindi non sono indicate.
- **Immagini**: dagli originali su Wix a WebP qualità 88, larghezza massima 1900 px (verticali) o 2800 px (orizzontali), senza metadati. L'episodio 1 di *The Colour of the Universe* esiste solo a 624 × 879 px.
- **Journal**: vuoto, il vecchio sito non ha articoli.

## Da confermare con Andrew

- Ritagli delle copertine di *Flight*, *Language and Personality* e *The Colour of the Universe*.
- Testi alternativi delle immagini: scritti durante l'import, il vecchio sito non ne aveva.
- Frase della pagina Contact ("Find Andrew on Instagram, X and Pixiv."), scritta durante l'import.
- File ad alta risoluzione dell'episodio 1.
- Trascrizioni complete dei dialoghi, non ancora presenti.
- Redirect dai vecchi URL, da decidere al cutover.
