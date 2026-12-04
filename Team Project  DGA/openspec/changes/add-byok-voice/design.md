# Design

## Context

`bol-khata-mvp` deliberately removed Groq/Gemini from the critical path so the app starts with no keys. This change brings them back as an opt-in that lives entirely in the browser, so the keyless guarantee and the "no server" architecture both hold.

## Decisions

### 1. Browser-direct calls, keys in localStorage

Groq (`api.groq.com`), Google (`generativelanguage.googleapis.com`) and OpenAI (`api.openai.com`) all answer CORS preflights for browser origins (checked 2026-11-29). The browser therefore calls them directly with the user's key, stored under `bol-khata:settings`. Alternative rejected: an nginx proxy — it adds a moving part and would still need the key from the browser, so it buys nothing.

Trade-off: anyone with the unlocked device can read the key. Documented; users should prefer keys with spending limits.

### 2. One provider contract, two adapters

`lib/providers/index.js` holds the registry and the `Provider` typedef. `createOpenAICompatible()` covers Groq and OpenAI (and most other vendors); `gemini.js` handles Google's different API shape. Settings, key testing and the voice controller only read the registry.

### 3. Two engine kinds behind one gesture

`app/voice.js` drives a *stream* engine (browser recogniser: interim text, final on release) or a *record* engine (MediaRecorder: upload on release). Each session has a token; any callback for a stale token is ignored, which fixes the "late onend shows an error after a discarded tap" class of bugs and makes background-discard trivial.

Gemini does not document webm, so recordings are decoded and re-encoded as 16 kHz mono WAV for it; OpenAI-compatible endpoints take the native recording.

### 4. AI as a sentence rewriter

The AI returns `{intent, customer_name, amount, items}`; `toCanonicalSentence()` produces one supported sentence (`Mohan ko 70 udhaar`), and the normal resolver decides. This keeps a single source of truth for matching, guards and clarification, and makes the AI's influence auditable (the card shows the original words). AI-derived mutations are always held, reusing the high-value gate UI.

The fallback is asked only for `out_of_domain`, `no_direction`, `missing_amount`, `missing_name`.

### 5. Model drift

Provider model names change. Defaults live in the registry, are user-editable, and **Test key** lists available models and swaps in a preferred match when the configured one is missing.

### 6. CSP

The production CSP `connect-src` lists exactly the three API origins. Adding a provider requires adding its origin — documented in `docs/voice-providers.md` and in the header file.

## Risks

- Provider outage or quota → plain message, retry; browser voice remains selectable.
- Key leakage on a shared device → documented; masked by default; remove button.
- AI rewriting into a plausible but wrong entry → always held for Confirm with the original words shown.
