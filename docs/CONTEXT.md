# Contesto tecnico — Expense Tracker Frontend

In `MovementList`, il form contiene la bozza. `Filtra` e `Azzera` aggiornano la copia dei filtri applicati e richiedono la pagina 0. La paginazione e il ricaricamento dopo una modifica o eliminazione usano questa copia anche se la bozza è incompleta. Le richieste di ricerca passano dallo stesso `switchMap`.

## Stato corrente — 19 novembre 2026

**Versione corrente 1.2.0** (backend compatibile 1.2.0 o successivo; online il backend 1.3.0). Questa sezione e il README descrivono lo stato attuale; le note successive conservano la cronologia e possono descrivere stati superati.

- **Backend migrato a PostgreSQL il 19 novembre 2026** (PR del backend `expense-tracker-api`), per usare Neon sul piano gratuito: il profilo `demo,neon` rende persistenti i dati della demo. Il backend 1.3.0 (tag `v1.3.0`) rilascia questo passaggio e la demo online usa `demo,neon`: il 19 novembre 2026 un login demo sul backend pubblico ha scritto il refresh token nel database Neon. Il frontend non cambia: il contratto REST è identico. Unica differenza visibile: username ed email restano senza distinzione tra maiuscole e minuscole, come con MySQL.
- **Demo online ripristinata il 15 novembre 2026, con un database H2 in memoria (fino al passaggio a Neon del 19 novembre).** Il 12 novembre il database MySQL Aiven della demo si era spento (piano gratuito ritirato) e il sito ha mostrato un avviso fisso di sospensione con accesso e registrazione disabilitati. Il backend 1.2.0 ora usa il profilo `demo` su H2 (nessun database esterno, nessun costo): l'account condiviso e i dati di esempio vengono ricreati a ogni avvio, i dati aggiunti dai visitatori si perdono al riavvio e la registrazione è chiusa. Verificati sul backend live: `/health`, login demo, `/api/me`, dashboard, ricerca di spese ed entrate e registrazione chiusa (503). `environment.maintenance` è tornato `false` (il componente `MaintenanceBanner` resta per eventuali emergenze).
- Frontend Vercel e backend Render; il database MySQL Aiven non è più usato dalla demo online (oggi PostgreSQL su Neon col profilo `neon`; dal 15 al 19 novembre 2026 H2 in memoria).
- Client allineato al contratto REST del backend: CRUD e ricerca di spese/entrate, dettaglio di entrambe, recupero password (`/forgot-password`, `/reset-password`), nuovo link di verifica (`/resend-verification`), messaggi `429 RATE_LIMITED`, password fino a 72 byte UTF-8.
- Pagina Impostazioni (`/settings`, solo utenti loggati, voce nel menu): username ed email da `GET /api/me`, invio del link per cambiare la password con l'email del profilo (riuso di `forgot-password` e `/reset-password`). Sull'account demo condiviso (email `portfolio-demo@example.invalid`, non raggiungibile) la scheda Password mostra solo una nota.
- Frontend: 120 test passati (27 file) il 17 novembre 2026, con `ng test --watch=false`. La build production e gli avvisi di budget su bundle iniziale e CSS login/dashboard non sono stati rieseguiti in quella verifica; l'ultima dichiarazione era «109 test e build riusciti» (15 novembre).
- Il percorso reale Impostazioni → email → nuova password → login è stato provato dal proprietario sul sito pubblico il 10 novembre 2026 con un'email vera e funziona: sono quindi online sia il frontend 1.2.0 sia il backend 1.2.0. Il frontend 1.2.0 richiede il backend 1.2.0, per `/api/me`.
- Manifest a 1.2.0. Il 19 novembre 2026 il proprietario ha pubblicato da GitHub il tag `v1.2.0` sul commit `b323981` (rilascio del 10 novembre) con la sua GitHub Release; gli sviluppi successivi (avviso di manutenzione, skeleton e spinner) restano per una futura versione. Tag e release si creano a mano: le sessioni cloud non riescono a pubblicare tag. Il backend è a `v1.3.0`.
- Il proprietario ha dichiarato il progetto concluso (10 novembre 2026). Unica idea futura, rinviata e a suo carico: eliminazione dell'account (vedi `FUTURE.md`).

## Cronologia e dettagli tecnici

Aggiornato: 2026-10-12

## Obiettivo corrente
Completare e verificare localmente il verticale registrazione → verifica email → login → spese personali → refresh/logout.

