# Voice and AI providers

Bol Khata works with **no key at all** (browser speech recognition). Each user can optionally add their own key for a cloud engine in **Settings → API keys**.

## Built-in providers

| id | Speech-to-text | AI fallback | Default models | Get a key |
|---|---|---|---|---|
| `browser` | Chrome/Edge `SpeechRecognition`, `hi-IN` | — | — | not needed |
| `groq` | `/audio/transcriptions` | `/chat/completions` (JSON) | `whisper-large-v3`, `openai/gpt-oss-120b` | https://console.groq.com/keys |
| `gemini` | `generateContent` with inline 16 kHz WAV | `generateContent` with `responseSchema` | `gemini-3.5-flash-lite` | https://aistudio.google.com/app/apikey |
| `openai` | `/audio/transcriptions` | `/chat/completions` (JSON) | `gpt-4o-mini-transcribe`, `gpt-4o-mini` | https://platform.openai.com/api-keys |

Models are editable under **Models (advanced)**. **Test key** lists the models the key can use; if the configured model is missing it switches to the closest available one and says so. Model names change over time — this is the escape hatch.

## How a cloud turn works

1. Hold the mic → `MediaRecorder` records (webm/ogg/mp4, whatever the browser supports). A live level meter drives the button pulse.
2. Release → audio is converted to WAV if the provider needs it (Gemini) and sent with a short prompt: kirana vocabulary plus the shop's customer names, which improves name recognition.
3. The text comes back and goes through exactly the same resolver as typed text.

Failures are explained in plain words and nothing is saved: key rejected (with an **Open settings** button), quota reached, model not found, network, timeout, server error.

## AI understanding contract

The AI is asked for `{intent, customer_name, amount, items}` with intent one of `add_credit, record_payment, check_balance, send_reminder, daily_summary, unknown` (instruction: `intentInstruction()` in `lib/providers/prompts.js`). `lib/intent/understand.js` compares it with the local rules:

- agree → saved (large credits still gated);
- AI only → held for Confirm;
- different direction or amount, or AI unsure → the app asks;
- AI unavailable → rules only, with the same "ask for what is missing" behaviour.

Hard guards (two customers, mismatched total, ₹10,00,000 ceiling) skip the AI. The customer is matched from the heard words; the AI's spelling is used only if those words support it.

**Failover:** 6 s per call; on quota, server error, timeout, network, bad key or missing model the next provider with a saved key is tried.

Test model choices with `npm run eval -- app:groq:<model> app:gemini:<model>` before changing a default.

## Security model

- Keys are stored in `localStorage["bol-khata:settings"]` on the user's device only.
- Requests go straight from the browser to the provider; Groq, Gemini and OpenAI all send CORS headers that allow this.
- The production CSP (`nginx/security-headers.conf`) allows network calls only to the app itself and these three API origins.
- Anyone with access to the unlocked device and browser can read the key. For a shared shop phone, use a key with a spending limit.

## Adding a provider

**OpenAI-compatible APIs** (Together, DeepInfra, Fireworks, OpenRouter, a local server, …) need a few lines in `lib/providers/index.js`:

```js
export const together = createOpenAICompatible({
  id: "together",
  label: "Together AI",
  sttLabel: "Together (Whisper)",
  intentLabel: "Together (Llama)",
  baseUrl: "https://api.together.xyz/v1",
  keyUrl: "https://api.together.xyz/settings/api-keys",
  models: { stt: "openai/whisper-large-v3", intent: "meta-llama/Llama-3.3-70B-Instruct-Turbo" },
  note: "Audio is sent to Together AI.",
});

export const PROVIDERS = [browser, groq, gemini, openai, together];
```

Omit `models.stt` or `models.intent` if the service lacks that capability; it will then not appear in that list.

**Any other API**: write an adapter object matching the `Provider` typedef in `lib/providers/index.js` (`test`, `transcribe` and/or `parseIntent`, throwing `ProviderError` codes from `http.js`), and add it to `PROVIDERS`.

Then, in both cases:

1. Add the API origin to `connect-src` in `nginx/security-headers.conf`.
2. Add the new file to `SHELL` in `sw.js` (if you created one) and bump `VERSION`.
3. Add a mocked e2e test like the Groq one in `tests/e2e/app.test.mjs`.
