# Bol Khata — बोल खाता

A voice-first *udhaar* (credit) ledger for kirana shopkeepers. Say one sentence in Hinglish, Hindi or English — **“Ramesh ko do kilo chini, 180 rupaye udhaar”** — and the khata is written, the new balance is read back aloud, and a mistake is one tap from undone.

It is an installable web app (PWA). It works in Chrome on Android and desktop, needs **no account, no server and no API key**, and keeps the ledger on the device.

---

## Run it — one command

```bash
docker compose up
```

Open **http://localhost:3000**. That's it: no `.env`, no keys, no build step.

- Different port: `PORT=8080 docker compose up` (Windows PowerShell: `$env:PORT=8080; docker compose up`)
- Stop: `Ctrl+C`, or `docker compose down` if started with `-d`
- Works on Linux, macOS (Intel and Apple Silicon) and Windows with Docker Desktop. The image is `nginx:alpine` plus static files, available for amd64 and arm64.

> **Microphone needs a secure page.** `http://localhost:3000` counts as secure. Opening the app from another device by LAN IP (`http://192.168.x.x:3000`) disables voice — use HTTPS or `localhost`. Typing always works.

### Without Docker

Any static file server works. With Node 18+ (no dependencies needed to run):

```bash
npm start            # http://localhost:3000
```

or `python3 -m http.server 3000`.

---

## What it does

| You say (or type) | What happens |
|---|---|
| `Ramesh ko 500 udhaar` / `रमेश को 500 उधार` | Adds ₹500 credit to Ramesh, speaks the new balance |
| `Ramesh ko do kilo chini aur tel, 180 rupaye` | Credit ₹180 with items *chini, tel* |
| `Ramesh ne 300 jama kiye` | Records a ₹300 payment |
| `Ramesh ka kitna baaki` | Speaks and shows Ramesh's balance |
| `Ramesh ko reminder bhej do` | Drafts a WhatsApp reminder (one tap to send from your own WhatsApp) |
| `Aaj ka hisaab` | Today's udhaar, jama and net |
| `add 80 credit to Sunil` / `Sunil paid 100` / `how much does Sita owe` | The same actions in English |

Safety built in:

- **Direction is never guessed.** `ko` = credit, `ne` = payment, `udhaar`/`jama` win. `Ramesh 500 diye` is refused, not guessed.
- **Same name, different people.** Two customers called Ramesh → the app asks which one. A note (*mistri*, *chhota*) tells them apart: `Ramesh mistri ko 200`.
- **New customer?** The app asks before creating one.
- **Manual by default:** nothing is saved without your Yes until you choose another mode.
- **More money than is owed** is checked first (“Sita only owes ₹320”), so an advance is never created by accident.
- **Undo** the last entry in one tap, from the saved sheet or the customer's page. The same turn can never be saved twice.
- Indian numbers: `dedh sau` 150, `dhai sau` 250, `ek hazaar paanch sau` 1500, `१८०`, `180 nahi 280` → 280.
- Search, a page per customer with history and WhatsApp reminder, a Today page, export/import backup.

## Screens, themes and languages

- **Phone:** bottom bar with a raised microphone; a listening view; results and questions rise as sheets.
- **Laptop:** side menu, mic and typing on the left, customers on the right.
- **Settings → Appearance:** Royal Indigo, Emerald or Gold, each in light or dark; **Auto** follows the device.
- **Settings → Language:** **हिन्दी** (every line shows English underneath, the default) or plain **English**. The choice also sets the speech language and spoken replies. Hinglish *speech* is understood in both. Bengali, Marathi, Gujarati, Punjabi, Odia and Assamese are listed as *coming soon*.
- All icons are original; no icon or font files are downloaded from anywhere.

## How entries save

**Settings → How entries save:**

| Mode | Behaviour |
|---|---|
| **Manual** (default) | Every entry waits for **Yes** — tap it, or say “हाँ” / “नहीं”. |
| **Semi-automatic** | Clear entries save; large credits (₹1,000+) and AI-only readings wait. |
| **Automatic** | Tap the mic once; it stops when you pause and saves what is clear. When it asks something it listens by itself, after it has finished speaking. |

In every mode it asks when the name, amount or direction is unclear, for a new customer, and when a payment is larger than the balance.

## Reports and sorting

- **Reports** tab: Today, 7 days, This month or All; entries by day, newest, oldest or largest.
- **Send** a period report, the dues list, a customer statement or a reminder on **WhatsApp** or **Telegram**. The app opens the message already typed; **you press Send** — nothing is sent automatically.
- **Settings → Report sharing:** save your own WhatsApp number to open reports in your own chat.
- Customers sort by dues, recent activity, name or most entries.
- Say or type “इस महीने का हिसाब”, “कुल कितना बाकी है” or “रिपोर्ट व्हाट्सएप पर भेजो”.

## How it understands you

Two readers check each other:

1. **Built-in rules** — always on, no key, works offline. They know Hindi and Hinglish kirana phrasing (*udhaar, jama, चढ़ा दो, घटा दो, ले गया, मिले*, number words, corrections).
2. **AI understanding** — optional, with your own key. It reads free speech in any phrasing.

