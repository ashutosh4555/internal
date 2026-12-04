# Proposal

## Why

Browser speech recognition is free and keyless, which is what lets Round 2 graders start the app with no secrets. But its Hinglish accuracy varies, it is missing in Firefox, and the team wants to compare dedicated speech models. Shopkeepers and testers should be able to add their own API key in the app and switch engines, while the keyless path stays the default and keeps working exactly as before.

The rule-based grammar also refuses sentences real users say. An optional AI fallback can rescue those without giving up the guarantees that make the ledger trustworthy (direction never guessed, identity by id, nothing large or uncertain saved without a tap).

## What Changes

- Add a **Settings** screen: speech engine, AI fallback, API keys (enter, show/hide, test, remove, model override), backup export/import.
- Add **cloud speech engines** using the user's own key: Groq Whisper, Gemini (audio) and OpenAI transcription. Browser voice remains the default.
- Add an **optional AI fallback** (Gemini, Groq or OpenAI) that rewrites an unparsed sentence into the documented grammar; the rewrite is resolved by the same rules and any resulting entry is held for Confirm.
- Add a **provider registry** so a further service is one adapter, and an OpenAI-compatible adapter that covers most vendors.
- Keys are stored only in the user's browser; requests go straight from the browser to the chosen provider. No server, environment variable or image change is required, so the keyless `docker compose up` guarantee is unchanged.
- Production Content-Security-Policy allow-lists exactly the provider API origins.

## Capabilities

### New Capabilities

- `voice-providers`: user-supplied API keys, engine selection, key testing, cloud transcription, failure reporting, AI fallback and the provider extension contract.

### Modified Capabilities

- `voice-capture` (from `bol-khata-mvp`): the hold-to-speak gesture now drives either the browser recogniser or a recorder for the selected cloud engine; a cloud engine without a key falls back to the browser recogniser.
- `delivery-packaging` (from `bol-khata-mvp`): "Optional enhancement only" is now concrete — optional keys are entered in Settings, never via `.env`.

## Impact

- New code: `lib/providers/*`, `lib/settings.js`, `lib/speech/recorder.js`, `app/voice.js`, `app/settings-ui.js`; changes to `app/main.js`, `index.html`, styles, i18n.
- Privacy: with a cloud engine selected, audio leaves the device to that provider; Settings states this. With the default engine nothing changes.
- External services: Groq, Google Generative Language API, OpenAI — all optional, all called directly from the browser (CORS verified 2026-11-29).
- Out of scope: server-side key proxy, shared team keys, per-customer language for speech, streaming cloud transcription.
