# Architecture

Bol Khata is a buildless static web app: HTML, CSS and native ES modules. There is no bundler, no framework and no backend. The browser does everything; nginx only serves files.

```
             ┌──────────── browser ─────────────────────────────────────────┐
 hold mic ─▶ │ app/voice.js ──▶ browser SpeechRecognition (keyless)         │
             │        └───────▶ recorder ─▶ provider.transcribe (own key) ──┼──▶ Groq / Gemini / OpenAI
             │                         text                                 │
 type ──────▶│ app/main.js ─▶ lib/intent/resolve.js  (rules, pure)          │
             │                    │ error? ─▶ provider.parseIntent ─────────┼──▶ (optional AI fallback)
             │                    ▼          └─▶ canonical sentence ─▶ resolve again
             │              route(): confirm / hold / clarify / answer       │
             │                    ▼                                         │
             │              app/state.js ─▶ lib/db/repository.js (IndexedDB) │
             │                    ▼                                         │
             │              lib/speech/speak.js (hi-IN voice) + DOM          │
             └──────────────────────────────────────────────────────────────┘
```

## Folders

| Path | What lives there |
|---|---|
| `index.html` | The one page. Loads `app/main.js`. |
| `app/main.js` | Wiring: routing (`#today`, `#customer/<id>`, `#settings/<page>`), turn handling, confirmations, undo, backup. |
| `app/voice.js` | Hold-to-speak controller for both engine kinds; session tokens make every session end exactly once. |
| `app/settings-ui.js` | Settings pages: Free/Smart/Custom voice, appearance, language, backup, privacy. |
| `app/appearance.js`, `app/theme-boot.js` | Colour theme and light/dark; the boot script applies it before first paint. |
| `app/state.js` | In-memory projection of the ledger. Every mutation is *repository → reload*. |
| `app/ui.js`, `app/icons.js` | Pure HTML builders (every dynamic value escaped, no inline styles) and the icon set. |
| `styles/` | `tokens.css` holds the six theme variable sets; `app.css` the layout. |
| `lib/intent/` | The rule-based understanding: `normalize.js` (text, numbers), `grammar.js` (intent cues), `resolve.js` (customer matching, guards, the turn result), `replies.js` (templates), `validate.js` (strict schema). Pure functions, tested in Node. |
| `lib/providers/` | Cloud speech/AI adapters behind one interface. See [voice-providers.md](voice-providers.md). |
| `lib/speech/` | Browser recogniser wrapper, microphone recorder + WAV encoder, speech synthesis, Hindi number words. |
| `lib/db/repository.js` | IndexedDB store with localStorage and in-memory fallbacks; export/import. |
| `lib/settings.js` | Settings and API keys in localStorage. |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installable PWA shell. |
| `nginx/`, `Dockerfile`, `docker-compose.yml` | Delivery. |
| `scripts/` | Dev server and pre-submission check. |
| `tests/unit`, `tests/e2e` | `node:test` suites; e2e drives real Chrome via puppeteer-core. |
| `openspec/` | Proposal, specs, design and tasks — the plan of record. |

## Key decisions

1. **No server.** The Round 2 rules require a keyless `docker compose up`. A static app served by nginx cannot fail at build time and starts in a second.
2. **The transaction list is the truth.** Balances are recomputed from transactions on every load, so undo and duplicate handling are simple and a bad cached balance cannot corrupt the ledger.
3. **Turn ids make saving idempotent.** Each turn gets a UUID; a turn already applied is a no-op.
4. **Identity is the customer id, never the name.** The resolver returns `customerId` beside the strict six-field command; every save, balance and reminder uses it.
5. **Direction is read, never guessed.** `ko` credit, `ne` payment, explicit `udhaar`/`jama` win; anything else is refused.
6. **Replies are templates with tokens** (`{amount}`, `{balance}`, …) filled from the ledger at render time — one path for speech (Devanagari words) and screen (digits).
7. **Two readers check each other** (`lib/intent/understand.js`). Rules and the optional AI must agree to save; AI-only readings are held, disagreements and gaps become one question (`state.draft`). Customer names come from the heard words, not the AI's spelling. The AI output is turned into one canonical sentence of the documented outputs JSON that is turned into one canonical sentence of the documented grammar and resolved by the same rules. AI-derived entries are always held for Confirm.
8. **Keys stay on the device.** Bring-your-own keys live in the browser's localStorage and are sent only to the chosen provider (all three allow browser CORS). The nginx CSP `connect-src` allow-lists exactly those origins.

## Data model

```js
Customer { id, name, note?, phone?, createdAt, example? }      // balance derived
Txn      { id, turnId, customerId, kind: "credit"|"payment", amount, items[], at }
meta     { appliedTurns: string[], undo: { turnId, customerId, txnId, removedCustomer } }
Settings { version, stt, intent, keys: {providerId: key}, models: {providerId: {stt?, intent?}} }
```

Storage keys: IndexedDB database `bol-khata`; localStorage `bol-khata:lang`, `bol-khata:settings`, and `bol-khata:ledger` (fallback only).

## Turn lifecycle

1. Voice or text produces a transcript.
2. `resolveTurn(transcript, roster)` returns `{ command, candidates, customerId, hint, action }`. It never throws.
3. Unless a hard guard refused it, `askAi` queries the configured provider (6 s limit, then the next saved key).
4. `understand({transcript, roster, rules, ai})` returns a result (maybe needing Confirm) or a draft to ask about:
   - credit/payment → save, or **hold** if ≥ ₹1,000 or only one reader understood;
   - clarify → candidate cards / create-customer offer (one tap applies);
   - balance / reminder / summary → answer, no mutation;
   - draft → ask who / how much / which way; spoken answers fill it (`answerDraft`);
   - error → retry banner with an example sentence.
5. Saving records an undo snapshot; the reply is rendered and spoken.