| Situation | What the app does |
|---|---|
| Both agree | Saves (₹1,000+ credits still need Confirm) |
| Only the AI understood | Shows the entry, waits for **Confirm** |
| They disagree on direction or amount | **Asks** which is right |
| Something is missing (who / how much / which way) | **Asks only that** — tap, type or say it |
| Refusal, condition, question ("मत लिखना", "अगर…", "क्या…") | Saves nothing |

Every card shows **Heard: “…”**, so you can see what the app received.

### Measured on messy test sentences (2026-11-29)

`npm run eval` runs `tests/eval/cases.json` (50 sentences used while building) and `EVAL_SET=holdout npm run eval` runs 20 held back until the build was done.

| | Correct at once | Correct after one tap | Asked / refused | Wrong entry saved |
|---|---|---|---|---|
| Rules only, held-out, first run (plus 1 wrong balance reply) | 11/20 | – | 6 | **2** (then fixed) |
| Rules + Groq `gpt-oss-120b`, held-out, first run | 15/20 | 4 | 1 | 0 |
| Rules + Gemini `3.5-flash-lite`, held-out, first run | 15/20 | 4 | 1 | 0 |
| Rules only, 50 tuned sentences (current) | 42/50 | – | 8 | 0 |
| Rules + Groq, 50 tuned sentences (current) | 44/50 | 5 | 1 | 0 |
| Rules only, held-out (current, no longer unseen) | 15/20 | – | 4 | 0 |

These are typed sentences, written by the developers, on a small set; model answers vary between runs. They are not a measure of accuracy in a real shop.

---

## Voice engines and your own API key (optional)

Open **Settings → Voice and AI** and choose:

- **Free** — browser voice and built-in rules. No key.
- **Smart** — pick Groq, Gemini or OpenAI, paste one key and press **Test key**; listening and understanding both switch on.
- **Custom** — choose the speech engine and the AI separately.

| Engine | Key | Notes |
|---|---|---|
| **Browser voice** (default) | none | Chrome/Edge speech recognition. Needs internet. |
| **Groq Whisper** (`whisper-large-v3`) | Groq key (`gsk_…`) | Recommended for noisy shops. Free tier. |
| **Gemini (audio)** | Google AI Studio key (`AIza…` or `AQ.…`) | Free tier. In our noisy test it also picked up background voices. |
| **OpenAI (transcribe)** | OpenAI key (`sk-…`) | Paid. |

**AI understanding** (Groq, Gemini or OpenAI): after a successful **Test key** it turns on automatically (you can switch it off). If the chosen provider is busy or over its free limit, your other saved key is tried; if none answers, the built-in rules are used. The AI never writes to the ledger by itself.

- Paste a key, press **Test key** — the app checks the key and that the model exists on it.
- No key set for the chosen engine → the app says **“key not set”** and uses browser voice.
- Cloud engines also give voice input in browsers without built-in speech recognition (e.g. Firefox).

**Where keys live:** only in this browser's local storage on this device. The app calls the provider directly from the browser. Keys are never in this repository, the Docker image, a `.env` file or any server of ours — there is no server of ours.

Details and how to add another provider: [docs/voice-providers.md](docs/voice-providers.md).

---

## Browser support

| Browser | Voice (browser engine) | Voice (own key) | Spoken replies | Ledger |
|---|---|---|---|---|
| Chrome / Edge (Android, desktop) | ✅ primary target | ✅ | ✅ when a Hindi voice is installed | ✅ |
| Safari (iOS / macOS) | best effort | ✅ | ✅ | ✅ |
| Firefox | ❌ → type, or use own key | ✅ | ✅ | ✅ |

Install on Android: Chrome menu → **Add to Home screen**. The app opens full-screen and works offline (typing and the ledger; browser voice needs a network).

---

## Privacy and data

- The ledger is stored **only on this device** (IndexedDB, with a localStorage fallback). Clearing browser data deletes it — use **Settings → Export backup** regularly.
- Browser voice: Chrome's speech service processes the audio. Cloud engine: audio goes only to the provider you chose. Bol Khata stores no audio.
- The backup file is readable JSON with names and amounts; the app warns before saving it.

---

## Develop and test

```bash
npm install          # dev tools only (puppeteer-core for browser tests)
npm test             # 82 unit tests: numbers, understanding, languages, reports, identity, ledger
npm run test:e2e     # 26 tests in real Chrome (mocked providers, fake microphone)
npm run check        # delivery files, secret scan, code size
npm run eval         # live understanding test; needs keys in .env (see .env.example)
```

Browser tests find Chrome automatically; otherwise set `CHROME_PATH`.

CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs all tests, `docker compose up` with a title check on port 3000, an amd64 + arm64 image build, and publishes the image to GHCR on `main`.

Project layout and design: [docs/architecture.md](docs/architecture.md). Plans and specs: [openspec/](openspec/). History: [CHANGELOG.md](CHANGELOG.md).

---

## Known limits (prototype)

- Data lives on one device; no sync or multi-user yet. Export/import is the restore path.
- Browser voice needs a network and Chrome/Edge; accuracy varies — the saved sheet, spoken read-back and undo bound the damage.
- Spoken replies need a Hindi (or English) voice installed on the device; without one the app stays silent.
- Only entries can be undone, and only the latest one.
- Not built yet: editing names/notes/phone numbers on the customer page, sample-data mode, sending the daily summary to WhatsApp, multi-tab locking. See `openspec/changes/bol-khata-mvp/tasks.md`.
