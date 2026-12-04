# Design

## Decisions

1. **Cross-check, do not replace.** In evaluation each model made some wrong readings and the rules made different ones. Requiring agreement to auto-save removed all wrong saves on both test sets at the cost of an occasional tap.
2. **Names from heard words.** One model garbled Devanagari names ("महेश" → "तेश"). Customers are matched from the transcript; the AI name counts only if the words support it.
3. **One question at a time.** A draft holds what is known; the card asks who, then amount, then direction. A tap that completes it saves (everything was visible); a voice answer that completes it is held for Confirm.
4. **Hard guards stay local.** Two customers, mismatched totals and the ceiling skip the AI.
5. **Defaults chosen by measurement.** `whisper-large-v3` over turbo (turbo misheard "डेढ़ सौ" as "1.500"). Intent models compared with `npm run eval`.
6. **Failover.** 6 s limit per call, then the next saved key, then rules.

## Risks

- Free-tier rate limits (observed during testing) → failover, then rules.
- Rules and AI could agree on the same mistake → confirmation card, spoken read-back and undo remain.
- Test sets are small, typed and developer-written; noise tests used synthetic speech. Real-shop accuracy is unmeasured.
