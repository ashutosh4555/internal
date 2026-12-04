# Design

## Context

This repository contains only OpenSpec artifacts — no application code, no `package.json`, no prior specs. Bol-Khata is therefore greenfield, and this document fixes the architecture that `tasks.md` builds against. Motivation is in `proposal.md`; behaviour contracts are in `specs/*/spec.md`.

Round 2 changes the constraints that shaped the first draft:

- A reviewer must be able to run the build with `docker compose up` and no secret keys, and must see voice input working. A server-side Whisper/Gemini pipeline fails that test the moment keys are absent.
- The deliverable is a prototype, not a product: roughly one day of implementation, plus a demo video and a pitch deck.
- The development machine used for this plan has no Node, no Docker and no git. The app must therefore run without a build step, and Docker verification happens on a machine that has it.

Hard constraints that still hold:

- The only durable store is the phone. There is no database, no auth, no per-shop server state.
- The primary user speaks Hinglish, reads Devanagari slowly if at all, and is serving a customer while operating the app one-handed.
- The interface must stay useful when the microphone, the network, or the speech engine fails.

## Goals / Non-Goals

**Goals:**

- A buildless static PWA (HTML, CSS, ES modules) that runs from any static file server.
- One-command Docker start on a published port, with no keys and no `.env`.
- Keyless voice input through the browser's speech recogniser, with typed entry as an equal fallback.
- A deterministic Hinglish resolver that is honest about the sentences it supports and refuses everything else.
- A ledger that is correct after reload, offline use and repeated application of the same turn.
- A spoken Hindi confirmation for every turn, degrading silently when no Hindi voice exists.
- A repository, demo video and pitch deck that satisfy the Round 2 submission checklist.

**Non-Goals (Round 2):**

- Server-side transcription or intent extraction; no Groq, Gemini or proxy route ships.
- Audio recording, retention or resend — the browser recogniser handles audio and the app never receives it.
- Multi-tab leader election, schema migrations, weekly backup prompts, unusual-amount hints and iOS speech unlock.
- Editing or deleting an entry older than the most recent one, and merging duplicate customers.
- Multi-device sync, accounts, or any server-side copy of customer data.
- Internationalisation beyond Hindi and Hinglish.

## Decisions

### 1. Static PWA, zero server

The app is plain HTML, CSS and ES modules, served by `nginx:alpine`. There is no bundler, no TypeScript compile step and no Node runtime. `index.html` boots `app/main.js`, which imports from `lib/` and `app/`.

Layout:

```
index.html
styles/tokens.css, app.css
app/main.js, ui.js, state.js
lib/types.js, i18n.js, format.js, phone.js
lib/intent/resolve.js, grammar.js, normalize.js, replies.js
lib/speech/recognize.js, speak.js, numerals.js
lib/db/repository.js, export.js
public/manifest.webmanifest, sw.js, icons/
tests/run.html, cases.js
docs/demo-script.md, deck-outline.md, device-checks.md
Dockerfile, docker-compose.yml, .env.example, README.md
```

Rationale: the grading path is `docker compose up` on a machine that may have no Node. A buildless app makes the image a copy of static files, starts in under a second, and cannot fail at build time. Alternatives rejected: Next.js (needs Node and a build), Vite (same), a Python server (adds a runtime for no benefit).

The only server behaviour needed is serving files, so nginx's default configuration is enough. `index.html` must be at the image root so the published port shows the app, not the nginx welcome page.

### 2. Client-owned ledger behind a repository module

Types live in `lib/types.js` as JSDoc typedefs so editors still check them without a compiler:

```js
/**
 * @typedef {"add_credit"|"record_payment"|"check_balance"
 *           |"send_reminder"|"daily_summary"|"clarify"|"error"} Intent
 *
 * @typedef {Object} Command
 * @property {Intent} intent
 * @property {string} customer_name
 * @property {string[]} items
 * @property {number|null} amount
 * @property {string} spoken_reply    // Devanagari template
 * @property {string} display_reply   // Latin Hinglish template
 *
 * @typedef {Object} Txn
 * @property {string} id
 * @property {string|null} turnId
 * @property {string} customerId
 * @property {"credit"|"payment"} kind
 * @property {number} amount
 * @property {string[]} items
 * @property {number} at
 * @property {string} [note]
 *
 * @typedef {Object} Customer
 * @property {string} id
 * @property {string} name
 * @property {string} [note]
 * @property {string} [phone]
 * @property {number} balance
 * @property {number} createdAt
 * @property {boolean} [example]
 */
```

`lib/db/repository.js` exposes `loadLedger`, `saveCustomer`, `renameCustomer`, `setNote`, `setPhone`, `deleteCustomer`, `appendTxn`, `undoLast`, `exportLedger`, `importLedger`, `resetLedger`, all returning plain values.

Storage is a small promise wrapper over raw IndexedDB, with a `localStorage` JSON snapshot fallback selected at startup. Rationale: the `idb` package cannot be imported without a bundler, and the wrapper needed here is under a hundred lines. A state library is also unnecessary: React is absent, so `app/state.js` holds the in-memory projection, the repository holds truth on disk, and every mutation is `repository → reload projection`. At MVP scale full reload is cheaper than incremental state.

**Balance is derived, not authoritative.** `Customer.balance` is a cached projection recomputed from its transactions on load; the transaction list is the source of truth. Undo and duplicate-turn handling then become trivial to reason about.

### 3. Turn IDs make application idempotent

The client generates a `turnId` (UUID) before resolving. Applied transactions carry it, and an `applied_turns` record stores applied IDs. `applyCommand` is a no-op when the `turnId` was already applied.

Rationale: a double tap on a slow phone, or a retry after a UI glitch, must not double-charge a customer. Comparing amounts and timestamps would produce false positives with two identical real entries.

### 4. Undo is a one-step snapshot, not a stack

Before applying a turn, the client records an undo record:

```js
/**
 * @typedef {Object} UndoRecord
 * @property {string} turnId
 * @property {string} customerId
 * @property {string} txnId
 * @property {boolean} removedCustomer
 * @property {number} previousTotalPending
 */
```

Undo deletes the transaction (and the customer when `removedCustomer`), recalculates the balance from the remaining transactions, clears the record, and is offered only while that record exists. A new successful mutating turn replaces it.

Rationale: matches the spec's single-step contract and prevents the "undo the wrong thing twice" failure a stack invites. Recalculation instead of restoring a stored balance means a corrupted snapshot cannot corrupt the ledger.

### 5. Local turn contract

Resolution is a pure function call, not an HTTP request:

```js
/**
 * @typedef {Object} TurnResult
 * @property {string} transcript
 * @property {Command} command
 * @property {Array<{id:string,name:string,note?:string,
 *                   balance:number,lastActivityAt:number|null}>} candidates
 */
resolveTurn(transcript, roster) -> TurnResult
```

`command` keeps the strict six fields. `candidates` rides in the envelope, never inside `command`, so the schema stays exactly six fields. The resolver never throws: an unexpected error becomes an `error` command with a generic message.

Because the resolver runs on the device, it could read balances directly. It deliberately does not: replies stay templates with `{amount}`, `{balance}`, `{udhaar}`, `{jama}` and `{net}` tokens, and the ledger fills them. This keeps the resolver pure and testable, keeps one rendering path for speech and display, and leaves a future server-side upgrade possible without changing the UI.

**No audio crosses the boundary.** The browser recogniser produces text; `resolveTurn` receives text. The app has no blob, no upload and no resend action.

### 6. Numbers are normalised in code

`lib/intent/normalize.js` implements the rules the old prompt used to describe:

- Word map: `dedh` 1.5, `dhai` 2.5, `sava` 1.25, `paune` 0.75, `aadha` 0.5, plus cardinals (`ek` 1 … `nau` 9, `das` 10, `bees` 20, `pachas` 50, `sau` 100, `hazaar` 1000, `lakh` 100000), each with its Devanagari counterpart.
- Devanagari digits (`१८०`) become Arabic digits before any arithmetic.
- Compound parsing left-to-right: `dedh sau` → 150, `dhai sau` → 250, `paanch sau` → 500, `ek hazaar paanch sau` → 1500, `do sau pacchas` → 250.
- Multiple line amounts in one sentence are summed; an explicit total that contradicts the sum is an `error`.
- A sentence naming two different customers is an `error` before summation.
- Reject `0`, negatives, non-finite values and anything above the ₹10,00,000 ceiling; round paise to the nearest rupee.
- The "last stated amount wins" correction applies when `nahi` or a restatement follows an amount.

Rationale: with no LLM, arithmetic is entirely ours, and it is the most damaging thing to get wrong. The normaliser is table-driven so its tests read like the spec.

### 7. Direction is read from the postposition

`Ramesh ko 500 diye` is a credit — `ko` marks the recipient. `Ramesh ne 500 diye` is a payment — `ne` marks the giver. Bare `Ramesh 500 diye` is an `error`. Explicit `udhaar`/`jama` wins over a postposition.

Rationale: `diye` alone cannot distinguish the two, and a wrong guess silently inverts the ledger. Refusing is cheaper than guessing.

### 8. Identity is the name plus the note

The resolver matches the spoken phrase against each roster entry's `name` and against `name + " " + note`. One customer matching both the spoken name and the spoken note wins; a unique name-only match wins; several matches produce `clarify` with candidates; zero matches on a mutating intent produce `clarify` with an empty candidate list, which the UI renders as "create Ramesh?". Zero matches on a read-only intent are an `error`.

Rationale: in a real shop the name is not the identity. Shopkeepers distinguish people by what they do — `Ramesh mistri`, `chhota Ramesh`, `Sonu ke papa`. Those are notes, and they are also how the person would be spoken about, so one field serves matching, display and disambiguation. Sending no data anywhere keeps the privacy surface minimal.

A phrase that matches one customer by name and a different customer by name-plus-note is a genuine tie and returns `clarify` — otherwise a customer literally named `Ramesh Mistri` would swallow every entry meant for `Ramesh` with the note `mistri`.

**Identity fields are editable; history is not.** Renaming rewrites only `Customer.name`; transactions point at `customerId`, so no balance or history moves. Deleting is allowed only when the customer has no transactions; once an entry exists the record is history and the remedy is undo while it is still the last entry.

A clarification resolves against a **pending turn**: the client keeps `{ command, turnId }` in memory while showing candidate cards. Choosing a card applies the same command to the chosen `customerId`. Dismissing discards the pending turn and its `turnId`.

### 9. Recognition pipeline

`lib/speech/recognize.js` wraps the browser API:

- `const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition`; absence means voice is unavailable.
- `lang = "hi-IN"`, `continuous = false`, `interimResults = true`, `maxAlternatives = 1`.
- Start on `pointerdown`, stop on `pointerup`; `pointercancel` and `visibilitychange` to hidden also stop.
- Interim results render in a live region; the first final result is submitted once.
- Minimum press 300 ms (shorter presses are discarded silently); maximum utterance 45 s (auto-stop and submit).
- `onerror` maps `not-allowed`/`service-not-allowed` → permission, `no-speech` → retry, `network` → retry, `audio-capture` → no microphone, `aborted` → ignore.
- The recogniser may end on its own after silence; that is a normal completion, not an error.

The app requires a secure context: `window.isSecureContext` must be true, and `http://localhost` qualifies. A plain-HTTP LAN address does not, so voice is disabled there with an explanation and the typed field is shown.

Rationale: this is the only keyless Hinglish speech path that works in a browser today. It moves audio handling to the browser vendor, which is a real privacy trade-off stated in the README, but it removes every credential and every server from the critical path.

