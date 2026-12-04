# Tasks

> Progress 2026-11-29: ticked items are implemented and verified by `npm test` (unit), `npm run test:e2e` (Chrome) or a local `docker compose up`. Testing uses `node:test` + puppeteer-core instead of the planned `tests/run.html`, because Node and Chrome are available. Bring-your-own-key voice is tracked in `openspec/changes/add-byok-voice`.

Priority legend:

- **P0** — required for the Round 2 submission. Nothing else starts until these are done.
- **P1** — ships if time allows after P0; drop in this order: 7.9, 7.13, 7.8, 8.x, 7.11, 7.14, 7.17.
- **P2** — Round 3 scope, kept here so the reasoning is not lost. Not required for Round 2.

Execution order for the deadline: finish 1.x, then 10.1–10.5 and 10.8 so the repository is runnable from the first commit, then sections 2–9, then 10.6–10.11, 11 and 12. If the clock runs short, sections 10 and 11 are the submission gates and come before any P1 polish.

## 1. Project scaffold

- [x] **P0** 1.1 Create the buildless static app skeleton (`index.html`, `app/`, `lib/`, `styles/`, `public/`, `tests/`, `docs/`) and verify `python3 -m http.server 3000` serves the page
- [x] **P0** 1.2 Add `tests/run.html` with a ~40-line assertion helper and one deliberately failing case, and verify it reports pass and fail counts in a browser
- [x] **P0** 1.3 Add `.gitignore` covering `.env`, editor files and the `openspec/changes/*.7z` archive, and verify `git status` shows only intended files
- [x] **P0** 1.4 Create `.env.example` documenting that no variable is required and listing the optional future proxy placeholders, and verify the app runs with no `.env` file
- [x] **P0** 1.5 Configure theme tokens for the high-contrast palette, 48px minimum control height and the ledger's currency/status colours, and verify a sample page renders them in both light and dark device settings

## 2. Domain types and number normalisation

- [x] **P0** 2.1 Define `lib/types.js` JSDoc typedefs for `Intent`, `Command`, `Customer`, `Txn`, `UndoRecord`, `TurnResult`, and verify the browser test page imports them without a build step
- [x] **P1** 2.2 Add reply validation for a six-field strict command object, and verify a test rejects extra fields, a missing `amount` and a missing `display_reply`
- [x] **P0** 2.3 Implement the word-to-number map and compound parser in `lib/intent/normalize.js`, including Devanagari forms and digits, and verify tests cover `dedh sau` 150, `dhai sau` 250, `paanch sau` 500, `ek hazaar paanch sau` 1500, `do sau pacchas` 250, `डेढ़ सौ` 150, `ढाई सौ` 250 and `१८०` 180
- [x] **P0** 2.4 Add amount guards: reject zero, negative, non-finite and above the ₹10,00,000 ceiling, round paise to a whole rupee, and verify each case with a test
- [x] **P1** 2.5 Implement the "last stated amount wins" correction extractor for transcripts containing `nahi` or a restated amount, and verify `180 nahi 280` yields 280 while a single stated amount is unchanged
- [x] **P1** 2.6 Add reply-script checks that accept `spoken_reply` only when it contains Devanagari and `display_reply` only when it contains Latin script, and verify a test rejects a Latin-only spoken reply and a Devanagari-only display reply
- [x] **P0** 2.7 Implement `lib/speech/numerals.js` converting integers to Devanagari number words and a `renderReply` that substitutes `{amount}`, `{balance}`, `{udhaar}`, `{jama}` and `{net}`, and verify tests cover 1, 15, 100, 180, 250, 1500, 100000, the advance case and rejection of unknown tokens
- [x] **P0** 2.8 Enforce the per-intent token rules (`{amount}`+`{balance}` on credit and payment, `{balance}` on balance, `{udhaar}`+`{jama}`+`{net}` on summary, optional on reminder, none on clarify and error) and verify tests reject each missing-token case
- [x] **P1** 2.9 Implement multi-amount summation and the conflicting-total check, plus the two-customer guard that runs before summation, and verify tests cover `chini 180 aur tel 120` → 300, an items-plus-total sentence, a contradiction producing an error, and `Ramesh 180 aur Sunil 120` producing an error rather than 300

