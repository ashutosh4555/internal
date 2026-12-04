# Device checks

Things automated tests cannot prove. Run before recording the demo and before submitting; record results in the table.

## Setup

- Laptop: `docker compose up`, open `http://localhost:3000` in Chrome.
- Phone: the microphone needs HTTPS. Use a deployed HTTPS link, or Chrome remote debugging port-forwarding (`chrome://inspect` → Port forwarding `3000 → localhost:3000`, then open `http://localhost:3000` on the phone).

## Checklist

| # | Check | Expected |
|---|---|---|
| 1 | First open | Main screen, ₹0, no errors, mic enabled |
| 2 | Hold mic, say “Ramesh ko 500 udhaar” | Interim words while speaking; “Naya customer — save karein?” |
| 3 | Tap Create | Green card ₹500, Hindi voice says the balance |
| 4 | “Ramesh ne 200 jama kiye” | Balance ₹300 spoken |
| 5 | “Ramesh ka kitna baaki” | ₹300, card opens |
| 6 | Tap Undo | Back to ₹500 |
| 7 | “Ramesh ko 1500 udhaar” | Held; nothing saved until Confirm |
| 8 | “Ramesh ko reminder bhej do” | WhatsApp link with message |
| 9 | “Aaj ka hisaab” | Udhaar / jama / net |
| 10 | Quick tap on the mic | Nothing happens (no error) |
| 11 | Lock the screen while holding | Nothing saved |
| 12 | Deny microphone permission | Notice explains; typing works |
| 13 | Settings → Groq, no key | “key not set”, browser voice used |
| 14 | Settings → Groq key → Test key | “Key works.” |
| 15 | Hold mic with Groq | Text appears after release, same flow |
| 16 | AI fallback on, say a free sentence | “AI” card, waits for Confirm |
| 17 | Airplane mode, type an entry | Saved; total updates |
| 18 | Reload | Data still there |
| 19 | Add to Home screen | Opens full-screen with the icon |
| 20 | System font size 200% | Nothing clipped, buttons usable |
| 21 | Export, clear site data, Import | Every balance restored |
| 22 | Settings → Appearance: each colour, Light, Dark, Auto | Applies at once; readable in daylight |
| 23 | Settings → Bhasha → English, say “Sunil paid 100” | Understood; reply spoken in English |
| 24 | Hold the mic on the phone | Listening view appears; releasing saves |
| 25 | Payment larger than the balance | Asks before saving |
| 26 | Manual mode: say an entry, then say “हाँ” | Saved only after Yes |
| 27 | Automatic mode: tap once, speak, answer a question by voice | No second tap needed; the app never hears itself |
| 28 | Reports → Send report → WhatsApp | WhatsApp opens with the message typed |
| 29 | Same with Telegram | Share screen opens with the message |

## Results

| Date | Device / browser | Engine | Passed | Notes |
|---|---|---|---|---|
| 2026-11-29 | Headless Chrome 158 (Linux), automated | browser + mocked Groq/Gemini | e2e 11/11 | Real-mic and Hindi-voice checks still to do on a phone |
| | | | | |

## Open questions to record

- Which script does Android Chrome return for `hi-IN`: Devanagari, Latin or mixed? (Both are supported.)
- Is a Hindi `speechSynthesis` voice installed by default on the test phone?
