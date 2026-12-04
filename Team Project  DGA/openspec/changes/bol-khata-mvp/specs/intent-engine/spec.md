# Spec Delta

## Purpose

Turns a short spoken Hinglish sentence about a shop ledger into one strict, machine-applicable command, and refuses to guess when the sentence cannot be applied safely.

## ADDED Requirements

### Requirement: Local turn resolution

The system SHALL resolve a transcript produced by voice or typed entry into a turn result containing the transcript, one command and any candidate customers, using only code running on the device.

#### Scenario: Spoken turn
- **WHEN** a voice capture produces a final transcript
- **THEN** the resolver returns a turn result whose command is valid and whose transcript is the recognised text

#### Scenario: Typed turn
- **WHEN** the shopkeeper submits a typed sentence
- **THEN** the resolver treats that sentence as the transcript and returns the same result shape as a spoken turn

#### Scenario: No network required
- **WHEN** the device is offline
- **THEN** resolution still completes for every supported utterance shape and no request leaves the device

### Requirement: Supported utterance grammar

The system SHALL resolve the documented Hinglish sentence shapes and SHALL treat anything outside them as an `error` rather than guessing.

#### Scenario: Credit sentence
- **WHEN** the transcript names one customer, an amount and a credit cue such as "udhaar", "ko … diye" or "baaki"
- **THEN** the command intent is `add_credit` with that customer and amount

#### Scenario: Payment sentence
- **WHEN** the transcript names one customer, an amount and a payment cue such as "jama", "ne … diye" or "wapas kiye"
- **THEN** the command intent is `record_payment` with that customer and amount

#### Scenario: Balance sentence
- **WHEN** the transcript asks for a balance with a customer name and a cue such as "kitna baaki" or "hisaab"
- **THEN** the command intent is `check_balance` with that customer and no amount

#### Scenario: Reminder sentence
- **WHEN** the transcript asks to remind a named customer, with or without an amount
- **THEN** the command intent is `send_reminder` with that customer and no ledger mutation

#### Scenario: Summary sentence
- **WHEN** the transcript asks for today's total with cues such as "aaj ka hisaab" or "kitna udhaar hua"
- **THEN** the command intent is `daily_summary` and no customer is required

#### Scenario: Outside the grammar
- **WHEN** the transcript contains no recognised ledger cue
- **THEN** the command intent is `error`, the reply asks the shopkeeper to repeat using a ledger phrase, and no ledger data changes

### Requirement: Strict command schema

The system SHALL produce exactly one command object with the fields `intent`, `customer_name`, `items`, `amount`, `spoken_reply` and `display_reply`, and no additional fields.

#### Scenario: Schema conformance
- **WHEN** any command is returned
- **THEN** `intent` is one of `add_credit`, `record_payment`, `check_balance`, `send_reminder`, `daily_summary`, `clarify` or `error`

#### Scenario: Absent values are explicit
- **WHEN** a field does not apply to the chosen intent, for example `amount` on a balance check
- **THEN** the field is present with an explicit empty value rather than omitted

#### Scenario: Resolver cannot fail silently
- **WHEN** resolution throws an unexpected error
- **THEN** the resolver returns an `error` command with a generic message and never a partial or malformed command

### Requirement: Templated replies for both scripts

The system SHALL return two reply templates, `spoken_reply` in Devanagari and `display_reply` in Latin script, and SHALL express every data-dependent value as a token that the ledger fills.

#### Scenario: Devanagari spoken reply
- **WHEN** a command is produced
- **THEN** `spoken_reply` contains Devanagari text that a hi-IN voice can read correctly, with no Latin-script words other than names

#### Scenario: Latin display reply
- **WHEN** a command is produced
- **THEN** `display_reply` contains Latin-script Hinglish suitable for display and contains no Devanagari

#### Scenario: Amounts are tokens, not numbers
- **WHEN** either reply refers to a currency amount
- **THEN** it contains a token instead of a number, so the ledger remains the only source of balances and totals

#### Scenario: Credit and payment tokens
- **WHEN** the intent is `add_credit` or `record_payment`
- **THEN** both replies contain `{amount}` and `{balance}`

#### Scenario: Balance query token
- **WHEN** the intent is `check_balance`
- **THEN** both replies contain `{balance}`

#### Scenario: Reminder token is optional
- **WHEN** the intent is `send_reminder`
- **THEN** a reply may contain `{balance}`, and the reminder card composes its own message from the stored balance regardless

#### Scenario: Summary tokens
- **WHEN** the intent is `daily_summary`
- **THEN** both replies contain `{udhaar}`, `{jama}` and `{net}`

#### Scenario: Clarification and error replies carry no tokens
- **WHEN** the intent is `clarify` or `error`
- **THEN** neither reply contains a data token