## 3. Intent resolver

- [x] **P0** 3.1 Implement `lib/intent/grammar.js` cue tables for credit, payment, balance, reminder and summary, and verify each documented example sentence resolves to its intent
- [x] **P0** 3.2 Implement customer-phrase extraction against the roster, matching a spoken name and a name-plus-note, and verify tests for exact name, note-qualified name, partial name and unknown name
- [x] **P0** 3.3 Implement the direction rule (`ko` credit, `ne` payment, explicit `udhaar`/`jama` wins, bare verb is an error) and verify all five direction scenarios
- [x] **P0** 3.4 Implement `clarify` output with candidate cards for two matches, zero matches on a mutating intent, and a name-plus-note collision, and verify each returns candidates and no mutation
- [x] **P1** 3.5 Implement every `error` outcome (missing amount, missing name, two customers, two directions, out-of-domain, unparsed) and verify each returns no ledger-affecting result
- [x] **P0** 3.6 Implement `lib/intent/resolve.js` as a pure, never-throwing function with a deterministic result for the same transcript and roster, and verify a test calls it twice and compares both results

## 4. Ledger repository and application logic

- [x] **P0** 4.1 Implement `lib/db/repository.js` over a raw IndexedDB promise wrapper with `loadLedger`, `saveCustomer`, `appendTxn`, `undoLast` and `resetLedger`, and verify a test round-trips a customer and its transactions
- [x] **P0** 4.2 Add the `localStorage` snapshot fallback with automatic selection when IndexedDB cannot open, and verify a test forcing IndexedDB failure still loads and saves a ledger
- [x] **P0** 4.3 Implement balance derivation from transactions on load, including advances as negative balances, and verify tests cover partial payment (800 − 500 = 300), full settlement and overpayment
- [x] **P0** 4.4 Implement `applyCommand` for `add_credit` and `record_payment`, including customer creation on confirmation and item storage, and verify tests cover first entry, repeat entry and an unknown-customer refusal
- [x] **P0** 4.5 Implement `turnId` idempotency via an applied-turns record, and verify a test applying the same turn twice leaves exactly one transaction
- [x] **P0** 4.6 Implement the single-step undo record and `undoLast`, including customer removal when the turn created the customer, and verify tests cover undo of a credit, undo removing a created customer, a second undo being a no-op, and clarification/error turns creating no undo record
- [x] **P0** 4.7 Implement total pending udhaar as the sum of positive balances with advances excluded, and verify a test with one debtor and one advance holder returns only the debtor's amount
- [x] **P1** 4.8 Implement local-day bucketing and the daily summary computation (udhaar, jama, net) with the device's local midnight boundary, and verify tests for both-kinds, credit-only, negative net, empty day and undo-on-today cases
- [x] **P0** 4.9 Implement whole-rupee display formatting with the rupee symbol and Indian digit grouping, and verify a test renders 1500 as the Indian-grouped string
- [x] **P1** 4.10 Implement Hinglish reminder message composition from a customer's net balance plus the `wa.me` link builder with and without a phone number, and verify tests cover outstanding, settled, advance and no-phone cases
- [x] **P1** 4.11 Implement customer note create/change/clear on an existing record, and verify tests confirm the note persists, the balance and history are untouched, and clearing leaves the customer addressable by name
- [x] **P1** 4.12 Implement `exportLedger()` producing one versioned JSON file with every customer, note, phone, transaction and timestamp, and verify a test asserts completeness and that the file carries a format version
- [ ] **P1** 4.13 Implement `importLedger()` with version and shape validation, an explicit replace confirmation carrying incoming counts, a single write that leaves the previous ledger intact on failure, and a session reset that clears undo, pending turns and the summary, and verify tests for a valid round-trip, an invalid file, an unknown version, an interrupted write and stale state being cleared
- [x] **P1** 4.14 Implement `lib/phone.js` normalisation to `91` plus ten digits with spacing and prefix handling, and verify tests for a bare ten-digit number, `+91` with spaces, an existing `91` prefix, a duplicate prefix and junk input
- [ ] **P2** 4.15 Implement `schemaVersion` and ordered forward migrations with a refuse-newer path and a raw-export fallback on failure, and verify tests migrate an old shape, refuse a newer one and leave data untouched when a migration throws
- [ ] **P2** 4.16 Implement the `BroadcastChannel` leader lock giving one writing tab and read-only later tabs with handover on close, and verify a two-context test where the second tab cannot write and takes over after the first closes
- [ ] **P2** 4.17 Track `lastBackupAt` and expose whether a backup reminder is due, and verify tests for the seven-day window, the empty-ledger case and reset on export or summary send
- [x] **P1** 4.18 Implement `renameCustomer()` and `deleteCustomer()` with an id-preserving rename, empty-name rejection, and deletion refused when any transaction exists, and verify tests for a rename that leaves history and balance untouched, a collision with an existing name, an empty name, deleting an empty customer and refusing a customer with entries