## Stato osservato
- Versione storica alla data di questa nota: 0.3.0; versione corrente indicata in apertura.
- Angular 21, TypeScript 5.9, Signals, Reactive Forms, HttpClient e RxJS.
- CRUD Expense collegato al backend: GET, POST, PATCH e DELETE verificati manualmente end-to-end con persistenza MySQL.
- Editing inline convertito a un unico `FormGroup`: rimossi i signal duplicati, submit invalido bloccato, valori letti con `getRawValue()`.
- Salvataggio editing gestito tramite `(ngSubmit)` sul form; il bottone `Salva` resta `type="submit"`.
- PATCH verificato anche nel caso descrizione con testo → stringa vuota; la lista si aggiorna dalla risposta del backend.
- Deploy Vercel del commit frontend finale verificato con stato `success`.
- Backend separato nel repository `expense-tracker-api`.
- Pagina Angular `/verify-email?token=...` con client HTTP dedicato verso `POST /auth/verify-email`; stati UI espliciti per caricamento, successo, token assente ed errore.
- La pagina di verifica è renderizzata solo sul client e il `POST` non parte durante SSR, evitando di consumare due volte il token monouso.
- Pagine `/register` e `/login` con Reactive Forms e validazione allineata ai DTO backend; `/registrati` reindirizza alla pagina canonica `/register`.
- Access token JWT in memoria, Bearer sulle richieste `/api/`, refresh automatico su 401 e cookie HttpOnly inviato con `withCredentials`.
- Guard sulle route delle spese; il dettaglio interroga il backend anche dopo un accesso diretto.
- 44 test Angular passati il 2026-10-12; build production riuscita con avviso sul budget iniziale di 500 kB. Il test backend di integrazione del flusso auth/Expense resta separato, con MySQL e mail simulata.
- Gli errori di connessione nella verifica email mostrano un messaggio distinto dai token invalidi o scaduti.

## WIP / blocchi
- Il frontend dell'editing inline è funzionalmente verificato.
- Resta da rieseguire il percorso manuale nel browser dopo la correzione della verifica email.
- Gli URL API Angular usano `http://localhost:8080` in sviluppo e URL relativi con proxy Vercel in produzione. Il link email backend è configurabile tramite `FRONTEND_URL`; in locale usa localhost.
- Il form può inviare anche in modalità demo; il backend con Brevo deve essere configurato e abilitato prima del deploy frontend. La verifica email resta obbligatoria.

## Prossima azione
Eseguire il percorso manuale completo nel browser e verificare la scadenza/rotazione della sessione.

## Priorità tecniche successive
- uniformare loading, errori e conferme;
- separare configurazione sviluppo/produzione;
- ampliare i test Angular.

## Limiti
Dashboard ed entrate non fanno parte del verticale locale corrente. La verifica completa via browser e la registrazione pubblica restano aperte.

## Regola di sincronizzazione
Quando cambia il contratto REST del backend, controllare modelli, service HTTP e form del frontend prima di aggiornare la documentazione pubblica. A fine sessione significativa aggiornare questo file insieme alla scheda Notion del progetto.


## Tema UI — 2026-10-02
Pulsante sole/luna accessibile nell’intestazione, tema coerente con i colori esistenti e scelta ricordata nel browser.

## Anteprima UI — 2026-10-12

Il branch `feature/newui` introduce PrimeNG 21.1.10 (compatibile con Angular 21), Aura, PrimeIcons e GSAP. Prima fase: sidebar desktop/menu mobile, login e dashboard; Bootstrap resta per le pagine non ancora migrate. Login e dashboard usano `loadComponent` per evitare di caricare tutta la nuova UI all'avvio. I movimenti recenti provengono da `GET /api/expenses/search?page=0&size=10` e `GET /api/incomes`, combinati e ordinati per data dal service; il riepilogo spese usa la ricerca paginata con filtri. Il riepilogo dashboard usa sempre `GET /api/dashboard/summary`. Non vengono aggiunti endpoint o statistiche mensili senza dati. Gli errori API non vengono presentati come saldo zero. Le animazioni partono sul browser e vengono saltate con `prefers-reduced-motion`. Credenziali, cookie, login demo e invio registrazione restano gestiti dai service esistenti.

Verifica della UI prima del merge: build production riuscita, 47 test Angular passati, incluso errore 503 del riepilogo con importi indisponibili e movimenti ancora visibili. Restano avvisi sui budget di dimensione (iniziale circa 894 kB, CSS login/dashboard sotto il limite massimo di 8 kB). L'anteprima visuale locale usa risposte API simulate con dati fittizi, senza scrivere nel database condiviso.


