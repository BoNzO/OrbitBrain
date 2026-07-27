# MIRROR — Design Specification v3
**MIRROR:** Mental Input & Reflection Router  
**Data:** 20 luglio 2026 | **Stato:** Draft v3 — revisione maggiore  
**Cambiamenti rispetto a v2:** Creature → Pianeti, Import Apple Notes, Motore semantico attivo come cuore

> **Design System**: See `docs/mirror-design-system.html` for authoritative design tokens (colors, typography, spacing, radii, components, iconography).

---

## Cosa è cambiato e perché

Tre modifiche fondamentali rispetto alla specifica v2:

1. **Creature → Pianeti** — ogni Mondo cognitivo è un pianeta con la sua orbita, atmosfera e gravità semantica. La metafora cosmica sostituisce quella botanica senza toccare il modello dati sottostante.

2. **Import massivo Apple Notes** — l'onboarding principale non è più "inizia a catturare pensieri". È "porta qui tutta la tua storia cognitiva e lascia che il sistema la capisca". L'import è un evento di fondazione che inizializza il modello con la conoscenza pregressa dell'utente.

3. **Motore semantico attivo** — l'Engine Layer non è più un classificatore passivo (una capture → un pianeta). È un ragionatore continuo che legge l'intero corpus, trova connessioni tra note distanti nel tempo, aggrega automaticamente, e ridisegna i pianeti in base alla struttura semantica emergente.

---

## Tesi centrale

MIRROR non è un'app di note. È un sistema di esternalizzazione cognitiva con un motore semantico che capisce il pensiero dell'utente nel tempo — non solo i pensieri singoli, ma le connessioni tra loro, i temi ricorrenti, le contraddizioni, le evoluzioni.

Il modello tradizionale: scrivi → archivia → cerca.  
Il modello MIRROR: scrivi (o importa) → il sistema capisce → il sistema ti mostra.

L'utente non gestisce nulla. Il motore semantico fa tutto il lavoro organizzativo in background.

---

## La mappa del cervello ADHD

*(invariata da v2)*

| Debolezza | Meccanismo | Superpotere latente | Come MIRROR interviene |
|---|---|---|---|
| Working memory fragile | I pensieri spariscono in secondi | Mente sempre "fresca", no bias | Cattura istantanea, zero frizione |
| Time blindness | Solo "adesso" e "non adesso" | Presenza totale nel momento | Daily Surface con urgenza temporale |
| Initiation paralysis | Sa cosa fare ma non inizia | Velocità brutale una volta partito | Micro-step nella Daily Surface |
| Object permanence | Ciò che non si vede non esiste | Zero attaccamento, flessibilità | Pianeti sempre visibili, widget |
| Iperfocus | Si perde in una cosa, dimentica il resto | Concentrazione sovrumana | Orbita dei pianeti — il sistema compensa |
| Dopamine seeking | Ha bisogno di novità per attivarsi | Pensiero laterale, connessioni | Evoluzione dei pianeti come dopamine loop |

---

## Il differenziatore assoluto: il Motore Semantico

Il motore semantico è ciò che distingue MIRROR da qualsiasi altra app di note o produttività.

Non è un sistema di tag. Non è una ricerca full-text. Non è nemmeno un classificatore.

È un ragionatore che:
- Legge l'intero corpus dell'utente in modo continuo
- Trova connessioni semantiche tra note scritte mesi o anni apart
- Identifica i temi emergenti prima che l'utente li riconosca consciamente
- Aggrega automaticamente note sparse nello stesso Pianeta
- Rileva quando un tema sta diventando un nuovo Pianeta e lo propone
- Riorganizza i Pianeti quando la struttura semantica cambia

**Il principio chiave:** l'organizzazione non è imposta dall'utente (cartelle, tag), non è meccanica (data, lunghezza), è **semantica e continua** — emerge dal significato reale del contenuto nel tempo.

---

## I Pianeti — sostituzione delle Creature

### Definizione

Un Pianeta è la rappresentazione visiva di un Mondo cognitivo — una sfera di interesse, passione o contesto di vita dell'utente. Non è un'icona, non è una cartella. È un oggetto cosmico che cresce, si evolve visivamente, e ha una gravità semantica propria che attira le note correlate.

