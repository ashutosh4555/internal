# Tasks

## 1. Providers

- [x] 1.1 Define the `Provider` contract and registry with browser, Groq, Gemini and OpenAI entries
- [x] 1.2 Implement the OpenAI-compatible adapter (transcription, JSON chat, model listing)
- [x] 1.3 Implement the Gemini adapter (inline WAV transcription, structured-JSON intent, model listing)
- [x] 1.4 Map HTTP failures to one error vocabulary with timeouts
- [x] 1.5 Verify browser CORS for all three APIs

## 2. Settings and keys

- [x] 2.1 Persist settings and keys in localStorage; nothing written until the user changes a setting
- [x] 2.2 Build the Settings sheet from the registry: engine, AI fallback, keys, model overrides, backup
- [x] 2.3 Key test with model availability check and automatic switch to an available model
- [x] 2.4 "Key not set" fallback to browser voice with an Open settings action

## 3. Voice pipeline

- [x] 3.1 Recorder with level meter, silence stop and WAV conversion
- [x] 3.2 Token-based voice controller for stream and record engines (short tap, retry listen, background discard, keyboard hold)
- [x] 3.3 Cloud transcription with customer-name vocabulary hint

## 4. AI fallback

- [x] 4.1 Canonical-sentence conversion and local re-resolution
- [x] 4.2 Consult only for rescuable refusals; hold AI-derived entries for Confirm with an AI label and the original words

## 5. Delivery and verification

- [x] 5.1 CSP allow-list for provider origins
- [x] 5.2 E2E: key test success and rejection, key-not-set fallback, cloud voice with fake mic and mocked Groq, AI fallback held for Confirm, no storage writes by default
- [x] 5.3 Document providers, security model and how to add a provider
- [ ] 5.4 Real-key check on an Android phone for each provider and record results in `docs/device-checks.md`
