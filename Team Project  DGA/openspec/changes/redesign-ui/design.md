# Design

## Decisions

1. **Hash routing.** `#today`, `#customer/<id>`, `#settings/<page>`: the phone back gesture works and no server rules are needed.
2. **One sheet for every outcome.** Decision sheets (held, clarify, ask) cannot be dismissed by tapping outside. Sheets float above the bar so the mic stays usable for spoken answers.
3. **Listening view ignores pointer events** so releasing the held mic underneath still reaches it.
4. **No inline styles** because the production CSP forbids them; themes are attribute selectors on `<html>`.
5. **Smart mode applies only once a key exists**, and a rejected key is deselected.
6. **English at render time.** The strict command contract is unchanged; English templates are chosen when rendering.

## Risks

- Translations and English sentence coverage are developer-written and not reviewed by native speakers or tested with real shop speech.
- Voice quality in each language depends on the device.
