# Proposal

## Why

Rural kirana shopkeepers track hundreds of small *udhaar* (credit) entries in paper notebooks. The notebook cannot be searched, cannot compute a running balance, gets wet or lost, and offers no way to nudge a customer to pay. Existing khata apps assume literate, English-comfortable, always-online users with patient data-entry habits — none of which holds in a village shop where the shopkeeper is serving a queue and speaking Hinglish.

Speaking is the fastest interface for these users. This change builds a mobile-first, voice-first PWA where a shopkeeper says one sentence in Hinglish and the ledger is written, corrected, queried or chased.

Round 2 requires a working, voice-first prototype that starts with one command and no secret keys. The previous plan put Groq Whisper and Gemini on the critical path, so a reviewer without keys would see a dead microphone — the one behaviour this round explicitly grades. This revision moves speech recognition into the browser, removes every required key, and packages the app so `docker compose up` is enough.

## What Changes

- **Architecture change** — Replace the server-side voice pipeline (`POST /api/voice` → Groq Whisper → Gemini) with an in-browser pipeline: Web Speech API `SpeechRecognition` (`hi-IN`) → deterministic Hinglish intent resolver → IndexedDB ledger. No core feature needs an API key or a call to our own server.
- **Architecture change** — Replace the Next.js/TypeScript/Tailwind build with a buildless static PWA (HTML, CSS, ES modules) served by nginx. No Node, bundler or build step is needed to run the app.
- Add a Docker delivery surface: `Dockerfile` (`nginx:alpine`), `docker-compose.yml` publishing `3000:80`, a healthcheck, `.env.example` with optional placeholders, and a README whose commands work from a clean clone.
- Add a voice-first UI: hold-to-speak with live level and interim-transcript feedback, a confirmation card, spoken confirmation via `speechSynthesis` (`hi-IN`), a text fallback, and explicit capability and permission fallbacks.
- Add a deterministic intent resolver for `add_credit`, `record_payment`, `check_balance`, `send_reminder` and `daily_summary`, plus `clarify` and `error`, with a documented supported-utterance grammar, Hinglish number normalisation, postposition-based direction, and a no-mutation rule for unparsed input.
- Add a local ledger: customers, credits and payments, derived balances, search, expandable history, one-step undo, and JSON export/import.
- Add bilingual reply templates: Devanagari `spoken_reply` and Latin `display_reply`, with `{amount}`, `{balance}`, `{udhaar}`, `{jama}` and `{net}` tokens filled from local data.
- Add a WhatsApp reminder deep link and a daily summary of udhaar, jama and net pending.
- Add PWA installability: manifest, maskable icon, and a service worker that caches the shell and never caches API responses.
- Add the Round 2 submission deliverables as tracked work: a public repository, a ≤3-minute YouTube demo and a ≤30-page PDF pitch deck.
- Prioritise the plan: **P0** is the Round 2 prototype, **P1** ships if time allows, **P2** is explicitly Round 3 scope kept in this change so it is not lost.
- No existing specs or code exist in this repository; all of the above is new.

## Capabilities

### New Capabilities

- `voice-capture`: hold-to-speak capture through the browser speech recogniser, interim feedback, permission and capability handling, and the typed fallback.
- `intent-engine`: deterministic local resolution of a Hinglish transcript into one strict command, including number normalisation, direction, summation, ambiguity and refusal rules.
- `credit-ledger`: the local data model for customers, credits, payments and derived balances, with idempotent turns, single-step undo and JSON export/import.
- `voice-feedback`: spoken confirmation of every turn through a `hi-IN` browser voice, with graceful silence and a tap-to-hear control.
- `shopkeeper-ui`: mobile-first layout, language toggle, pending total, customer list and search, transaction history, confirmation, clarification, high-value gate and error states.
- `customer-reminders`: a Hinglish reminder message and a one-tap `wa.me` deep link the shopkeeper sends from their own WhatsApp.
- `daily-summary`: today's udhaar, jama and net pending, shown on screen, spoken, and sendable to the shopkeeper's own WhatsApp.
- `delivery-packaging`: the one-command Docker start, keyless boot, environment example, README, and the public repository, demo video and pitch deck required by Round 2.

### Modified Capabilities

None — this repository has no existing specifications.

## Impact

- **New code**: static app (`index.html`, `app/`, `lib/`, `styles/`, `public/`), a dependency-free browser test page, `Dockerfile`, `docker-compose.yml`, `.env.example`, `README.md` and `docs/`.
- **No server code ships in Round 2.** `app/api/voice`, the Next.js build and both provider SDKs leave the required path; Groq/Gemini remain a documented, unimplemented upgrade.
- **External services**: none required. The browser's speech recogniser and speech synthesis are the only providers, and both are keyless.
- **Browser APIs**: `SpeechRecognition`, `speechSynthesis`, `IndexedDB`, `localStorage`, `Blob` download and optional `navigator.share`. Chrome, Edge and Android Chrome are primary targets; Safari is best-effort; Firefox gets the text fallback.
- **Security/privacy**: no audio or transcript leaves the device through our code, because there is no server to receive it. Exported JSON is readable and warns before download.
- **Data safety**: the ledger lives only on the device; export/import is the only restore path in Round 2.
- **Out of scope for Round 2 (P2 / Round 3)**: server-side LLM enhancement, multi-tab leader lock, schema migrations, weekly backup prompt, unusual-amount hint, iOS speech unlock, audio retention and resend, editing entries older than the last one, customer merge and multi-shop sync.
