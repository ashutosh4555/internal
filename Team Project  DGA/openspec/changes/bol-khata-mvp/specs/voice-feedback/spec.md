# Spec Delta

## Purpose

Confirms every spoken ledger action out loud in Hindi, so a shopkeeper who is looking at a customer rather than the screen still knows what was recorded.

## ADDED Requirements

### Requirement: Speak every outcome

The system SHALL speak the command's Devanagari `spoken_reply` after every processed utterance, whether it succeeded, needs clarification, or failed.

#### Scenario: Successful credit
- **WHEN** a credit is applied for Ramesh of 180 rupees
- **THEN** the system speaks a confirmation naming Ramesh, the amount, and his new outstanding balance

#### Scenario: Payment applied
- **WHEN** a payment is applied
- **THEN** the system speaks the amount received and the remaining baaki for that customer

#### Scenario: Balance query
- **WHEN** the shopkeeper asks how much a customer owes
- **THEN** the system speaks the outstanding amount for that customer

#### Scenario: Failed turn
- **WHEN** a turn fails or needs a repeat
- **THEN** the system speaks a short instruction asking the shopkeeper to say it again clearly, without reading out technical error text

### Requirement: Spoken values come from the ledger

The system SHALL fill reply tokens from stored data, speaking Devanagari number words, and SHALL state an advance correctly rather than reading it as a debt.

#### Scenario: Amount and balance tokens
- **WHEN** a spoken reply contains `{amount}` or `{balance}`
- **THEN** each is replaced with Devanagari number words before speaking, and the displayed reply uses the same value in digits

#### Scenario: Summary tokens
- **WHEN** a summary reply contains `{udhaar}`, `{jama}` or `{net}`
- **THEN** each is filled from today's computed totals in the ledger and never from a template default

#### Scenario: Advance balance
- **WHEN** a payment leaves the customer with an advance
- **THEN** the spoken reply states that the amount is an advance with the customer, not a remaining debt

#### Scenario: Large numbers
- **WHEN** an amount reaches thousands or lakhs
- **THEN** it is spoken as a natural Hindi amount rather than digit by digit

### Requirement: Hindi voice selection

The system SHALL use the browser speech synthesis API with a Hindi (hi-IN) voice when one is available on the device.

#### Scenario: Hindi voice found
- **WHEN** the device exposes at least one hi-IN voice
- **THEN** the system selects that voice for all spoken replies

#### Scenario: Only Hindi-family voice available
- **WHEN** no exact hi-IN voice exists but an Indian-language Hindi variant is available
- **THEN** the system prefers that variant over a non-Hindi default

#### Scenario: Toggle does not change the spoken language
- **WHEN** the shopkeeper switches the interface language between Hindi and Hinglish
- **THEN** the spoken reply remains Hindi in both modes, because only Hindi voices are used

#### Scenario: Devanagari input required
- **WHEN** a reply containing Latin-script Hinglish is supplied to a Hindi voice
- **THEN** it is not spoken, because the system speaks only `spoken_reply` and never transliterates on the client

### Requirement: No blocking on speech

The system SHALL treat speech as an enhancement and SHALL apply, display and complete the ledger change whether or not speech succeeds.

#### Scenario: Speech unavailable
- **WHEN** speech synthesis is missing, muted, or fails to start
- **THEN** the ledger change still completes and the same reply is shown as on-screen text

#### Scenario: No Hindi voice
- **WHEN** no Hindi-capable voice exists
- **THEN** the system does not speak in an unrelated language and instead shows the reply text only

#### Scenario: User muted device
- **WHEN** the device volume is zero or output is muted
- **THEN** no error is raised and the confirmation card remains visible

### Requirement: New reply interrupts the old one

The system SHALL stop any in-progress speech when a new reply is produced or when the shopkeeper starts a new listening session.

#### Scenario: Rapid consecutive turns
- **WHEN** a second reply is produced before the first finishes speaking
- **THEN** the first is cancelled and only the newest reply is heard

#### Scenario: Listening starts mid-reply
- **WHEN** the shopkeeper holds the microphone button while a reply is speaking
- **THEN** speech stops immediately so the microphone is not competing with the speaker

### Requirement: One announcement per applied turn

The system SHALL speak at most once for each turn that changes the ledger, even if the same turn result is applied twice.

#### Scenario: Duplicate application
- **WHEN** the same resolved turn is applied twice in quick succession
- **THEN** the ledger changes once and the confirmation is spoken once

#### Scenario: Clarification is spoken once
- **WHEN** a turn needs clarification
- **THEN** the question is spoken once and choosing a candidate does not repeat the same question

### Requirement: Speech respects autoplay restrictions

The system SHALL start speech from a user gesture context and SHALL NOT depend on unprompted background playback.

#### Scenario: Reply after gesture-initiated turn
- **WHEN** a reply follows a release of the microphone button or a tap on a card
- **THEN** speech begins without requiring an additional play action

#### Scenario: Speech blocked by browser
- **WHEN** the browser suppresses speech because no gesture preceded it
- **THEN** the system shows the reply text with a tap-to-hear control and does not retry in a loop