**No audio is retained.** That removes the old "resend the same recording" feature. The retry banner reopens listening, or restores the typed sentence for editing.

### 10. Speech synthesis as a fire-and-forget enhancement

`lib/speech/speak.js` wraps `speechSynthesis`: cancel any current utterance, choose the first voice whose `lang` starts with `hi` (preferring `hi-IN`), set `utterance.lang = "hi-IN"`, `rate ≈ 0.95`, and speak the rendered `spoken_reply`.

`spoken_reply` is Devanagari by contract because a hi-IN voice reads Devanagari correctly and mangles Latin Hinglish. The client never transliterates. Screen text comes from `display_reply` in Hinglish mode and from the same `spoken_reply` in Hindi mode.

**Currency values travel as tokens, not numbers.** `lib/speech/numerals.js` turns `180` into `एक सौ अस्सी`. One substitution function serves speech (Devanagari words) and the Hindi-mode display (digits). An unknown or missing required token is a schema failure, not something to render raw. A negative balance is rendered as an advance phrase, because "₹500 baaki" about a customer in credit is a lie the shopkeeper would repeat to their face.

All calls are wrapped and never awaited by the mutation path. If no Hindi voice exists, nothing is spoken — a wrong-language announcement is worse than silence. Every reply is also rendered in the confirmation card with a tap-to-hear control.

### 11. UI composition

`index.html` mounts one client tree composed of:

- `TopBar` — title, language toggle, live Total Pending Udhaar.
- `CustomerList` — normalised substring search, sorted positive balance first, then settled, then advance; each `CustomerCard` expands to its transaction history.
- `StatusStack` — one of `ConfirmCard` (green, `role="status"`, amount largest), `RetryBanner` (yellow, polite live region), `ClarifyPanel` (candidate cards with note, balance, last activity, inline note field), `HighValueGate`, `SummarySheet`, `CapabilityNotice`, `ExampleBanner`.
- `UndoBar` — visible while an undo record exists.
- `SpeakBar` — fixed bottom, hold-to-speak (`pointerdown`/`pointerup`/`pointercancel`, `touch-action: none`), pulse and interim text, processing state, and a text-entry toggle.

Language is a `hi | hinglish` value persisted in `localStorage`; dictionaries live in `lib/i18n.js` as plain objects. The first-run example ledger is tagged with `example: true` on both customers and transactions, so clearing it can never remove a real entry.

Rationale: `pointerdown`/`pointerup` unifies mouse and touch and avoids the 300 ms click delay; `touch-action: none` stops scroll-drag from cancelling the hold. Sorting by balance puts the money that matters at thumb height.

### 12. PWA without a build plugin

`public/manifest.webmanifest` declares name, colours, display `standalone` and a maskable icon. `public/sw.js` precaches the shell and serves navigation network-first with a cached fallback. It caches no API responses because there are none.

Rationale: installability is a one-file promise here, and a hand-written worker is smaller than any plugin. The service worker is versioned by a constant that changes each release; a hard reload is the documented escape hatch.

### 13. Testing without Node

There is no Vitest or Playwright on the target machine. Testing is split into three layers:

- `tests/run.html` imports `tests/cases.js` and a ~40-line assertion helper, runs every case in the browser, and prints pass/fail counts. It covers the normaliser table, resolver examples, direction, guards, token rendering, ledger apply/undo, day bucketing, phone normalisation and formatting.
- `tests/cases.js` is plain data plus small functions, so the same file can also be imported by a future Node runner without rewriting the cases.
- A manual device checklist covers what no headless test can: microphone permission on Android Chrome, Hinglish recognition quality, spoken Hindi output, 200% font scaling, offline reload, and an export/import round-trip.

The compose start is verified separately with `docker compose config` and `docker compose up --build` on a machine that has Docker.

Rationale: adding Node to a machine that has none, just to run tests, would take longer than the tests save. A browser harness runs in the same engine as the app, which is the environment that matters for speech APIs.

### 14. No provider configuration

