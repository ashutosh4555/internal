# Proposal

## Why

Trying the redesign, the shopkeeper asked for proper Hindi with English underneath instead of Hinglish screen text, for control over how much the app saves on its own, for reports they can send, for sorting, and for fewer button presses. A plain question about the day's total was also refused.

## What Changes

- Hindi screen text with English sub-lines (default) or plain English.
- Manual (default), Semi-automatic and Automatic saving; spoken answers; tap-to-talk with follow-up listening in Automatic.
- Reports by period, sharing to WhatsApp or Telegram, customer sorting.
- Whole-shop spoken questions; English words written in Devanagari.

## Capabilities

### New Capabilities

- `saving-modes`: how entries are confirmed and how questions are answered by voice.
- `reports-and-sharing`: periods, sorting and share messages.

### Modified Capabilities

- `interface-and-appearance` (from `redesign-ui`): language choices change; the Today screen becomes Reports.

## Impact

New `lib/report.js`, `lib/intent/answers.js`; changes in `app/`, `lib/i18n.js` and settings. No change to the stored ledger. Sharing only opens WhatsApp or Telegram links; there is no server and no automatic sending.
