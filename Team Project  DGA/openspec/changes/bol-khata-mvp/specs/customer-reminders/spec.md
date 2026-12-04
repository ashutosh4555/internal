# Spec Delta

## Purpose

Helps the shopkeeper actually collect the udhaar by turning a customer's balance into a ready-to-send WhatsApp message in the customer's own language.

## ADDED Requirements

### Requirement: Generate a reminder message

The system SHALL generate a short Hindi or Hinglish payment reminder that names the customer and states the amount currently owed.

#### Scenario: Reminder for an outstanding customer
- **WHEN** the shopkeeper asks to send a reminder to a customer who owes 480 rupees
- **THEN** the generated message greets the customer by name, asks them to clear 480 rupees, and stays short enough to read on a phone notification

#### Scenario: Reminder uses the net balance
- **WHEN** the customer has both credit and payment transactions
- **THEN** the message states the net outstanding amount rather than any single transaction

#### Scenario: Message follows the language toggle
- **WHEN** the interface language is set to Hinglish or Hindi
- **THEN** the generated message uses the corresponding register

#### Scenario: Reminder for an unknown name
- **WHEN** a reminder is requested for a name that matches no customer
- **THEN** no message is generated and the system says that customer is not in the ledger

### Requirement: One-tap WhatsApp handoff

The system SHALL present the reminder as a WhatsApp deep link that opens WhatsApp with the message pre-filled, and SHALL NOT send the message itself.

#### Scenario: Opening WhatsApp
- **WHEN** the shopkeeper taps the reminder action
- **THEN** the WhatsApp deep link opens with the generated text already in the message field and the shopkeeper still in control of sending

#### Scenario: Known phone number
- **WHEN** the customer record has a valid phone number
- **THEN** the deep link targets that number so the shopkeeper lands in the right conversation

#### Scenario: Ten-digit number
- **WHEN** the stored number is a ten-digit Indian mobile number
- **THEN** the link uses it with the `91` country code, and never a bare ten-digit number

#### Scenario: Number with a country code
- **WHEN** the stored number already carries `91` or a leading `+`
- **THEN** it is used once, without duplicating the prefix

#### Scenario: Unusable number
- **WHEN** the stored number is too short, too long, or not numeric
- **THEN** it is treated as no number, the contact picker is used, and the shopkeeper is told to check the saved number

#### Scenario: Unknown phone number
- **WHEN** the customer record has no phone number
- **THEN** the link opens WhatsApp's contact picker with the message pre-filled, and the shopkeeper is told they must choose the contact

#### Scenario: WhatsApp not installed
- **WHEN** the deep link cannot be opened on the device
- **THEN** the system shows the reminder text with a copy action so it can be pasted anywhere

### Requirement: Handoff reuses the same WhatsApp mechanism

The system SHALL use one WhatsApp link builder for customer reminders and for the shopkeeper's own daily summary message.

#### Scenario: Summary sent through the same builder
- **WHEN** the daily summary is sent to the shopkeeper's own WhatsApp
- **THEN** it uses the same deep-link construction, without a target customer or customer balance

#### Scenario: Builder handles a missing number
- **WHEN** a message is built without a phone number
- **THEN** the link opens WhatsApp's contact picker with the text pre-filled and no send occurs from the app

### Requirement: Nothing owed means no reminder

The system SHALL NOT produce a dunning reminder for a customer whose balance is zero or an advance.

#### Scenario: Settled customer
- **WHEN** a reminder is requested for a settled customer
- **THEN** no reminder message is generated and a short spoken and visible notice says there is nothing pending

#### Scenario: Advance customer
- **WHEN** a reminder is requested for a customer with an advance balance
- **THEN** no reminder message is generated and the notice states the shopkeeper owes that customer instead

### Requirement: Reminder recorded without changing the balance

The system SHALL NOT modify any balance, transaction, or ledger total when a reminder is generated or sent.

#### Scenario: Balance unchanged after reminder
- **WHEN** a reminder is generated for a customer owing 480 rupees
- **THEN** the balance remains 480 and no transaction is added

#### Scenario: Undo unaffected
- **WHEN** a reminder is generated
- **THEN** the previous Undo Last Entry target, if any, remains the same entry

### Requirement: Reminder for an ambiguous name

The system SHALL require clarification before generating a reminder when the spoken name matches more than one customer.

#### Scenario: Two customers named Ramesh
- **WHEN** a reminder is requested for a name matching two customers
- **THEN** the system asks which customer is meant and shows the matching cards with balances before any message is generated

#### Scenario: Reminder after clarification
- **WHEN** the shopkeeper chooses one of the matching customers
- **THEN** the reminder is generated for that customer's balance only

### Requirement: Reminder content is not stored permanently

The system SHALL keep the generated reminder only for the current viewing and SHALL NOT add it to the customer's transaction history.

#### Scenario: Reminder text not in history
- **WHEN** a reminder is generated and sent
- **THEN** the customer's transaction list is unchanged and no message content is written to the ledger

#### Scenario: Reminder regenerated
- **WHEN** the shopkeeper requests a reminder for the same customer again later
- **THEN** a fresh message is generated from the current balance rather than reusing the earlier text