#### Scenario: Unknown or missing token
- **WHEN** a reply contains a token outside the supported set, or omits a token its intent requires
- **THEN** the turn is rejected as invalid and the resolver returns an `error` command instead

#### Scenario: Replies agree in meaning
- **WHEN** both replies describe the same outcome
- **THEN** they state the same customer, amount and outcome, differing only in script and phrasing

### Requirement: Spoken Indian number normalization

The system SHALL convert spoken Indian quantity and currency words into integers before producing the command, in both Latin and Devanagari forms.

#### Scenario: Common Indian number words
- **WHEN** the transcript contains "dedh sau", "dhai sau" or "paanch sau"
- **THEN** the parsed amount is 150, 250 or 500 rupees respectively

#### Scenario: Devanagari number words
- **WHEN** the transcript contains the Devanagari forms such as "डेढ़ सौ", "ढाई सौ" or "पाँच सौ"
- **THEN** the parsed amount is 150, 250 or 500 rupees respectively

#### Scenario: Larger expressions
- **WHEN** the transcript contains a compound amount such as "ek hazaar paanch sau" or "do sau pacchas"
- **THEN** the parsed amount is 1500 or 250 respectively

#### Scenario: Devanagari digits
- **WHEN** the transcript contains Devanagari digits such as "१८०"
- **THEN** they are converted to Arabic digits before arithmetic and the amount is 180

#### Scenario: Unambiguous numeral
- **WHEN** the transcript contains a plain numeral such as "180 rupaye"
- **THEN** the parsed amount is 180 and it is not altered by normalization

### Requirement: Mid-sentence self-correction

The system SHALL apply the shopkeeper's own correction when a later amount in the same sentence replaces an earlier one.

#### Scenario: Corrected amount
- **WHEN** the transcript says "180 nahi 280 likho"
- **THEN** the single command uses 280 and the entry is created only once

#### Scenario: Correction by restatement
- **WHEN** the transcript states an amount and later restates a different amount for the same customer and item
- **THEN** the last stated amount wins and no intermediate entry is created

### Requirement: Resolver receives the customer roster

The system SHALL match the spoken name against every existing customer's name and note, using the roster held in the local ledger.

#### Scenario: Roster supplied
- **WHEN** a turn is resolved
- **THEN** matching considers each customer's name and note, including notes used to tell same-named customers apart

#### Scenario: Empty ledger
- **WHEN** no customers exist yet
- **THEN** no name can be treated as ambiguous and a mutating turn asks whether to create the customer

### Requirement: Ambiguous customer requires clarification

The system SHALL return `clarify` rather than choosing between customers whose name or note matches the spoken name.

#### Scenario: Two customers share a name
- **WHEN** the spoken name matches more than one existing customer and no distinguishing detail is spoken
- **THEN** the command intent is `clarify`, the ledger is not modified, and the spoken reply asks which customer is meant

#### Scenario: Note resolves the name
- **WHEN** the spoken phrase includes the customer's recorded note, such as "Ramesh mistri"
- **THEN** the command targets that one customer and no clarification is asked

#### Scenario: Clarification needs no amount
- **WHEN** an ambiguous name is clarified by the shopkeeper on a second utterance
- **THEN** the clarification question asks only about identity and does not require the shopkeeper to repeat the amount

#### Scenario: Name and note collide
- **WHEN** the spoken phrase is "Ramesh mistri", one customer is named "Ramesh Mistri", and another is named "Ramesh" with the note "mistri"
- **THEN** both are returned as candidates and the turn is `clarify` rather than choosing either

### Requirement: Unknown customer on a mutating intent

The system SHALL require explicit creation before a credit or payment is recorded against a name that matches no existing customer.

#### Scenario: New customer spoken
- **WHEN** a credit entry names a customer who does not exist in the ledger
- **THEN** the command is `clarify` and the spoken reply asks whether to create that customer, and nothing is saved until the shopkeeper confirms

#### Scenario: Confirmed creation
- **WHEN** the shopkeeper confirms creating the new customer
- **THEN** the customer is created and the original credit amount is applied to them in a single action

### Requirement: Unknown customer on a read-only intent

The system SHALL return an `error` naming the missing customer when a balance or reminder request refers to someone not in the ledger.

#### Scenario: Balance for an unknown name
- **WHEN** the shopkeeper asks how much an unknown person owes
- **THEN** the command is `error`, nothing is saved, and the spoken reply says no such customer is in the ledger

#### Scenario: Reminder for an unknown name
- **WHEN** a reminder is requested for a name that matches no customer
- **THEN** the command is `error` and no message is generated

#### Scenario: Creation is offered separately
- **WHEN** the shopkeeper wants to add the unknown person after a failed balance query
- **THEN** creation is a separate explicit action and not implied by the failed question

### Requirement: Missing customer name prevents mutation