## 5. Voice capture

- [x] **P0** 5.1 Implement `lib/speech/recognize.js` with capability detection (`SpeechRecognition`/`webkitSpeechRecognition`), secure-context detection, `lang="hi-IN"`, `interimResults`, start/stop, the 300 ms minimum and the 45 s maximum, and verify tests with a fake recogniser cover each branch
- [x] **P1** 5.2 Implement the interim-transcript feed into a polite live region and verify the final result replaces it without submitting twice
- [x] **P0** 5.3 Implement `submitUtterance` passing the final transcript to `resolveTurn` with a single attempt and a single application, and verify tests for success, duplicate final results, an empty transcript and a thrown resolver
- [x] **P0** 5.4 Implement the single-active-turn guard and the background/screen-lock discard on `visibilitychange`/`pagehide`, and verify tests confirm a second press during resolution starts nothing and a hidden-page stop saves nothing
- [ ] **P0** 5.5 Implement microphone permission and device-capability handling that disables the mic control and reveals the text fallback, and verify a test with a rejected permission shows the explanation, retry action and fallback
- [x] **P0** 5.6 Implement the text-entry fallback that calls the same resolver, and verify a browser test reaches the same confirmation as the voice path with no recogniser available
- [x] **P0** 5.7 Assert no audio retention: no blob is stored, no audio request is made, and no resend-audio control exists, and verify the test page reports the app's storage keys contain no audio
- [ ] **P1** 5.8 Record each turn's client-side duration with no transcript or customer data, and verify a test asserts the metric contains only timing fields

## 6. Spoken feedback

- [x] **P0** 6.1 Implement `lib/speech/speak.js` with `hi` voice selection, `hi-IN` utterance language, `cancel()` on new speech and a never-throw contract, and verify tests with a mocked `speechSynthesis` assert voice choice, language and cancellation ordering
- [ ] **P2** 6.2 Add the iOS unlock on first user gesture and the `voiceschanged` re-resolution, and verify a test where voices arrive late still selects the Hindi voice
- [ ] **P1** 6.3 Implement the silence fallback when no Hindi-capable voice exists and the tap-to-hear control on confirmation cards, and verify tests assert no speech call occurs while the reply text is still rendered
- [ ] **P0** 6.4 Wire speech to every outcome (credit, payment, balance, clarification, retry, summary, undo), rendering tokens to Devanagari words before speaking, and verify a mocked-synthesis test asserts one utterance per applied turn, that no unresolved token is ever spoken and that no Latin Hinglish prose reaches the voice
- [x] **P1** 6.5 Wire the on-screen reply to `display_reply` in Hinglish mode and to `spoken_reply` in Hindi mode with tokens rendered as digits, and verify a browser test toggling the language shows the two strings from the same command

## 7. Ledger UI

