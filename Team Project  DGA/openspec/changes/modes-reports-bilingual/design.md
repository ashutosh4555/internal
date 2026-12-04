# Design

## Decisions

1. **Manual by default**, as the user asked: trust is earned before the app saves on its own.
2. **Automatic never guesses.** It removes confirmations, not questions: unclear name, amount or direction, new customers and payments beyond the balance still ask.
3. **Listen only after speaking.** Follow-up listening starts when speech synthesis reports the end (with a time limit), so the app cannot answer its own question. At most two automatic listens per question.
4. **Yes and No are short answers only**; a longer sentence is treated as a new entry.
5. **Bilingual labels are generated from one two-column table**, so a line cannot exist in one language only.
6. **Sharing is a link.** Sending messages without the user needs a business API and a server, which this app does not have.

## Risks

- Automatic mode saves AI-only readings without a tap; the spoken read-back and undo are the safeguards.
- Follow-up listening depends on the browser's microphone permission and speech events; not yet verified on a phone.
- Very long reports are shortened to fit a link.