## Demo e form di registrazione — 2026-10-12

Frontend Vercel e backend Render sono online, con login condiviso e proxy Vercel. Il pulsante «Prova la demo» usa l'account condiviso: le modifiche sono visibili agli altri visitatori e vanno usati solo dati fittizi. SMTP/Mailpit resta il flusso locale; il servizio email HTTPS online è un passo successivo. Vedere DEPLOYMENT.md per deploy e verifiche.

Il form `/register` è raggiungibile da header e login anche nella demo; `/registrati` è un alias con redirect. Nella demo i campi sono visibili, il pulsante è disabilitato e il metodo `submit()` impedisce richieste a `POST /auth/register`. In locale il form invia username, email e password, attende il successo e chiede di verificare l'email prima del login. Le risposte `409` distinguono `EMAIL_ALREADY_EXISTS` e `USERNAME_ALREADY_EXISTS` tramite `errorName`, con fallback generico; gli errori di rete e `503` indicano che il server non è disponibile.


## Revisione prima del merge UI — 2026-10-12

Verificati nel browser con le API reali: login demo, lettura riepilogo/spese/entrate, filtri, refresh dopo reload e persistenza del tema; creazione, modifica, dettaglio ed eliminazione di una spesa fittizia. Le spese di verifica sono state eliminate. Le entrate sono state lette e il form validato, senza creare record permanenti perché non è disponibile la cancellazione. Corretti contrasto di importi/errori nel tema scuro, azioni della lista spese precedentemente nascoste fuori dal passaggio del mouse, e formattazione di `null` come dato indisponibile anziché zero.


## Migrazione completa UI — 2026-10-12

Tutte le 10 pagine canoniche e i componenti di spesa sono migrati a PrimeNG 21/Aura; restano gli alias e le rotte originali. Bootstrap, Popper, stylesheet/script Bootstrap, utility CSS e data-bs-theme sono rimossi. I controlli importo/categoria/data usano InputNumber (it-IT), Select e DatePicker: Reactive Forms e DTO conservano importi numerici, enum originali e date ISO. Tutte le rotte usano loadComponent. Card, form, pulsanti, messaggi e skeleton condividono i token --ui-*; muted light scurito a #63756b e locale PrimeNG italiano. codex/style.md definisce ora un unico sistema UI senza Bootstrap.

Verifica: 55 test Angular passati; build production riuscita, bundle iniziale circa 622 kB (prima circa 894 kB), entro limite massimo 1 MB. Browser: tutte le 10 pagine su desktop chiaro e mobile scuro, nessun overflow o errore JS; form di entrambe le transazioni con POST simulato verificano 4,20 € -> 4.2 e data ISO senza scritture nel DB condiviso. Verificati anche stati vuoti/errori/404 e successo/errore verifica email con risposte simulate e un solo POST per token. Con API reali verificati login, refresh, tema, filtri, CRUD completo di una spesa fittizia poi eliminata, logout e blocco signup demo. Il provider email pubblico resta da integrare.

## Registrazione online — 2026-10-25

Rimosso il blocco `environment.demo` dal submit di registrazione e dal pulsante. Login demo condiviso conservato. L'errore backend 503 EMAIL_DELIVERY_FAILED mostra un messaggio specifico, senza successo prematuro e con possibilità di retry. Aggiornati i test di registrazione online e il testo nel login.

Distribuire prima il backend con Brevo configurato (MAIL_PROVIDER, BREVO_API_KEY, MAIL_FROM, FRONTEND_URL e REGISTRATION_ENABLED), poi questo frontend. Build e test Angular non eseguiti in questo ambiente privo delle dipendenze del progetto; la prova completa con invio reale resta aperta. Le sezioni datate 12 ottobre descrivono lo stato storico precedente.

## Verifica deploy registrazione — 2026-10-25

Backend Render live: deploy `dep-dbf1v8ek1f9s73fptho0`, commit `76fec7db0f4f86fb9764ca087836e12df7c094c7`. Il servizio segue ancora `demo/render-aiven-setup`, avanzato senza force dal vecchio commit alla versione integrata in master. Profilo demo conservato; MAIL_PROVIDER=brevo e REGISTRATION_ENABLED=true configurati su Render preservando i segreti esistenti.

