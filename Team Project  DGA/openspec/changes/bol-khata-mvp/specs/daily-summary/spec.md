# Spec Delta

## Purpose

Gives the shopkeeper a spoken and on-screen answer to "how did today go", separating money lent today from money collected today and the net difference.

## ADDED Requirements

### Requirement: Today's three figures

The system SHALL compute and show three figures for the current day: Total Udhaar (credit issued today), Total Jama (payments received today), and Net Pending (total udhaar minus total jama).

#### Scenario: Day with both credit and payments
- **WHEN** today's entries include 1200 rupees of credit and 500 rupees of payments
- **THEN** the summary shows Total Udhaar 1200, Total Jama 500 and Net Pending 700

#### Scenario: Day with only credit
- **WHEN** today's entries include credit but no payments
- **THEN** Total Jama shows zero and Net Pending equals Total Udhaar

#### Scenario: Negative net day
- **WHEN** today's payments exceed today's credit
- **THEN** Net Pending is shown as a negative amount, presented as money collected in excess of credit issued today rather than as an error

#### Scenario: No entries today
- **WHEN** no transactions were recorded today
- **THEN** all three figures show zero and the summary states that nothing was recorded today

### Requirement: Summary is spoken

The system SHALL speak the daily summary from the command's Devanagari spoken reply, filling its tokens from today's computed totals.

#### Scenario: Spoken summary
- **WHEN** the shopkeeper asks for today's hisaab
- **THEN** a short spoken reply states today's total udhaar, total jama and net pending in that order

#### Scenario: Figures come from the ledger
- **WHEN** the summary reply is rendered
- **THEN** `{udhaar}`, `{jama}` and `{net}` are filled from the totals computed on the device, so the spoken figures always match the screen

#### Scenario: Speech unavailable
- **WHEN** speech synthesis is unavailable
- **THEN** the same summary remains fully readable on screen

### Requirement: Send today's hisaab to own WhatsApp

The system SHALL offer a one-tap action that opens WhatsApp with today's three figures pre-filled as a message, so the shopkeeper keeps an off-device record of the day.

#### Scenario: Sending the summary
- **WHEN** the shopkeeper taps the send action on the summary
- **THEN** WhatsApp opens with a message containing today's date, total udhaar, total jama and net pending, and the shopkeeper chooses the recipient

#### Scenario: Summary send changes nothing
- **WHEN** the summary message is generated
- **THEN** no balance, transaction or daily total is modified and no undo target is created

#### Scenario: Copy fallback
- **WHEN** WhatsApp cannot be opened on the device
- **THEN** the same message is offered as copyable text

#### Scenario: Empty day message
- **WHEN** the summary is sent on a day with no entries
- **THEN** the message says there were no entries today instead of three bare zeroes

### Requirement: Day boundary follows the device

The system SHALL assign each transaction to a day using the device's local calendar day.

#### Scenario: Entry before midnight
- **WHEN** a transaction is recorded at 23:50 local time
- **THEN** it counts toward that day's totals

#### Scenario: Entry after midnight
- **WHEN** a transaction is recorded at 00:10 local time the next day
- **THEN** it counts toward the new day and is excluded from the previous day's summary

#### Scenario: Undo affects the summary
- **WHEN** a transaction recorded today is undone
- **THEN** today's summary figures are recalculated without it

### Requirement: Undo does not cross into another day's figures

The system SHALL limit Undo Last Entry to the most recent transaction regardless of when it happened, and SHALL reflect the reversal in the correct day's totals.

#### Scenario: Undo of yesterday's latest entry
- **WHEN** the most recent transaction was recorded yesterday and is undone today
- **THEN** yesterday's totals change accordingly and today's figures do not change

### Requirement: Summary reflects collections, not debt

The system SHALL keep the daily summary separate from the overall outstanding total shown in the top bar.

#### Scenario: Old debt not in today's udhaar
- **WHEN** a customer still owes money from previous days
- **THEN** today's Total Udhaar includes only credit issued today, while the top-bar Total Pending Udhaar still includes all outstanding balances

#### Scenario: Payment against old debt
- **WHEN** a payment received today settles a debt from last week
- **THEN** it counts in today's Total Jama and reduces the top-bar total pending udhaar

### Requirement: Summary on request only

The system SHALL produce the daily summary when the shopkeeper asks for it and SHALL NOT show it automatically on app open.

#### Scenario: App start
- **WHEN** the app is opened
- **THEN** the ledger list is shown and no summary is displayed or spoken

#### Scenario: Summary dismissed
- **WHEN** the shopkeeper closes the summary
- **THEN** the ledger list returns with unchanged balances and totals