No environment variable is required. `.env.example` exists to document the optional future upgrade (a server-side transcription proxy) with placeholder values, and the app starts identically with or without a `.env` file.

Rationale: the round explicitly tests that the app starts and shows its main screen without keys. Shipping a `.env.example` that implies keys are needed would invite reviewers to think the build is incomplete.

### 15. Gate the expensive, flag the odd (P1)

- **Hard gate**: a credit of ₹1,000 or more is resolved but held. Nothing is written until the shopkeeper taps a large confirm control, and the amount is spoken while it waits. The threshold is one exported constant `HIGH_VALUE_CREDIT = 1000`.
- **Soft flag**: when an amount exceeds three times the median of that customer's last ten credit entries and they have at least three credit entries, the green card shows the typical amount next to the applied one. No tap, no block.

Payments are never gated: when cash changes hands the cash is the check. A held credit is replaced only by a new mutating turn, and the shopkeeper is told aloud that it was not saved.

**Read-only turns do not destroy pending work.** A balance question or a daily summary while a gate is open answers the question and leaves the gate untouched. Only a new `add_credit` or `record_payment` supersedes a pending turn.

**Order of operations is clarify, then gate — collapsed to one tap.** If a large credit is also ambiguous, the candidate cards carry the amount, and choosing one applies it. Two questions with two taps would make the worst case the slowest case.

### 16. Backup is a file plus a chat

- **Export/import**: `exportLedger()` serialises `{ version, customers, txns, appliedTurns }` to one JSON file downloaded with a `Blob` (share sheet where available); `importLedger()` validates the version and shape, shows incoming customer and transaction counts, and only then replaces in a single write.
- **Daily hisaab to your own WhatsApp**: the summary sheet's send action reuses the reminder deep-link builder with no target customer.

Import is a hard reset of session state: on success it replaces `customers`, `txns` and `appliedTurns`, and clears the undo record, any held credit, any open clarification and the summary. The UI says plainly that import replaces rather than merges.

### 17. Phone numbers are canonical or absent

`lib/phone.js` normalises to `91` + ten digits: strip spaces, dashes and brackets, drop a leading `+`, accept an existing `91` prefix once, and reject anything that is not ten digits after that. The stored value is what `wa.me` receives, so a reminder link can never be built from a bare ten-digit number.

### 18. Deferred to Round 3

These are specified in `credit-ledger` and `shopkeeper-ui` but are not required for Round 2, and their tasks are marked P2:

- Multi-tab leader lock via `BroadcastChannel`.
- `schemaVersion` with ordered forward migrations and refusal of newer data.
- Weekly backup prompt driven by `lastBackupAt`.
- Unusual-amount hint (P1, first to drop if time runs short).
- iOS speech unlock and `voiceschanged` re-resolution.
- Server-side LLM upgrade behind an optional proxy.

Keeping them in the change preserves the reasoning for Round 3; marking them P2 keeps the Round 2 scope honest.

### 19. Packaging and submission are part of the design

The build is not done until a reviewer can run it:

- `Dockerfile`: `FROM nginx:alpine`, copy the static app, `HEALTHCHECK` using `wget -q --spider http://localhost/`.
- `docker-compose.yml`: one service, `build: .`, `ports: ["3000:80"]`, `restart: unless-stopped`, healthcheck.
- `.dockerignore` excludes `tests/`, `docs/`, `.git/` and the 7z archive.
- `README.md`: what it is, `docker compose up`, `http://localhost:3000`, browser support, what works, what is not built.
- `docs/demo-script.md`: the 3-minute shot list.
- `docs/deck-outline.md`: the four required pitch sections as text.
- `docs/device-checks.md`: the recorded Android and iOS checks.

`index.html` must sit at the image root so the published port shows the app, not nginx's welcome page. `localhost` is a secure context, which is what makes microphone access work in the graded environment.

### 20. The parser states its coverage

The resolver supports a documented grammar and refuses the rest:

```
[<customer>] (ko|ne)? <amount> [<item> (aur <item>)*] (udhaar|jama|diye|liye|wapas)
<customer> (ka|ki) kitna (baaki|hisaab)
<customer> ko reminder (bhej do|kar do)
aaj (ka|ki) hisaab | aaj kitna udhaar
```

Anything outside these shapes returns `error` with a short repeat instruction. The README and the pitch deck state this limit rather than implying open-domain understanding.

Rationale: a rule-based resolver that pretends to understand everything fails unpredictably. A small grammar that succeeds on the demo sentences and refuses cleanly is both honest and testable.

### 21. Capability matrix

| Browser | Voice input | Spoken replies | Ledger |
|---|---|---|---|
| Android Chrome | Yes (primary target) | Usually hi-IN | Yes |
| Desktop Chrome / Edge | Yes | Usually hi-IN | Yes |
| Safari (iOS/macOS) | Best effort (`webkitSpeechRecognition`) | Usually hi-IN | Yes |
| Firefox | No — typed fallback | Yes | Yes |

Voice also requires a secure context (HTTPS or `localhost`) and, in Chrome, a network connection, because recognition is server-backed by the browser vendor. The app never receives the audio.

## Risks / Trade-offs

- **Firefox has no speech recognition** → the app detects it, disables the microphone with a plain notice, and keeps typed entry. The demo video is recorded on Android Chrome, and the README states the matrix. Accepted: there is no keyless cross-browser STT.
- **Browser recognition needs a network and the vendor's servers** → offline use falls back to typed entry; the app itself never uploads audio. Stated in the README.
- **Recognition accuracy on Hinglish varies** → the deterministic grammar, confirmation card, spoken read-back and one-tap undo bound the damage; the demo uses sentences the grammar covers.
- **Graders may open the app over a LAN IP** → the microphone needs a secure context. The README says to use `http://localhost:3000`, and the in-app notice explains the HTTPS requirement.
- **A large credit can be wrong** → the ₹1,000 gate and the oddity hint; both are P1 and can be dropped without breaking the core.
- **The parser refuses sentences users expect it to handle** → the error message shows an example sentence, and the typed quick-entry form always works. This is the honest cost of removing the LLM.
- **`nginx:alpine` shows its welcome page if the copy path is wrong** → the compose smoke test opens the published port and asserts the app title, not just HTTP 200.
- **No audio retention means no "resend the same recording"** → retry reopens listening or restores the typed sentence. This is a deliberate loss.
- **Device storage can be lost or evicted** → export/import is the restore path and the daily WhatsApp message is the stopgap, but neither is automatic. Stated plainly in the UI and README.
- **Exported JSON contains readable names and amounts** → export warns before writing the file.
- **The demo depends on the venue's network for browser STT** → record the video before the deadline, on mobile data, and keep a typed-entry fallback in the same take.
- **Docker is unavailable on the planning machine** → the compose file is verified on a machine that has Docker before submission; this is an explicit task, not an assumption.

## Migration Plan

There is nothing to migrate: no prior app, no prior data, no existing users.

1. Scaffold the static app, styles, test harness and `index.html`; verify it serves from `python3 -m http.server`.
2. Implement `normalize`, `resolve`, `replies`, `numerals`, `format` and the ledger repository with passing browser tests.
3. Wire recognition, speech synthesis, the UI states and persistence.
4. Add the manifest, service worker, Dockerfile, compose, `.env.example` and README; verify `docker compose up` on a Docker-capable machine.
5. Record the demo video and build the pitch deck.
6. Rehearse from a clean clone, then submit.

## Open Questions

- Which script does Android Chrome return for `hi-IN` — Devanagari, Latin or mixed? The normaliser and cue tables accept all three; the device check records the observed output.
- Does Safari expose `webkitSpeechRecognition` with `hi-IN` on current iOS? Treated as best effort; the matrix is updated after the device check.
- Which machine will run the Docker verification? It must be settled before the compose task can be marked done.
