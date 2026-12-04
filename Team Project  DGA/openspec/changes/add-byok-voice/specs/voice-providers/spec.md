# Spec Delta

## Purpose

Lets each user optionally bring their own speech or AI API key, choose the engine that turns their voice into text, and get help with sentences outside the built-in grammar — without making any key necessary and without weakening the ledger's safety rules.

## ADDED Requirements

### Requirement: Keyless default

The system SHALL start, show its main screen and accept voice through the browser recogniser with no API key configured anywhere.

#### Scenario: Fresh install
- **WHEN** the app is opened for the first time with no settings stored
- **THEN** the speech engine is the browser recogniser, the AI fallback is off, and no request is made to any third-party API

#### Scenario: Nothing written until changed
- **WHEN** the user has not changed any setting
- **THEN** no settings or key are written to storage

### Requirement: Engine selection

The system SHALL let the user choose the speech-to-text engine from the available providers in Settings and SHALL show which engine is active next to the microphone.

#### Scenario: Choosing a cloud engine with a key
- **WHEN** the user selects a cloud engine whose key is saved
- **THEN** the next hold-to-speak records audio and sends it to that provider, and the microphone label names that engine

#### Scenario: Cloud engine without a key
- **WHEN** the selected cloud engine has no key saved
- **THEN** the system uses the browser recogniser, shows a "key not set" notice naming the provider, and offers to open Settings

#### Scenario: Browser without built-in recognition
- **WHEN** the browser has no speech recogniser but can record audio and a cloud engine with a key is selected
- **THEN** voice input is available through the cloud engine

### Requirement: Keys stay on the device

The system SHALL store API keys only in the user's browser on that device and SHALL send a key only to the provider it belongs to.

#### Scenario: Key storage
- **WHEN** the user saves a key
- **THEN** the key is stored in the browser's local storage for this app and is not included in any file of the repository, the container image, an environment file or a ledger backup

#### Scenario: Key display
- **WHEN** a saved key is shown in Settings
- **THEN** it is masked by default and can be revealed with an explicit control

#### Scenario: Key removal
- **WHEN** the user removes a key
- **THEN** it is deleted from storage and the related engine falls back to the browser recogniser

#### Scenario: Network allow-list
- **WHEN** the app is served from the production container
- **THEN** the page may connect only to its own origin and the API origins of the registered providers

### Requirement: Key testing

The system SHALL let the user test a saved key against its provider and report the outcome in plain words.

#### Scenario: Valid key
- **WHEN** the user tests a key the provider accepts
- **THEN** the system reports that the key works and checks that the configured models are available to that key

#### Scenario: Configured model unavailable
- **WHEN** a configured model is not offered for the key and a suitable alternative is
- **THEN** the system switches to the alternative and says which model it chose

#### Scenario: Rejected key
- **WHEN** the provider rejects the key
- **THEN** the system says the key was rejected and suggests checking it, and nothing else changes

#### Scenario: Unlikely key format
- **WHEN** the entered key does not start with the provider's usual prefix
- **THEN** the system shows a soft warning but still saves the key

### Requirement: Cloud transcription

The system SHALL record audio only while the microphone is held (or during a single retry listen), send it once to the selected provider, and pass the returned text to the same resolver used for typed text.

#### Scenario: Successful cloud turn
- **WHEN** the user holds the microphone, speaks, and releases
- **THEN** the recording is sent with a vocabulary hint that includes the shop's customer names, and the returned text is resolved exactly like typed text

#### Scenario: Very short or silent recording
- **WHEN** the recording is too short to contain speech
- **THEN** nothing is sent and the "nothing heard" retry message is shown

#### Scenario: Audio not retained
- **WHEN** a cloud turn finishes, fails or is discarded
- **THEN** the audio is released from memory and is never written to storage

#### Scenario: Backgrounded during a cloud turn
- **WHEN** the page is hidden while recording or while waiting for the transcript
- **THEN** the turn is discarded and nothing is saved

### Requirement: Provider failures are explained

The system SHALL map every provider failure to a plain message and SHALL never save an entry from a failed turn.

#### Scenario: Failure kinds
- **WHEN** a provider call fails because of a rejected key, an exhausted quota, an unknown model, a bad request, a network problem, a timeout or a server error
- **THEN** the system shows the matching message naming the provider, offers retry, and for key or model problems offers to open Settings

### Requirement: AI fallback is advisory

The system SHALL consult an AI provider only when the user has enabled the fallback with a saved key, only for sentences the built-in grammar could not understand, and SHALL never save an AI-derived entry without an explicit Confirm.

#### Scenario: Unparsed sentence rescued
- **WHEN** the built-in grammar cannot determine the shape, direction, amount or customer of a sentence and the fallback is enabled
- **THEN** the AI's answer is converted into one sentence of the supported grammar and resolved by the same rules, including customer matching and amount limits

#### Scenario: AI-derived credit or payment
- **WHEN** the rescued sentence is a credit or a payment
- **THEN** it is shown with an "AI" label and the original words, and is saved only after the user taps Confirm

#### Scenario: Deliberate refusals are not overridden
- **WHEN** the built-in grammar refused a sentence because it named two customers, stated two directions, had a mismatched total or exceeded the amount ceiling
- **THEN** the AI is not consulted and the refusal stands

#### Scenario: AI unavailable or unsure
- **WHEN** the AI call fails, the device is offline, or the AI reports it is unsure
- **THEN** the original refusal message is shown and nothing is saved

### Requirement: Providers are pluggable

The system SHALL describe each provider with a common contract (identity, capabilities, key help, default models, and test, transcribe and intent operations) so that adding a provider requires no change to Settings or the voice pipeline.

#### Scenario: New provider listed
- **WHEN** a provider that offers speech-to-text is registered
- **THEN** it appears in the engine list, its key can be entered and tested, and it can transcribe through the same hold-to-speak gesture