The system SHALL NOT apply a credit or payment that does not name a customer it can identify.

#### Scenario: No name spoken
- **WHEN** the shopkeeper says "udhaar likh do" without a name
- **THEN** the command is `error`, nothing is saved, and the spoken reply asks whose name the entry should go under

#### Scenario: Only a pointing word
- **WHEN** the sentence uses only a word such as "isko" with no name
- **THEN** the command is `error` rather than applying the entry to an arbitrary customer

#### Scenario: Unintelligible name
- **WHEN** a name is spoken but cannot be transcribed into anything usable
- **THEN** the command is `error` and nothing is saved

### Requirement: Ambiguous direction is never guessed

The system SHALL treat an utterance whose direction is unclear as a failed turn rather than assuming credit or payment.

#### Scenario: Postposition decides direction
- **WHEN** the sentence puts `ko` before the customer with a giving verb, as in "Ramesh ko paanch sau diye"
- **THEN** the command is `add_credit`, because the shop gave to the customer

#### Scenario: Customer as the giver
- **WHEN** the sentence puts `ne` after the customer with a giving verb, as in "Ramesh ne paanch sau diye"
- **THEN** the command is `record_payment`, because the customer gave cash

#### Scenario: No marker at all
- **WHEN** the sentence names the customer and a giving verb with neither `ko` nor `ne`, as in "Ramesh paanch sau diye"
- **THEN** the command is `error`, nothing is saved, and the spoken reply asks them to say "udhaar" or "jama"

#### Scenario: Direction stated
- **WHEN** the sentence contains an explicit word such as "udhaar" or "jama"
- **THEN** the matching intent is used without asking

#### Scenario: Two directions in one sentence
- **WHEN** one utterance describes both a credit and a payment
- **THEN** the command is `error` asking for one entry at a time, rather than splitting it silently

### Requirement: Multiple amounts in one sentence

The system SHALL combine the amounts of a single multi-item sentence into one total.

#### Scenario: Separate line prices
- **WHEN** the shopkeeper says "chini 180 aur tel 120 udhaar"
- **THEN** the command amount is 300, both items are listed, and the spoken total is read back for checking

#### Scenario: Items with a single total
- **WHEN** the sentence lists items and then states one total
- **THEN** that total is used and the items are kept as spoken

#### Scenario: Conflicting totals
- **WHEN** the sentence gives line prices and a different explicit total that does not match their sum
- **THEN** the command is `error` and the shopkeeper is asked to confirm one amount

#### Scenario: Two customers in one sentence
- **WHEN** one utterance names two different customers with an amount for each, such as "Ramesh ko 180 aur Sunil ko 120 udhaar"
- **THEN** the command is `error` asking for one customer per entry, and the amounts are never summed onto a single customer

### Requirement: Amount guards

The system SHALL reject amounts that cannot be a real ledger entry.

#### Scenario: Amount missing
- **WHEN** a credit or payment sentence names a customer but contains no amount or a non-numeric amount
- **THEN** the command is `error`, nothing is saved, and the spoken reply asks for the amount

#### Scenario: Zero or negative amount
- **WHEN** the parsed amount is zero or negative
- **THEN** the command is `error` and nothing is saved

#### Scenario: Above the sanity ceiling
- **WHEN** the parsed amount exceeds ten lakh rupees
- **THEN** the command is `error` and nothing is saved

#### Scenario: Fractional amount
- **WHEN** the parsed amount contains paise
- **THEN** it is rounded to the nearest whole rupee before the command is produced

### Requirement: Unusable transcript prevents mutation

The system SHALL treat an empty, garbled or out-of-domain transcript as a failed turn.

#### Scenario: Noisy or empty transcript
- **WHEN** the transcript contains no meaningful words or the resolver cannot identify an intent
- **THEN** the command is `error`, nothing is saved, and the spoken reply asks the shopkeeper to repeat clearly

#### Scenario: Out-of-domain speech
- **WHEN** the transcript is unrelated to shop credit, payments, balances, reminders or summaries
- **THEN** the command is `error` and no ledger data is changed

### Requirement: No customer data leaves the device

The system SHALL keep customer names, notes, balances and transactions on the device during resolution.

#### Scenario: Local-only payload
- **WHEN** a turn is resolved
- **THEN** no request carrying customer names, notes, balances or transcripts is made by the app

#### Scenario: No keys required
- **WHEN** the app is started with no environment file
- **THEN** resolution works exactly as it does with one, because no provider credential is used

### Requirement: Deterministic resolution

The system SHALL produce the same command for the same transcript and the same ledger state.

#### Scenario: Repeat the same sentence
- **WHEN** the same transcript is resolved twice against unchanged ledger data
- **THEN** both turns produce identical commands, so a retry cannot silently change an amount or a customer
