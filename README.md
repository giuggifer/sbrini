# Sbrini

La mappa dei ristoranti tua e dei tuoi amici, partendo da Milano. Web app per il telefono (si installa dalla schermata Home).

- Aggiungi un ristorante **a voce** («La Rana Blu sui Navigli, pesce, sui 60 euro, romantico, le do 5 stelle»), **dal posto in cui sei** o **cercandolo per nome**.
- Filtra per vicinanza, zona, fascia di prezzo, tipologia e atmosfera.
- Vota da 1 a 5 stelle, scrivi recensioni, segna i posti **da provare**.
- Ordina per **i tuoi voti**, per **popolarità** (voti di tutti, pesati sul numero di voti) o per **distanza**.
- Foto dal telefono, oppure scelta tra quelle di Google.

## Come funziona senza configurazione

Senza variabili d'ambiente l'app parte in **modalità locale**: i dati restano nel browser e la mappa è OpenStreetMap (OpenFreeMap). Appena imposti Supabase e Google passa alla versione completa.

## Configurazione

Copia `.env.example` in `.env.local` (o imposta le stesse variabili su Vercel).

### 1. Supabase (archivio condiviso, login, foto)

1. Nel progetto Supabase apri **SQL Editor**, incolla `supabase/schema.sql` ed eseguilo.
2. **Authentication → Sign In / Providers**: lascia attiva l'email e disattiva *Allow new users to sign up* (Sbrini è su invito).
3. **Authentication → URL Configuration**: imposta *Site URL* all'indirizzo dell'app (es. `https://sbrini.vercel.app`).
4. Invita gli amici da **Authentication → Users → Invite user**.
5. Imposta `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (la chiave *publishable/anon*, mai la `service_role`).

### 2. Google Maps (mappa, ricerca locali, foto)

1. Su [Google Cloud Console](https://console.cloud.google.com/) crea un progetto e collega un account di fatturazione.
2. Abilita **Maps JavaScript API** e **Places API (New)**.
3. Crea una chiave API e limitala ai **referrer HTTP** del tuo dominio e a queste due API.
4. Imposta un **budget** con avviso a 0 €: per un gruppo di amici si resta nelle quote gratuite mensili.
5. (Facoltativo) Crea un **Map ID** in *Map Management* per lo stile della mappa.
6. Imposta `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` (e `NEXT_PUBLIC_GOOGLE_MAP_ID`).

Regole di Google rispettate dall'app: si salva l'identificativo del luogo; le coordinate prese da Google si aggiornano ogni 25 giorni; nomi delle foto e foto di Google si caricano ogni volta e non si salvano; i dati di Google si mostrano solo su mappa Google.

## Sviluppo

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # test del riconoscimento della frase dettata e del punteggio
npm run build
```

Stack: Next.js 16, React 19, Supabase, Google Maps JavaScript API (`@vis.gl/react-google-maps`), MapLibre come ripiego. Font: [Allo](https://allo.joshpuckett.me/) (SIL Open Font License, in `public/fonts`).

## Struttura

- `app/` — schermate: mappa (`/`), lista (`/lista`), scheda (`/r/[id]`), aggiunta e modifica (`/aggiungi`)
- `components/` — dati condivisi, mappe, filtri, dettatura
- `lib/parse.ts` — legge la frase dettata (nome, zona, prezzo, tipo, atmosfera, voto)
- `lib/score.ts` — punteggio di popolarità
- `lib/store/` — archivio locale e Supabase
- `supabase/schema.sql` — tabelle, regole di accesso, spazio foto
