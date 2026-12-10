# Saverio Lafronza – Coaching

Sito statico (HTML/CSS/JS) su **Netlify**, con pagamenti tramite **Stripe Checkout** (pagina di pagamento ospitata da Stripe).

```
public/                 sito statico (pubblicato da Netlify)
  index.html, script.js, languages.js, styles.css, assets/
  grazie.html, grazie.js   pagina dopo il pagamento
netlify/functions/      Netlify Functions (TypeScript)
  plans.ts              GET  /api/plans           prezzi letti da Stripe
  checkout.ts           POST /api/checkout        crea la Checkout Session
  stripe-webhook.ts     POST /api/stripe-webhook  eventi firmati da Stripe
netlify/lib/stripe.ts   client Stripe e mappa piano → lookup key
netlify.toml            build, funzioni e header di sicurezza
```

## Come funziona

1. La pagina chiede a `/api/plans` quali piani hanno un prezzo attivo su Stripe e lo mostra nel popup del piano.
2. "Acquista ora" invia solo il nome del piano a `/api/checkout`; la funzione cerca il prezzo su Stripe e crea una Checkout Session (pagamento singolo o abbonamento, in base al tipo di prezzo).
3. Il cliente paga su `checkout.stripe.com`, poi torna su `/grazie.html` (o sulla home se annulla).
4. Stripe invia l'evento `checkout.session.completed` al webhook (firma verificata). Lì si aggiungono le azioni post-acquisto.

Importi e carte non passano mai dal sito. Un piano senza prezzo su Stripe mostra solo "Richiedi informazioni".

## Setup Stripe (una volta, prima in **modalità test**)

1. **Prodotti e prezzi** – Dashboard → Catalogo prodotti → crea un prodotto per piano. Su ogni prezzo, in "Opzioni avanzate", imposta la **lookup key**:

   | Piano          | Lookup key             |
   |----------------|------------------------|
   | Basic          | `coaching_basic`       |
   | Avanzato       | `coaching_avanzato`    |
   | Premium        | `coaching_premium`     |
   | Lezioni 1 a 1  | `coaching_individuale` |

   Prezzo una tantum → pagamento singolo; prezzo ricorrente → abbonamento. Per cambiare prezzo crea un nuovo prezzo e trasferisci la lookup key: non serve un nuovo deploy.
2. **Chiave API limitata** – Sviluppatori → Chiavi API → "Crea chiave limitata" con permessi: *Checkout Sessions: Write*, *Prices: Read* (tutto il resto: None). Usala al posto della secret key completa.
3. **Webhook** – Sviluppatori → Webhook → Aggiungi endpoint `https://<dominio>/api/stripe-webhook` con gli eventi `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `invoice.payment_failed`, `customer.subscription.deleted`. Copia il *Signing secret* (`whsec_…`).
4. **Impostazioni consigliate** – Impostazioni → Checkout: branding (logo, colore `#269fce`), metodi di pagamento (carte, Apple/Google Pay, PayPal, Satispay…), email di ricevuta ai clienti, URL di termini e privacy. Valuta **Stripe Tax** per l'IVA.

## Setup Netlify

Site configuration → Environment variables (spunta **"Contains secret values"**, scope **Functions**):

| Variabile               | Valore |
|-------------------------|--------|
| `STRIPE_SECRET_KEY`     | chiave limitata `rk_live_…` (production) / `rk_test_…` (deploy preview, branch deploy) |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` dell'endpoint corrispondente |

Build: Netlify legge tutto da `netlify.toml` (nessun comando di build, cartella `public`).

## Sviluppo locale

```bash
npm install
cp .env.example .env        # inserisci le chiavi di test
npx netlify-cli dev         # http://localhost:8888
stripe listen --forward-to localhost:8888/api/stripe-webhook   # in un altro terminale
```

Carta di test: `4242 4242 4242 4242`, qualsiasi data futura e CVC.

`npm run typecheck` controlla i tipi delle funzioni.