La metafora cosmica è precisa:

```
Mondo creativo/artistico  →  pianeta con atmosfera colorata, nebule visibili
Mondo di lavoro           →  pianeta roccioso e strutturato, orbita regolare
Mondo di salute           →  pianeta acquoso, superficie fluida
Mondo musicale            →  pianeta con anelli vibranti, colori caldi
Mondo di studio           →  pianeta denso, molte lune (sotto-temi)
Mondo personale/famiglia  →  pianeta caldo, luminoso, in orbita vicina
```

Ogni Pianeta contiene:
- **Note** — il corpus di testo accumulato (capture + import)
- **Intents** — cose da fare legate a quel Mondo
- **Cluster semantici** — raggruppamenti tematici interni rilevati dal motore
- **Massa** — misura del volume e varietà semantica del contenuto
- **Orbita** — distanza dal centro, inversamente proporzionale all'attività recente
- **Connessioni gravitazionali** — link semantici con altri Pianeti

### Sistema solare personale

La home dell'app non è una lista di pianeti — è un sistema solare. Il centro è l'utente (o una stella). I pianeti orbitano intorno. La distanza dall'orbita riflette l'attività recente.

```
        ★ (utente/stella centrale)
       
    🌍 Lavoro (orbita vicina, molto attivo)
    
        🪐 Studio (orbita media)
        
            🌑 Sport (orbita distante, dormiente)
```

I pianeti non sono in posizione fissa — si muovono lentamente in risposta all'attività. Un pianeta dimenticato da settimane scivola verso la periferia. Un pianeta su cui l'utente si concentra si avvicina al centro.

### Stadi di evoluzione (rinominati)

```
🌫️ NEBULOSA     — materia dispersa, prime note             [0-2 note]
                  "Un nuovo tema sta emergendo."

🪨 PROTO-PIANETA — forma in definizione                    [3-10 note]
                  "Il sistema sta aggregando le tue idee."
                  → Pianeta proposto per conferma

🌍 PIANETA       — forma stabile, identità definita        [11-30 note]
                  "Il pianeta ha trovato la sua forma."
                  → Daily Surface attiva: solo layer "Oggi"

⭐ SISTEMA        — pianeta con sotto-temi (lune)           [31-80 note]
                  "Il tuo mondo ha profondità."
                  → Daily Surface completa + energy pattern

🌌 GALASSIA      — pianeta antico con storia cognitiva     [80+ note]
                  "Una mente che si conosce."
                  → Modello cognitivo completo + connessioni profonde
```

### Stato orbitale (sostituisce Vitalità)

```
🔆 Attivo        — orbita vicina, molte note recenti
🌤️ In crociera   — orbita media, attività normale
🌑 In deriva     — orbita lontana, nessuna nota recente (3-7 giorni)
❄️ Ghiacciato    — periferia del sistema (21+ giorni)
☀️ Riavvicinamento — tornato attivo dopo deriva
```

### Meccaniche avanzate dei Pianeti

**Massa vs. Attività:** un pianeta può avere molta massa (molte note storiche) ma orbita distante (inattivo di recente). Questo è diverso dal caso creature — un pianeta importante ma momentaneamente trascurato è visivamente grande ma periferico. Non scompare. Non si "deforma". È semplicemente lontano.

**Collisione e fusione:** se due pianeti sviluppano una connessione gravitazionale molto forte (alta similarità semantica tra i loro contenuti), il sistema propone di fonderli. L'utente decide — nessuna fusione automatica.

**Frammentazione:** se un pianeta cresce molto e sviluppa cluster semantici distinti al suo interno, il sistema propone di separare i cluster in due pianeti distinti. Il gesto è drag-to-split (non pinch — più intuitivo su uno schermo di tipo cosmico).

**Stato Saturazione:** invariato — troppi input semanticamente identici in poco tempo saturano il pianeta. Visivamente: il pianeta diventa opaco, la superficie smette di variare. Recovery: input diverso, intent risolto, connessione inter-pianeta.

---