Verifiche completate: 3 test Brevo con Java 21 passati; 56 test Angular passati e build production riuscita con gli avvisi sui budget già presenti. Browser pubblico /register: pulsante Registrati abilitato. API pubblica: health 200, username portfolio-demo già esistente respinto con 409 USERNAME_ALREADY_EXISTS (anche tramite proxy Vercel), token verifica inesistente 400, accesso anonimo alle spese 401, login demo 200 e lettura spese autenticata 200. La prova del duplicato non crea utenti e non invia email.

Resta da verificare con un indirizzo reale: registrazione nuova, accettazione/consegna Brevo, ricezione del link, conferma e login del nuovo account. Nessuna email reale inviata durante questi controlli. Le precedenti note su test non eseguibili sono superate per i test mirati citati; non è stata rieseguita l'intera suite backend con MySQL.

## Avvisi della sessione demo — 2026-10-25

La registrazione pubblica e la ricezione dell'email sono state confermate dal proprietario. Il banner DEMO e la nota Spazio demo nella sidebar ora compaiono soltanto per il subject JWT portfolio-demo, anche dopo refresh. Il decoding del token serve soltanto alla presentazione: autenticazione e autorizzazione restano sul backend. Login demo disponibile e environment.demo conservato per il relativo pulsante. Rimosso il tooltip che dichiarava la registrazione indisponibile. Verifica: 60 test Angular passati; build production riuscita con i consueti avvisi sui budget.

## CRUD entrate e liste — 2026-10-25, branch in verifica

Scope autorizzato: CRUD completo entrate, liste paginate dal database, ordinamento data/ID, mese/anno, ricerca titolo/descrizione/importo/data e firma fabiozagariadev con portfolio e GitHub. Nessuna modifica agli endpoint array usati dai grafici. Nuovi endpoint /api/{expenses,incomes}/search. Angular /summary e /incomes usano un componente condiviso con client HTTP dedicato, gestione errori, modifica completa e conferma cancellazione.

Verifiche: build frontend e 62 test Angular passati; 6 test backend mirati passati con Java 21 e Mockito agent esterno. Nuova regressione MySQL aggiunta ad AuthExpenseFlowTests, ancora da eseguire su database isolato. Nessun dato o configurazione del deploy alterato. Prima del merge: suite con MySQL e controllo browser desktop/mobile, chiaro/scuro; poi deploy backend e frontend coordinati.

## Verifica MySQL completata — 2026-10-25

Supera la precedente nota sulla suite database non eseguita. Suite Maven completa: 14 test, zero fallimenti/errori/skipped, Java 21.0.13 e MySQL Community 8.0.46 locale temporaneo. Database dedicato `expense_tracker_verification`, connessione su loopback, processo arrestato a fine prova; nessun dato online usato. Incluso `incomeCrudSearchAndOwnership`: GET/PUT/PATCH/DELETE altrui respinti con 404, CRUD proprietario, mese, titolo/descrizione, importo con virgola e date ISO/italiane. Test esistenti auth/spese/demo e 3 test Brevo inclusi. Frontend: build e 62 test passati; link entrate dalla dashboard corretto nel commit b12238f0f2ec953d8a2f31280a8601dc266493c6, stato Vercel success. Il proprietario ha confermato il caricamento delle liste. Resta il controllo browser completo desktop/mobile e temi.

## Integrazione preparazione email — 26 ottobre 2026

Recuperati dalla precedente bozza i miglioramenti del cold start senza ripristinare il blocco della registrazione: `GET /health` prima del POST in produzione, attesa massima di quattro minuti e timeout POST di 15 secondi, senza retry delle scritture. Conservati versione 1.0.0, registrazione pubblica attiva, `auth.isDemoSession()` e codice server `EMAIL_DELIVERY_FAILED`.

La conferma ricorda il link valido dieci minuti e la cartella Spam. Un timeout della risposta POST non viene presentato come prova che l'account non sia stato creato. Le verifiche usano API simulate e indirizzi `.test`, senza nuove registrazioni o email reali.

## Allineamento al contratto backend — 10 novembre 2026

