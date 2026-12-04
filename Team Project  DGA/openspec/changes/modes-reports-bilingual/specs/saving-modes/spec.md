# Spec Delta

## Purpose

Lets the shopkeeper decide how much the app saves on its own, and answer it by voice.

## ADDED Requirements

### Requirement: Three saving modes
The system SHALL offer Manual, Semi-automatic and Automatic saving, with Manual as the default.

#### Scenario: Manual
- **WHEN** an entry is understood in Manual mode
- **THEN** it is shown and saved only after the user says or taps Yes

#### Scenario: Automatic
- **WHEN** a clear entry is understood in Automatic mode
- **THEN** it is saved and read back without a tap

#### Scenario: Unclear in any mode
- **WHEN** the name, amount or direction is unclear, the customer is new, or a payment exceeds the balance
- **THEN** the system asks before saving

### Requirement: Answers by voice
The system SHALL accept a short yes or no, a listed name, an amount or a direction as the answer to an open card.

#### Scenario: Automatic follow-up
- **WHEN** a question is shown in Automatic mode
- **THEN** the system listens after it has finished speaking, without a tap, at most twice