## Import Apple Notes — evento di fondazione

### Filosofia

L'import non è una funzione di migrazione. È il **momento in cui MIRROR capisce chi sei**.

Invece di costruire il modello cognitivo da zero, capture per capture, l'utente porta dentro tutto ciò che ha già scritto. Il motore semantico legge il corpus intero, identifica i temi ricorrenti, e crea i pianeti iniziali con la storia pregressa dell'utente già incorporata.

Il risultato: la prima volta che l'utente apre MIRROR dopo l'import, non trova uno spazio vuoto con una nebulosa. Trova il suo sistema solare già formato — i suoi Mondi, le sue ossessioni, i suoi temi profondi, resi visibili per la prima volta.

### Modalità di import da Apple Notes

Apple Notes non offre un'API pubblica. Ci sono tre percorsi:

**Percorso A — Export .enex (consigliato)**
Apple Notes permette di esportare singole note o cartelle in formato `.enex` (Apple Notes Export) o `.html`. L'utente esporta manualmente da Notes → File → Esporta, e carica il file su MIRROR. Il sistema legge il formato enex, estrae testo e metadati, e processa il corpus.

**Percorso B — Shortcut iOS (automatico)**
Un iOS Shortcut personalizzato può leggere il contenuto di Apple Notes e inviarlo all'API di MIRROR. Richiede configurazione one-time ma poi funziona in modo silenzioso.

**Percorso C — File di testo plain**
L'utente esporta le note come testo semplice (anche copia-incolla massiva) e MIRROR le processa. Meno strutturato ma accessibile a tutti.

### Pipeline di import

```
FILE UPLOAD (enex / html / txt)
          ↓
[Parser — estrae note individuali]
  - testo pulito
  - titolo
  - data creazione
  - cartella/tag originale (metadato opzionale)
          ↓
[Motore Semantico — batch processing]
  1. Embedding di ogni nota
  2. Clustering semantico dell'intero corpus
  3. Identificazione temi emergenti
  4. Proposta pianeti iniziali
  5. Assegnazione note ai pianeti
          ↓
[Review utente — conferma i pianeti proposti]
  - "Questi sono i tuoi Mondi come li vedo"
  - Ogni pianeta mostra il numero di note e il tema
  - L'utente può rinominare, fondere, scartare
  - Nessun pianeta viene creato senza conferma
          ↓
[Sistema solare inizializzato]
  - Planeti con storia cognitiva pregressa
  - Daily Surface già informata dal corpus storico
  - Etere pieno di materiale da attraversare
```

### Deduplicazione

Durante l'import, il motore semantico rileva note duplicate o quasi-duplicate (stessa idea scritta in modi diversi in momenti diversi). Le opzioni:
- **Fusione**: tieni la versione più recente, archivia le altre nell'Etere
- **Versioning**: mantieni tutte le versioni come storia cognitiva
- **Proposta utente**: mostra i duplicati rilevati, l'utente decide

### Import incrementale

L'import non è un evento unico. L'utente può fare import aggiuntivi (nuove note esportate da Apple Notes) in qualsiasi momento. Il motore semantico gestisce la deduplicazione e l'aggiornamento dei pianeti esistenti.

---

## Il Motore Semantico — cuore del sistema

### Architettura

Il motore semantico è composto da tre sotto-sistemi che lavorano in parallelo:

```
MOTORE SEMANTICO
├── 1. Aggregatore Continuo       — trova connessioni nel corpus intero
├── 2. Gestore Pianeti            — crea, aggiorna, fonde, divide pianeti
└── 3. Ragionatore Contestuale    — genera insight, connessioni sorprendenti
```

### 1. Aggregatore Continuo

Non si attiva solo alla capture di una nuova nota. Viene eseguito periodicamente sull'intero corpus — una "rilettura" completa del modello cognitivo.

**Frequenza:** ogni notte + ogni volta che vengono aggiunte 10+ nuove note

**Cosa fa:**
- Calcola embedding di tutte le note non ancora vettorializzate
- Ricalcola la matrice di similarità tra tutti i pianeti
- Identifica note assegnate al pianeta sbagliato e le riassegna
- Rileva cluster semantici nuovi che potrebbero diventare un pianeta
- Rileva connessioni inter-pianeta forti (due pianeti che parlano la stessa lingua)