Confronto con i controller e i DTO di `expense-tracker-api` (master dopo la PR #19, poi rilasciato come backend 1.1.0). Aggiunte le pagine `/forgot-password`, `/reset-password?token=` (destinazione del link inviato dal backend, prima finiva sulla home) e `/resend-verification`, con link da login (dopo `403 EMAIL_NOT_VERIFIED`) e da verifica email fallita. Il reset chiude la sessione locale perché il server revoca tutti i refresh token. Dettaglio generico `/expenses/:id` e `/incomes/:id` (`GET /api/incomes/{id}` prima non usato); i titoli delle liste e della dashboard aprono il dettaglio. La dashboard legge le entrate da `/api/incomes/search?size=10` invece dell'elenco completo.

Correzioni di contratto: password di registrazione limitata a 12 caratteri dal client mentre il server accetta 6 caratteri–72 byte UTF-8 (`@MaxUtf8Bytes(72)`); titoli e username di soli spazi ora bloccati come `@NotBlank`; `description` tipizzata `string | null`; messaggi per `429 RATE_LIMITED` con `Retry-After`. Helper condivisi in `src/app/core/api/` (errori `APIError`, validatori, etichette categorie unificate).

Verifiche: 87 test Angular passati (erano 67); build production riuscita con i soli avvisi di budget già noti; controllo visivo di login, password dimenticata e nuova password (desktop chiaro, mobile scuro) su SSR locale senza overflow né errori JS. Nessun backend avviato: il percorso reale reset → email → nuova password resta da provare con Mailpit o Brevo.


## Indicatori di caricamento — 16 novembre 2026

Componenti condivisi in `src/app/core/ui/`: `MovementSkeleton` riusa gli skeleton PrimeNG con varianti card e tabella (liste spese/entrate e movimenti recenti); `LoadingSpinner` riusa ProgressSpinner con dimensioni sm/md/lg per le sezioni (verifica email). I pulsanti continuano a usare `[loading]` PrimeNG, con `aria-busy`, anche in login, logout, modifica ed eliminazione. Il login distingue l'azione demo dall'accesso con credenziali. Gli skeleton esistenti di dettaglio e profilo restano in uso; il profilo include anche lo spazio del pannello Password e la dashboard include la ripartizione degli importi.

Signals e RxJS restano il sistema di stato: `finalize` e `takeUntilDestroyed` chiudono gli stati di dashboard, dettaglio, profilo e ricerche anche in caso di errore o distruzione. Le ricerche usano `switchMap`: annullare una richiesta precedente non spegne il loader di quella nuova. Nessuna nuova dipendenza, endpoint o attesa artificiale. Movimento ridotto disabilita esplicitamente shimmer e rotazione, senza cicli accelerati.

Verifiche locali: test con richieste pendenti, errore HTTP, annullamento, retry e invii duplicati; Chromium con API simulate, desktop 1440 px e mobile 390 px, chiaro/scuro e movimento ridotto. Questi controlli non equivalgono a un collaudo del backend o del deploy pubblico.

## Nome pubblico — 16 novembre 2026

Il nome del sito, del progetto e del servizio è sempre **Expense Tracker**. Navigazione, footer, titolo iniziale del documento e titoli delle route usano questo nome. La convenzione è registrata in `AGENTS.md` e `codex/style.md`; gli URL e gli identificatori tecnici esistenti restano validi.

## Spinner e identità — 16 novembre 2026

Il caricamento di navigazione usa un pannello centrato nella viewport desktop/mobile, con sfondo di tema, bordo e ombra. `LoadingSpinner` mostra due anelli CSS intorno all'icona del portafoglio; nel pannello espone il nome completo Expense Tracker e l'etichetta di caricamento. Lo stesso componente è usato nella verifica email. Lo stato segue `Router.currentNavigation`, inclusi i controlli di sessione delle guard; fine, annullamento ed errore rimuovono il pannello. Gli errori di navigazione sono comunicati con un alert. Nessuna durata minima o blocco dei clic; le animazioni rispettano movimento ridotto. I pulsanti restano legati alle operazioni locali e gli skeleton ai dati delle sezioni.

## Attesa autenticazione — 16 novembre 2026

Il pannello centrale condiviso `LoadingPanel` è collegato anche agli stati locali di login, avvio demo e registrazione. Durante il risveglio del backend mostra una nota sui possibili 2–3 minuti di attesa. Rimane visibile durante i retry health e il POST finale; successo, errore, timeout e uscita dalla pagina terminano lo stato. Il pannello di navigazione prende il posto di quello auth durante un cambio route. Nessuna ripetizione automatica dei POST aggiunta. Verifica locale: 120 test e build production riusciti, con gli avvisi di budget già noti.

## Importi nella dashboard mobile

Fino a 700 px, il titolo di un movimento può andare a capo anche se non
contiene spazi, mentre l’importo resta su una riga. La modifica è limitata a
**Ultimi movimenti**: non cambia né il riepilogo spese né il contratto API.
Il controllo Chromium `npm run test:dashboard-layout` misura la tabella e il
testo dell’importo, non soltanto l’overflow della pagina.
