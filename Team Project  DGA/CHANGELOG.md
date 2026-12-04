# Changelog

All notable changes. Dates are local (IST).

## 2.1.0 — 2026-11-30

### Changed
- **Languages:** Hindi now shows English under every line and is the default; plain English is the other choice. Hinglish screen text was removed (Hinglish speech is still understood).
- **Manual is the default:** every entry waits for Yes. Semi-automatic is the previous behaviour.
- The Today tab became **Reports**.

### Added
- **Automatic** mode: tap once to talk, saves what is clear, listens for answers after it finishes speaking.
- Spoken or typed **yes / no** and names answer an open card.
- Reports by period with sorting; send reports, dues, statements and reminders on **WhatsApp or Telegram**; optional own WhatsApp number.
- Customer sorting: dues, recent, name, most entries.
- Whole-shop questions: “इस महीने का हिसाब”, “कुल कितना बाकी है”, “रिपोर्ट भेजो”.

### Fixed
- “आज का टोटल कितना बैलेंस हुआ” (English words in Hindi script) was refused.
- “ऐड”, “this” and “लिस्ट” could be saved as items or names.

## 2.0.0 — 2026-11-30

### Changed
- **New interface:** bottom bar with raised mic, full-screen listening view, bottom sheets, Today and Customer pages, two-column laptop layout, original icon set and app icon.
- Settings split into pages; voice, AI and keys became one **Free / Smart / Custom** choice. A rejected key no longer stays selected.
- A balance is always worded clearly (“₹155 advance, aapke paas jama”).
- Undo moved to the saved sheet and the customer page; no stale undo bar.

### Added
- **Appearance:** three colour themes, light, dark and Auto.
- **English** alongside Hinglish and Hindi: screen text, speech recognition language, spoken replies, reminders and everyday English entries.
- A payment larger than the balance is confirmed before saving.

### Fixed
- Names written in other Indian scripts could match the wrong customer (a Bengali “Sunil” was saved to “Ramesh”).
- Digits from other Indian scripts are now read as numbers.
- Chatter with no name or amount no longer says “amount missing”.

## 1.2.1 — 2026-11-29

### Fixed
- Pronouns and filler words ("मैं इसमें", "इनका", "चलो फिर", "Add") were offered as new customer names. They can no longer be names or items; a sentence naming nobody asks **who**.

### Added
- The new-customer card also lists existing customers, so a misheard name is one tap to correct.
- The line above the microphone shows whether AI understanding is on.

## 1.2.0 — 2026-11-29

### Changed
- **Understanding no longer depends on set phrases.** With a key, AI reads every sentence and the rules cross-check it; agreement saves, anything else is confirmed or asked.
- **Ask instead of reject.** Missing who / how much / which way becomes one question, answerable by tap, typing or voice.
- Defaults: Groq `whisper-large-v3` (turbo misheard amounts in noisy tests) and `openai/gpt-oss-120b`; Gemini `gemini-3.5-flash-lite`. The previous Llama and Gemini 2.5 defaults are no longer available.
- A working key switches AI understanding on; a busy provider fails over to the other saved key.

### Added
- More direction words: घटा / काट / कम कर / चुका (payment), चढ़ा / बढ़ा / ले गया (credit).
- `npm run eval` with tuned and held-out sentence sets.

### Fixed
- "सामान ले गया" and "Ramesh ne 500 liye" were read as payments.
- Questions, wishes, conditions and refusals ("क्या…", "चाहिए", "अगर", "मत") are no longer saved.
- Vague or misheard amounts ("सौ दो सौ", "1.500") are asked, not saved.
- A currency word could be taken as a customer name.
- Newer Google AI Studio keys (`AQ.…`) are recognised, and blocked from commits by `npm run check`.

## 1.1.2 — 2026-11-29

### Fixed
- **Wrong amounts saved**: "500 do" / "500 दो" was read as 502 (the verb "give" counted as the number 2); "₹1,500" was read as 501.
- "साढ़े पांच सौ" was read as 500 instead of 550; "sava do sau" and "paune do sau" now work.
- A pause while holding the mic ended the sentence early and submitted a fragment; a held button now listens until release.
- More everyday Hindi accepted: "से … मिले" (payment), "कितना उधार है" and "बकाया" (balance). A name with an amount but no direction now asks "udhaar ya jama?".
- Verb words such as "किए" / "kiye" are no longer saved as items.
- New-customer card showed the "which customer?" text.

### Added
- Every result card shows **Heard: “…”**, the words the app actually received.
- Voice start-up cue ("Mic chalu ho raha hai…" → "Ab boliye…"), release tail, and permission asked before the first hold (1.1.1).

## 1.1.0 — 2026-11-29

### Added
- **Bring-your-own-key voice**: Settings screen with speech engine choice (browser, Groq Whisper, Gemini, OpenAI), key entry, **Test key** with model check, and “key not set” fallback to browser voice.
- **AI fallback** (Gemini / Groq / OpenAI) for sentences outside the built-in grammar; results are re-checked by the rules and always held for Confirm.
- Provider registry (`lib/providers/`) so new services are one adapter.
- Microphone recorder with live level meter, silence stop and WAV conversion.
- Export / import backup from Settings.
- Installable PWA: manifest, icons, offline service worker.
- Docker delivery: `nginx:alpine` image, `docker compose up` on port 3000, health check, CSP and security headers, `.env.example`.
- CI: unit + Chrome tests, compose smoke test, amd64/arm64 build, GHCR publish.
- 40 unit tests and 11 browser tests; `npm run check` pre-submission check.
- Docs: README, architecture, voice providers, device checks.

### Fixed
- Devanagari sentences were always rejected (vowel signs stripped during normalisation).
- Two customers with the same name: entries went to whichever sorted first; now the app asks, and identity is the customer id end to end.
- `do sau pacchas` read as 200 (spelling variants added).
- A quick tap on the mic showed “nothing heard”; it is now ignored.
- “Try again” only focused the text box; it now listens again (or restores the typed sentence).
- Reminders were drafted for customers who owe nothing.
- Empty notice bar, hidden total label on phones, duplicated brand, wrong items label.

## 1.0.0 — 2026-11-29

- Initial buildless app generated in an OpenCode session: rule-based Hinglish resolver, IndexedDB ledger, browser speech recognition, Hindi speech replies, held large credits, clarification, undo, reminders, daily summary.
