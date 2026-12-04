# Proposal

## Why

The first interface was functional but cramped: a large fixed bar covered the ledger, settings were one long form that users did not complete, and there was one look and two languages. First impressions matter for the submission, and shopkeepers asked for clearer wording and an English option.

## What Changes

- Redesign the interface around a bottom bar with a raised microphone, a listening view, bottom sheets, and Today and Customer pages; side rail and two columns on wide screens.
- Add appearance settings: three colour themes, light, dark and automatic.
- Add English next to Hinglish and Hindi; list further languages as coming soon.
- Replace separate engine, AI and key sections with Free / Smart / Custom.
- Confirm a payment that exceeds the amount owed.
- Never match customers through empty name keys (other scripts).

## Capabilities

### New Capabilities

- `interface-and-appearance`: screens, themes, languages and the payment check.

### Modified Capabilities

- `shopkeeper-ui` (from `bol-khata-mvp`): the top bar, language toggle, inline card expansion and persistent undo bar are replaced by the screens in this change.
- `voice-providers` (from `add-byok-voice`): Settings presentation changes; engine behaviour does not.

## Impact

Rewrites of `index.html`, `styles/`, `app/ui.js`, `app/settings-ui.js`, `app/main.js`; new `app/icons.js`, `app/appearance.js`, `lib/speech/phrases.js`. No change to the stored ledger format. South Indian languages and Urdu are out of scope by product decision.
