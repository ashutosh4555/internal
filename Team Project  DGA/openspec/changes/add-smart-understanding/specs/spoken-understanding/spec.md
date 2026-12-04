# Spec Delta

## Purpose

Understands how a shopkeeper actually speaks, saves only what is clear, and asks about the rest.

## ADDED Requirements

### Requirement: Agreement before saving
When AI understanding is configured, the system SHALL save without confirmation only if the built-in rules and the AI give the same intent, amount and customer.

#### Scenario: Both agree
- **WHEN** both read the same credit or payment for an existing customer
- **THEN** it is saved, subject to the large-credit confirmation

#### Scenario: Only the AI understood
- **WHEN** the rules cannot read the sentence and the AI can
- **THEN** the proposed entry is shown with the heard words and saved only after a tap

#### Scenario: Disagreement
- **WHEN** the two differ on direction or amount, or the AI is unsure about an entry the rules read
- **THEN** the system asks for the disputed piece and saves nothing until answered

### Requirement: Ask for what is missing
The system SHALL turn a partly understood entry into one question at a time instead of rejecting it.

#### Scenario: Direction unclear
- **WHEN** the customer and amount are known but not whether money was given or received
- **THEN** two choices, credit given and money received, are offered with their effect on the balance

#### Scenario: Spoken answer
- **WHEN** a short utterance answers the open question and completes the entry
- **THEN** the entry is shown for one confirming tap

#### Scenario: Nothing recognisable
- **WHEN** neither a customer nor an amount can be found
- **THEN** a retry message is shown and no question is asked

#### Scenario: Wrong name
- **WHEN** the question shows a misheard customer name
- **THEN** the user can clear it and choose or type another

### Requirement: Non-instructions are not saved
The system SHALL NOT save from rules alone a sentence that refuses, sets a condition, asks a question, guesses or expresses a wish.

#### Scenario: Refusal
- **WHEN** the sentence says not to write the entry
- **THEN** nothing is saved

### Requirement: Works without a key or network
The system SHALL keep understanding and asking questions using the rules when no AI answers.

#### Scenario: Provider busy
- **WHEN** the chosen provider fails or is over its limit
- **THEN** another provider with a saved key is tried, and otherwise the rules are used and the user is told