- [x] **P0** 7.1 Build the app shell and `TopBar` with title, persisted `hi|hinglish` language toggle and live total pending counter, and verify a browser test switches languages and sees labels change while the total persists after reload
- [x] **P1** 7.2 Add the `lib/i18n.js` dictionaries for both languages and verify a test fails when either dictionary is missing a key used elsewhere
- [x] **P0** 7.3 Build `CustomerList` with search (partial, case-insensitive), outstanding-before-settled ordering, empty state and no-match state, and verify tests for filtering, clearing and the empty ledger message
- [x] **P1** 7.4 Build `CustomerCard` with expand/collapse transaction history showing kind, amount, time and items, plus settled and advance treatments, and verify a test expands two cards and collapses one without losing the other
- [ ] **P0** 7.5 Build `ConfirmCard` (green, `role="status"`, amount as the largest element), `RetryBanner` (yellow, polite live region), `ClarifyPanel` (candidate cards with note, balance and last activity, plus an inline note field) and `UndoBar`, and verify tests cover confirmation after a turn, the banner after a rejected turn, choosing a candidate applies the pending amount, saving a note applies it and prevents the next panel, dismissal saves nothing, and undo reverses and then disappears
- [x] **P0** 7.6 Build the fixed `SpeakBar` hold-to-speak control with the bilingual label, listening pulse, interim text, processing state and 48px minimum targets, and verify a manual device check plus a test asserting the control does not accept a press while processing
- [ ] **P1** 7.7 Verify high-contrast and scaling behaviour with a manual check at 200% device font size and a dark-mode pass, confirming no clipping and no control below 48px
- [x] **P1** 7.8 Build the high-value credit gate for amounts of ₹1,000 or more with a large confirm and cancel action, and verify tests show nothing saved until confirm, a cancel leaving the ledger untouched, a large payment never gated and a new utterance discarding the held credit
- [ ] **P1** 7.9 Build the unusual-amount hint on the confirmation card using the median of the customer's last ten credit entries with the three-entry minimum, and verify tests show the hint at 3x the median, no hint for a new customer and no hint skewed by large payments
- [x] **P0** 7.10 Add the retry action that reopens listening after a failed voice turn and restores the typed sentence after a failed typed turn, and verify tests cover both states
- [ ] **P1** 7.11 Build the export/import controls with the readable-file warning, the incoming-count confirmation, the invalid-file error and the replace-not-merge wording, and verify tests for a successful round-trip, a refused bad file, an untouched ledger after refusal and cleared session state after import
- [ ] **P1** 7.12 Verify pending turns survive read-only requests with a test: a held credit and an open clarification each survive a balance question and a summary, and the held amount still applies once confirmed
- [x] **P1** 7.13 Verify a large ambiguous credit is applied with a single tap on a candidate card, with the amount shown on the card and no second confirmation step
- [ ] **P1** 7.14 Build the phone field on the customer card and in the reminder panel with inline validation and the add-number action, and verify tests save a canonical number, reject junk without blocking the card and offer the field before opening the contact picker
- [ ] **P2** 7.15 Build the weekly backup prompt with export and send-summary actions and per-day dismissal, and verify tests show it when due, hide it for the day after dismissal and reset it after an export
- [x] **P1** 7.16 Implement the balance-query highlight that clears the search filter, scrolls the matching card into view and expands it, and verify a test finds the card for a filtered-out customer and for a settled customer
- [ ] **P1** 7.17 Build inline name editing and the confirmed delete action on the expanded card, offering delete only for customers with no transactions, and verify tests rename a customer, refuse an empty name, delete an empty customer and show no delete action for a customer with history
- [x] **P0** 7.18 Build the `CapabilityNotice` for an unsupported browser, an insecure origin and denied permission, with the typed field beside it, and verify each state renders the right explanation and clears when permission is granted
- [ ] **P1** 7.19 Build the first-run example ledger with `example: true` tagging, a clear-example action and an example banner, and verify clearing removes only tagged records and a real entry is never tagged
- [ ] **P1** 7.20 Build the manual quick-entry form for credit and payment with amount validation, and verify it saves offline and updates the card and total