**Output:** aggiornamento silenzioso del modello. L'utente vede i pianeti muoversi, crescere, avvicinarsi — non vede il motore lavorare.

### 2. Gestore Pianeti

Responsabile del ciclo di vita di ogni Pianeta.

**Creazione:** il motore rileva un cluster semantico nuovo con almeno 3 note correlate e consistenza tematica sufficiente. Propone il pianeta all'utente con:
- Nome suggerito (generato dal LLM analizzando il cluster)
- Tema principale in una frase
- Numero di note già assegnate
- Esempio delle note più rappresentative

**Aggiornamento:** ogni nuova nota viene assegnata al pianeta più semanticamente affine. Se la similarità è bassa per tutti i pianeti esistenti, la nota va in una "nebulosa di attesa" — un buffer prima che il motore decida dove metterla.

**Fusione:** il motore rileva che due pianeti hanno sviluppato alta sovrapposizione semantica (>0.75 di similarità media tra i loro corpora). Propone fusione. L'utente conferma o rifiuta.

**Divisione:** il motore rileva che un pianeta ha due cluster semantici interni distinti (bassa similarità intra-pianeta, alta coerenza dei sotto-cluster). Propone divisione in due pianeti. L'utente conferma.

**Archiviazione:** un pianeta con 0 note nuove da più di 90 giorni e nessun intent aperto può essere archiviato. Il contenuto va nell'Etere, il pianeta scompare dalla vista.

### 3. Ragionatore Contestuale

Questo è il sotto-sistema più originale e differenziante.

Il ragionatore non si limita a classificare — genera insight sull'intero modello cognitivo:

**Connessioni sorprendenti:** "Hai scritto di filosofia stoica 8 mesi fa e di resilienza sul lavoro 2 settimane fa. Sono la stessa idea."

**Pattern temporali:** "Ogni volta che scrivi molto sul pianeta Musica, due settimane dopo arrivano molte note sul pianeta Creatività. Il pattern si è ripetuto 4 volte."

**Contraddizioni:** "Hai due note che si contraddicono sul tema della produttività — una da marzo, una da ieri."

**Idee abbandonate:** "Hai scritto di questo progetto 6 mesi fa con molta energia. Non ne hai più scritto. È ancora rilevante?"

**Insight emergenti:** "Nei tuoi ultimi 30 giorni di note, il tema del cambiamento di carriera appare 12 volte in contesti diversi — ma non hai ancora un pianeta dedicato."

Questi insight non vengono sparati come notifiche. Appaiono nella Daily Surface nel layer "Tenere a mente", oppure sono accessibili nella vista Etere come "Osservazioni del sistema".

### Prompt engineering del motore

Il motore usa Claude come LLM principale. I prompt sono progettati per tre task distinti:

**Task A — Classificazione:** "Questa nota appartiene a [Pianeta A], [Pianeta B], o [Pianeta C]? Dammi la tua analisi e un punteggio di confidenza."

**Task B — Clustering:** "Dato questo insieme di note, identifica i temi principali emergenti. Ogni tema deve avere almeno 3 note correlate. Proponi un nome per ogni tema."

**Task C — Ragionamento:** "Hai accesso al modello cognitivo di questo utente. Quali sono le connessioni più sorprendenti che vedi? Cosa sta cambiando nel tempo? Cosa potrebbe essere importante che l'utente non ha ancora riconosciuto?"

---

## Architettura funzionale aggiornata

```
IMPORT LAYER    ←  NUOVO: Apple Notes, file, paste massivo
      ↓
CAPTURE LAYER   →  testo, voce, screenshot, link, clipboard
      ↓
MOTORE SEMANTICO  ←  NUOVO CUORE: aggrega, connette, ragiona continuamente
  ├── Aggregatore Continuo
  ├── Gestore Pianeti
  └── Ragionatore Contestuale
      ↓
SURFACE LAYER   →  Daily Surface, sistema solare, Etere
```

### Import Layer (nuovo)

