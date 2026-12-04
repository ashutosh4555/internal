# Proposal

## Why

Shopkeepers do not speak in fixed sentence shapes. Real use showed correct transcripts being rejected ("महेश का ₹50 घटा दो"). A word list alone cannot cover how people talk, and a dead-end "not saved" message makes voice unusable.

## What Changes

- When a user key is configured, an AI reads every utterance (not only failed ones) and the local rules cross-check it.
- Replace dead-end refusals with a single question for the missing piece, answerable by tap, text or voice.
- Extend rule vocabulary and block non-instructions (refusals, conditions, questions, wishes).
- Provider failover, new default models, an evaluation script with held-out sentences.
- **Changes an earlier rule:** `bol-khata-mvp` said direction is read only from the grammar. Direction may now also come from the AI, but then it is never saved without a tap, and disagreement is always asked.

## Capabilities

### New Capabilities

- `spoken-understanding`: reconciliation of rules and AI, questions for missing pieces, non-instruction handling.

### Modified Capabilities

- `voice-providers` (from `add-byok-voice`): "AI fallback is advisory" is superseded by this capability.
- `intent-engine` (from `bol-khata-mvp`): several former `error` outcomes now open a question.

## Impact

New `lib/intent/understand.js`; changes in `app/main.js`, `app/ui.js`, rules and providers. With a key, every sentence and the customer names go to that provider, adding roughly 0.4-1 s per turn in tests. Without a key nothing leaves the device through this change.