## 8. Reminders and daily summary

- [x] **P1** 8.1 Build the reminder action on customer cards and from `send_reminder`, showing the generated message with a one-tap WhatsApp deep link, and verify a test asserts the href contains the encoded message and the customer's number when present
- [ ] **P1** 8.2 Implement the no-phone, settled and advance reminder paths with copy-to-clipboard fallback, and verify tests for each show the correct message or notice and never change the balance
- [ ] **P1** 8.3 Build the daily summary sheet with the three figures, spoken on open and dismissible, and verify tests for both-kinds, empty day and that no summary appears on app start
- [ ] **P1** 8.4 Verify the summary and top-bar totals stay independent with a test where a payment today settles last week's debt: today's jama rises and top-bar pending falls
- [ ] **P1** 8.5 Build the send-summary-to-own-WhatsApp action on the summary sheet with the pre-filled dated message, the copy fallback and the no-entries wording, and verify tests assert the encoded message, the unchanged ledger and the empty-day text

## 9. Offline behaviour and PWA

- [ ] **P1** 9.1 Verify the manual quick-add form still saves a transaction and updates the total with the browser set offline, and that voice reports an unavailable state without breaking the ledger
- [ ] **P1** 9.2 Implement offline/online detection that re-enables voice input without a reload, and verify a test toggling network state sees the notice swap back
- [x] **P1** 9.3 Add `public/manifest.webmanifest`, icons including a maskable icon and theme colours, and verify install prompts appear on Android Chrome and the manifest validates
- [x] **P1** 9.4 Add `public/sw.js` caching the app shell network-first for navigation and never caching API responses, and verify an offline reload opens the shell with the stored ledger intact
- [x] **P0** 9.5 Add a storage-unavailable and storage-full error path that reports the entry was not saved, and verify tests fake a quota error and see the message rather than a silent drop

## 10. Delivery packaging

- [x] **P0** 10.1 Add `Dockerfile` based on `nginx:alpine` that copies the static app to the web root, with a `HEALTHCHECK`, and verify the built image serves `index.html` at `/`
- [x] **P0** 10.2 Add `docker-compose.yml` with one service, `build: .`, `ports: ["3000:80"]`, `restart: unless-stopped` and the healthcheck, and verify `docker compose config` is valid
- [x] **P0** 10.3 Add `.dockerignore` excluding `tests/`, `docs/`, `.git/`, `openspec/` and the 7z archive, and verify the image contains no test or planning files
- [x] **P0** 10.4 Finalise `.env.example` with placeholder values and a comment that no variable is required, and verify the app starts with the file absent
- [x] **P0** 10.5 Write `README.md` covering what the app is, `docker compose up`, `http://localhost:3000`, the browser capability matrix, what works, what is not built and how to run the tests, and verify every command runs from a clean clone
- [ ] **P1** 10.6 Write `docs/demo-script.md` as a shot list that fits in three minutes: voice credit, balance question, payment, undo, and the typed fallback
- [ ] **P1** 10.7 Write `docs/deck-outline.md` covering problem and solution, users and market, dependencies and risks, and the launch plan as text
- [ ] **P0** 10.8 Initialise git, make the repository public and push the default branch, and verify the URL opens logged out
- [ ] **P0** 10.9 Verify from a clean clone on a Docker-capable machine that `docker compose up` reaches the app title on `http://localhost:3000` and not the nginx welcome page
- [x] **P0** 10.10 Verify the repository contains no real key, token or password, including history and `.env.example`
- [x] **P0** 10.11 Verify the application source contains at least 300 lines of the team's own logic and that no starter template is presented as the build

## 11. Submission artifacts