- **Parser enex** — legge il formato Apple Notes Export
- **Parser HTML** — legge note esportate come HTML
- **Parser txt/md** — testo semplice o Markdown
- **Paste massivo** — l'utente incolla testo direttamente nell'interfaccia
- **Import incrementale** — aggiunge nuove note a un corpus già esistente

### Capture Layer (invariato da v2, 6 modalità)

1. Testo e voce
2. Screenshot (iOS Shortcut / Android Intent)
3. Camera roll (contenuto strutturato)
4. Clipboard (testo copiato sopra soglia)
5. Share extension
6. Link web (fetch + analisi semantica)

### Surface Layer (aggiornato)

**Sistema Solare** — la home. Pianeti in orbita, distanza = attività recente.

**Daily Surface** — invariata nella struttura (9 slot, 3 layer), ma ora alimentata anche dagli insight del Ragionatore Contestuale nel layer "Tenere a mente".

**Etere** — archivio profondo. Ora include anche "Osservazioni del sistema" — gli insight generati dal Ragionatore Contestuale.

**La Memoria** — timeline storica. Ora mostra anche l'evoluzione del sistema solare nel tempo: com'era il tuo sistema solare 6 mesi fa vs. oggi.

---

## Stack tecnologico aggiornato

| Componente | Tecnologia | Variazione da v2 |
|---|---|---|
| Frontend | Next.js + Tailwind + PWA | Invariato |
| Backend | Node.js + Fastify | Invariato |
| Database | PostgreSQL + pgvector | Invariato |
| Code async | BullMQ | Nuovo: queue batch per motore semantico |
| LLM | OpenCode Go API | Invariato |
| Embedding | OpenCode Go API | Invariato |
| Image Generation | Replicate | Aggiornato: genera pianeti, non creature |
| Parser Apple Notes | enex-parser (npm) | NUOVO |
| Motore semantico | Claude API (batch mode) | NUOVO: job notturno + on-demand |
| Auth | Clerk | Invariato |
| Deploy | VPS + Docker Compose | Invariato |

---

## Modello dei dati aggiornato

```
User
└── CognitiveModel
    ├── Planets[]                        ← era Creatures[]
    │   ├── id, name, theme_summary
    │   ├── stage (NEBULOSA→GALASSIA)
    │   ├── orbital_distance             ← NUOVO: misura attività
    │   ├── mass (note count × semantic_variety)
    │   ├── color_palette (generata da LLM)
    │   ├── visual_asset (generato da Replicate)
    │   ├── Notes[]                      ← NUOVO: corpus note del pianeta
    │   │   ├── id, text, source
    │   │   ├── embedding (pgvector)
    │   │   ├── original_date            ← per note importate
    │   │   ├── import_source            ← 'apple_notes' | 'capture' | 'manual'
    │   │   └── cluster_id               ← sotto-tema nel pianeta
    │   ├── Intents[]                    ← invariato
    │   ├── Connections[]                ← invariato
    │   └── semantic_health              ← NUOVO: score coerenza interna
    │
    ├── SemanticEngine
    │   ├── last_aggregation_at
    │   ├── pending_notes[]              ← nebulosa di attesa
    │   ├── proposed_planets[]           ← pianeti proposti non ancora confermati
    │   ├── insights[]                   ← output del Ragionatore Contestuale
    │   └── import_sessions[]            ← storico degli import
    │
    ├── EnergyPattern                    ← invariato
    └── ReasoningStyle                   ← invariato

ImportSession
├── id, started_at, completed_at
├── source ('apple_notes_enex' | 'html' | 'txt' | 'paste')
├── total_notes_imported
├── planets_created
├── planets_updated
└── duplicates_detected
```

---

## Schermate aggiornate

**1. Sistema Solare (home)** — vista dei pianeti in orbita. Sostituisce "Collezione".

**2. Pianeta Detail** — dettaglio di un pianeta: note, cluster semantici, intents, storico. La nota non è più "ContextNode" — è "Nota" a tutti gli effetti.

**3. Capture** — invariata.

**4. Daily Surface** — invariata nella struttura, aggiornata nel contenuto (insight del ragionatore).

