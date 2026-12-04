# Spec Delta

## Purpose

Captures a shopkeeper's spoken ledger entry through the browser's speech recogniser and delivers a usable transcript to the intent resolver, with visible listening state and a recoverable path when capture is unavailable.

## ADDED Requirements

### Requirement: Hold-to-speak gesture

The system SHALL start speech recognition only while the shopkeeper physically holds the microphone button, and SHALL stop listening when the press is released.

#### Scenario: Listening while held
- **WHEN** the shopkeeper presses and holds the microphone button
- **THEN** the system requests microphone access if needed, starts the recogniser, and shows an active listening state with a moving pulse or level indicator

#### Scenario: Release submits the utterance
- **WHEN** the shopkeeper releases the microphone button after speaking
- **THEN** the system stops the recogniser and submits the final transcript to the intent resolver without requiring a second confirmation tap

#### Scenario: Accidental tap is discarded
- **WHEN** the press is released less than approximately 300 ms after it began
- **THEN** the system stops the recogniser, performs no ledger change, and returns the button to idle without showing an error

### Requirement: Interim transcript feedback

The system SHALL display the recogniser's interim transcript while the shopkeeper is still speaking, so they can see that words are being heard.

#### Scenario: Words appear while speaking
- **WHEN** the recogniser reports interim results during a held press
- **THEN** the screen shows the latest interim transcript in a live region without submitting it

#### Scenario: Final transcript replaces interim text
- **WHEN** the recogniser reports a final result
- **THEN** the interim text is replaced by the final transcript and that transcript is the only text submitted

### Requirement: Single active turn

The system SHALL allow at most one recognition session at a time and SHALL ignore additional presses while a turn is listening or being resolved.

#### Scenario: Press during resolution
- **WHEN** the shopkeeper presses the microphone button while a previous transcript is still being resolved or applied
- **THEN** the system does not start a second recognition session and keeps showing the in-progress state

#### Scenario: Maximum utterance length
- **WHEN** a recognition session reaches the maximum utterance length of 45 seconds
- **THEN** the system stops listening and submits the transcript captured so far

### Requirement: Microphone permission handling

The system SHALL handle an unavailable, denied or revoked microphone without leaving the app unusable.

#### Scenario: Permission denied
- **WHEN** the shopkeeper denies microphone permission
- **THEN** the system shows a plain-language explanation with a retry action and reveals the typed-entry fallback

#### Scenario: Permission revoked mid-session
- **WHEN** microphone access fails after listening has started
- **THEN** the system stops listening, submits nothing, performs no ledger change, and shows the retry banner

### Requirement: Recogniser availability

The system SHALL detect whether the browser exposes a speech recogniser and whether the page is a secure context before offering voice input.

#### Scenario: Unsupported browser
- **WHEN** the browser exposes no speech recognition API
- **THEN** the system disables the hold-to-speak control, states that voice input is unavailable in this browser, and keeps typed entry available

#### Scenario: Insecure context
- **WHEN** the page is served over plain HTTP from a non-localhost origin
- **THEN** the system disables voice input and explains that the microphone requires HTTPS or localhost

### Requirement: Recognition failure

The system SHALL treat an empty, failed or aborted recognition session as a turn that changed nothing.

#### Scenario: No speech detected
- **WHEN** the recogniser ends without producing a transcript
- **THEN** the system shows a yellow retry message, says nothing was saved, and leaves the ledger untouched

#### Scenario: Recogniser error
- **WHEN** the recogniser reports an error such as `network` or `audio-capture`
- **THEN** the system stops listening, maps it to a plain-language message, and offers a retry

### Requirement: Typed fallback

The system SHALL offer a typed entry that produces the same resolved turn as a spoken one.

#### Scenario: Typed sentence
- **WHEN** the shopkeeper submits a typed Hinglish sentence instead of speaking
- **THEN** the system resolves it through the same intent pipeline and shows the same confirmation, clarification or error states

#### Scenario: Empty typed sentence
- **WHEN** the typed field is empty or whitespace only
- **THEN** the system submits nothing and keeps the field focused

### Requirement: No audio retention

The system SHALL NOT record, store, transmit or replay the shopkeeper's audio; only the recognised transcript may be processed.

#### Scenario: Audio is not retained
- **WHEN** a voice turn completes or fails
- **THEN** no audio blob is written to storage or sent over the network by the app, and no resend-audio action is offered

### Requirement: Capture lasts without blocking the ledger

The system SHALL keep previously loaded customer balances and history readable while listening or resolving.

#### Scenario: Browsing while listening
- **WHEN** the shopkeeper scrolls or opens a customer card during listening or resolution
- **THEN** the ledger remains interactive and shows current stored balances

#### Scenario: App backgrounded
- **WHEN** the app is backgrounded or the screen locks during listening
- **THEN** the system stops listening, discards the partial transcript, and returns to idle without saving anything