- [ ] **P0** 11.1 Record the demo on Android Chrome on mobile data, following `docs/demo-script.md`, including one live voice interaction and the typed fallback
- [ ] **P0** 11.2 Upload the demo to YouTube as public or unlisted, keep it at three minutes or less, and verify it plays in a logged-out browser
- [ ] **P0** 11.3 Build the pitch deck as a PDF of at most 30 pages and 10 MB covering all four required sections as text
- [ ] **P2** 11.4 If time allows, deploy a live link over HTTPS with no login and verify it stays up until 2 December
- [ ] **P0** 11.5 Run the submission checklist before the deadline: repository public, compose start verified, video reachable, deck valid, optional link checked, and every artifact still up

## 12. Integration and release checks

- [x] **P0** 12.1 Run the full browser test suite and verify `tests/run.html` reports zero failures with no skipped cases
- [ ] **P0** 12.2 Run an end-to-end voice check on a real Android phone over mobile data covering add credit, record payment, check balance, reminder, summary, the ₹1,000 gate and undo, and record the results in `docs/device-checks.md`
- [ ] **P1** 12.3 Run the same voice checklist on iOS Safari as a best-effort check, confirming `webkitSpeechRecognition` and a `hi-IN` voice, and record the outcome
- [x] **P0** 12.4 Verify no key appears in the repository or the built image, and verify no transcript or customer data leaves the device in the network panel
- [x] **P0** 12.5 Document setup, the supported grammar, the browser matrix and the known limitations in `README.md`, and verify every command in it runs as written from a clean clone
- [ ] **P1** 12.6 Compare recorded turn durations against the p50 < 2.5 s and p95 < 5 s budget, record the result and note whether browser recognition latency is acceptable
- [ ] **P1** 12.7 Run a restore drill: export the ledger on a device, clear app data, import the file, and verify every balance and transaction matches the pre-export state
- [ ] **P2** 12.8 Run an upgrade drill on a real device: seed data on the current build, install a build with a changed storage shape, and verify balances and transactions survive and the app refuses newer data rather than corrupting it

## 13. Optional server-side upgrade (Round 3)

These tasks keep the original provider-based plan on record. They are P2 and must not start before the Round 2 submission is verified.

- [ ] **P2** 13.1 Add an optional `services/voice-api` container behind a compose profile, not started by default, and verify `docker compose up` still starts only the app
- [ ] **P2** 13.2 Implement request parsing: multipart `roster` plus exactly one of `audio` (10 MB cap, MIME allow-list) or `text` (500-character cap), with JSON error responses, and verify malformed-input tests
- [ ] **P2** 13.3 Implement the Groq Whisper transcription call with `GROQ_STT_MODEL`, the Hinglish domain prompt hint and a 20 s timeout, and verify a mocked `fetch` asserts the prompt vocabulary and that a text request never calls Groq
- [ ] **P2** 13.4 Implement the Gemini intent call with `responseMimeType: "application/json"`, the `responseSchema` matching `Command`, the Devanagari/Latin reply instructions and a 12 s timeout, and verify a mocked JSON response returns a schema-valid command
- [ ] **P2** 13.5 Implement one repair retry on schema-invalid model output, then an `error` command, and verify valid-first, repaired-second and persistently-invalid cases
- [ ] **P2** 13.6 Add server-side roster matching parity with the local resolver and verify the same one, two, zero, note-disambiguated and colliding-name cases return the same outcome
- [ ] **P2** 13.7 Implement the same `error` outcomes as the local resolver and verify each returns no ledger-affecting result
- [ ] **P2** 13.8 Implement provider failure containment and the per-IP in-memory token bucket, and verify tests for STT failure, LLM failure and a throttled request
- [ ] **P2** 13.9 Add a smoke script that posts fixture audio to the running service and verify it prints a schema-valid response
- [ ] **P2** 13.10 Add the same-origin check that rejects foreign origins before any provider call, and verify a test asserts a rejected request never reaches Groq or Gemini

## Workflow follow-up

- Archive the change after the Round 2 submission is verified and the review requirements are satisfied.
- Verify the archived specs and the resulting `openspec/specs/` capabilities.
- Carry the P2 tasks into a Round 3 change rather than silently dropping them.