**5. Import** — NUOVA: pagina dedicata all'import Apple Notes con progress bar, review pianeti proposti, conferma.

**6. Etere** — aggiornato: include "Osservazioni del sistema" accanto alla ricerca semantica.

**7. La Memoria** — aggiornata: mostra l'evoluzione del sistema solare nel tempo.

---

## Meccanismo di generazione visiva Pianeti

Sostituisce il Creature Generator (Piano 2). La logica è analoga ma il prompt cambia.

Il Genome del Pianeta genera:
- **Palette** — colori astronomici (non botanici): gas colorati, superfici geologiche, atmosfere
- **Tipo di pianeta** — roccioso, gassoso, acquatico, desertico, artico, vulcanico
- **Caratteristiche superficiali** — crateri, oceani, anelli, nuvole, aurora
- **Luminosità** — quanto irradia il pianeta (proporzionale all'attività recente)
- **Lune** — piccoli satelliti che rappresentano i sotto-temi principali

Il rendering è pixel art isometrica (non sprite animato flat) — un pianeta con sfere e profondità è più naturale in isometrica che in sprite 2D.

---

## Impatto sui piani esistenti

### Piani da aggiornare significativamente

**Piano 1 (Core Backend):**
- Rinominare `creatures` → `planets` nel DB schema e nei service
- Aggiungere tabella `notes` (diversa da `captures` — le note hanno storia, le capture sono eventi)
- Aggiungere tabella `import_sessions`
- Aggiungere endpoint `/import` per ricevere file enex/html/txt

**Piano 2 (Creature Generator → Planet Generator):**
- Cambia il prompt del Genome Agent (cosmogonico invece di botanico)
- Cambia il modello di generazione (pianeti pixel art isometrici)
- Cambia gli stadi evolutivi (Nebulosa → Galassia)
- La logica img2img rimane identica

**Piano 3 (Frontend):**
- Sistema Solare invece di Collezione (layout orbitale invece di griglia)
- Aggiungere pagina Import
- Aggiornare terminologia ovunque

**Piano 4 (Backend Mancante):**
- Aggiungere Aggregatore Continuo come service dedicato
- Aggiungere Ragionatore Contestuale come service dedicato
- Aggiungere parser Apple Notes (.enex, .html)
- Aggiungere batch processing per corpus grandi

**Piano 5A (Schermate):**
- "Pianeta Detail" invece di "Creature Detail"
- Aggiungere schermata "Import" 
- Aggiornare "La Memoria" per mostrare il sistema solare storico

**Piani da aggiornare minimamente**

**Piano 4 (Energy Pattern, Saturazione):** logica invariata, solo rinominare.

**Piano 5B (Gesture):** Periscopio e Eclipse Mode invariati — cambiano solo i riferimenti alle creature.

**Piano 5C (Cattura avanzata):** invariato completamente.

**Piano 6 (Infrastruttura):** invariato completamente.

---

## Nota sull'Apple Notes Parser

Il formato `.enex` è XML. Struttura di una nota:

```xml
<en-export>
  <note>
    <title>Titolo nota</title>
    <content><![CDATA[<?xml version="1.0"...>
      <en-note>
        <p>Testo della nota</p>
      </en-note>
    ]]></content>
    <created>20240315T143022Z</created>
    <updated>20240320T091500Z</updated>
    <tag>lavoro</tag>
  </note>
</en-export>
```

Il parser deve:
1. Estrarre testo pulito dal CDATA (rimuovere XML interno)
2. Preservare data creazione e ultima modifica
3. Preservare tag originali come metadati (non come pianeti — i pianeti li decide il motore semantico)
4. Gestire note con allegati (immagini) — estrarre testo, ignorare allegati binari

Libreria npm consigliata: nessuna specifica — il formato è XML standard, un parser XML generico è sufficiente (`fast-xml-parser` o `xml2js`).

---

## Fuori ambito (invariato)

- Collaborazione multi-utente
- Import da altri sistemi oltre Apple Notes (Notion, Obsidian, Bear — futuro)
- Export e importazione dati verso sistemi terzi
- Modalità offline completa
- App mobile nativa
