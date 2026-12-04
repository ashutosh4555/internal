# Spec Delta

## Purpose

A clear, good-looking interface that a shopkeeper can use one-handed, in the colour, brightness and language they choose.

## ADDED Requirements

### Requirement: Primary screens
The system SHALL offer a ledger screen, a today screen, a page per customer and settings, reachable from persistent navigation, with the hold-to-speak control available on all of them.

#### Scenario: Phone
- **WHEN** the app is shown on a narrow screen
- **THEN** navigation is a bottom bar with the microphone raised in the middle and no content is hidden beneath it

#### Scenario: Wide screen
- **WHEN** the app is shown on a wide screen
- **THEN** navigation is a side rail, the microphone and typing field are on the page, and result sheets do not cover the microphone

#### Scenario: Listening
- **WHEN** the shopkeeper holds the microphone
- **THEN** a full-screen view shows whether the app is ready to hear and the words heard so far, and releasing still submits

### Requirement: Appearance choice
The system SHALL let the user choose one of three colour themes and light, dark or automatic brightness, apply it immediately and remember it.

#### Scenario: Automatic
- **WHEN** automatic brightness is selected and the device setting changes
- **THEN** the app follows without a reload

### Requirement: Languages
The system SHALL support Hinglish, Hindi and English for screen text, speech recognition language, spoken replies and reminders, and SHALL mark other listed languages as not yet available.

#### Scenario: Switching to English
- **WHEN** the user selects English
- **THEN** labels, replies and reminders are in English and everyday English entries are understood

### Requirement: Names in any script stay distinct
The system SHALL NOT match a spoken or typed name to a customer merely because neither can be transliterated.

#### Scenario: Different names in another script
- **WHEN** a sentence names one person and only a different person exists in that script
- **THEN** nothing is saved to the existing customer

### Requirement: Payment beyond the balance
The system SHALL ask for confirmation before saving a payment larger than the amount the customer owes, showing the balance before and after.

#### Scenario: Nothing owed
- **WHEN** a payment is recorded for a customer who owes nothing
- **THEN** it is saved only after confirmation
