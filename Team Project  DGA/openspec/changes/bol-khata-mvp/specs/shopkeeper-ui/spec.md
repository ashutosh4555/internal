# Spec Delta

## Purpose

Presents the shopkeeper's ledger as a thumb-friendly phone screen: one glanceable total, a searchable list of who owes what, and one giant button for speaking.

## ADDED Requirements

### Requirement: Mobile-first layout

The system SHALL render a single-column, mobile-first interface with three regions: a top bar, a scrollable ledger list, and a fixed microphone control at the bottom.

#### Scenario: Phone portrait viewport
- **WHEN** the app is opened on a phone-sized portrait screen
- **THEN** the top bar, list and microphone control are all visible without horizontal scrolling

#### Scenario: Wide viewport
- **WHEN** the app is opened on a tablet or desktop screen
- **THEN** the ledger remains readable in a constrained column and the microphone control stays reachable

#### Scenario: Content behind the microphone control
- **WHEN** the ledger list is scrolled to its end
- **THEN** the last customer card is fully visible and not covered by the fixed microphone control

### Requirement: Touch targets and legibility

The system SHALL use high-contrast text and interactive targets of at least 48 by 48 CSS pixels.

#### Scenario: Tappable controls
- **WHEN** any button, card, chip or toggle is rendered
- **THEN** its tappable area is at least 48 pixels in both dimensions

#### Scenario: Outdoor legibility
- **WHEN** the interface is displayed in bright light
- **THEN** text uses a contrast ratio of at least 4.5:1 against its background for body text

#### Scenario: Large text setting
- **WHEN** the device font size is increased
- **THEN** text scales and remains readable without clipping, and the layout does not overlap

### Requirement: Overlays manage focus

The system SHALL move focus into any overlay it opens and return focus when the overlay closes.

#### Scenario: Clarification or gate opens
- **WHEN** a clarification panel, confirmation gate or summary sheet opens
- **THEN** focus moves to its first actionable control and the content behind it is not reachable by tabbing

#### Scenario: Overlay closes
- **WHEN** the overlay is dismissed or completed
- **THEN** focus returns to the hold-to-speak control

#### Scenario: Keyboard operation
- **WHEN** the shopkeeper uses a keyboard or switch device
- **THEN** every action in the overlay can be reached and activated without a pointer

### Requirement: Top bar contents

The system SHALL show the app title, a Hindi/Hinglish language toggle, and a live Total Pending Udhaar counter in the top bar.

#### Scenario: Pending total always visible
- **WHEN** the shopkeeper scrolls the customer list
- **THEN** the Total Pending Udhaar counter remains visible with the current value

#### Scenario: Language toggle
- **WHEN** the shopkeeper toggles the language
- **THEN** labels, buttons, empty states and reply text switch to the chosen language, and the choice is remembered for the next visit

#### Scenario: Display script follows the toggle
- **WHEN** the language is Hindi
- **THEN** reply text on screen is shown in Devanagari, and when the language is Hinglish the same reply is shown from the Latin reply string

#### Scenario: Empty ledger total
- **WHEN** no customers exist
- **THEN** the counter shows zero rupees rather than a blank or an error

### Requirement: Customer balance cards

The system SHALL list customers as cards showing name, any note, current balance, and payment status, ordered so that customers who owe money appear before settled ones.

#### Scenario: Outstanding customer card
- **WHEN** a customer owes money
- **THEN** the card shows the amount owed with a visual treatment that distinguishes it from a settled customer

#### Scenario: Note shown on the card
- **WHEN** a customer has a recorded note
- **THEN** the note is shown beside the name so two customers with the same name are distinguishable at a glance

#### Scenario: Settled customer card
- **WHEN** a customer's balance is zero
- **THEN** the card shows a settled state rather than a rupee amount owed

#### Scenario: Advance customer card
- **WHEN** a customer's balance is negative
- **THEN** the card shows the advance clearly and does not present it as a debt

#### Scenario: No customers
- **WHEN** the ledger is empty
- **THEN** the list shows a short instruction, two example sentences such as "Ramesh ko do kilo chini udhaar, 180 rupaye", and the hold-to-speak control

### Requirement: Customer identity is editable on the card

The system SHALL let the shopkeeper rename a customer, and delete a customer who has no transactions, from the expanded card using the same inline editing as the note and phone fields.

#### Scenario: Renaming
- **WHEN** the shopkeeper edits the name on an expanded card
- **THEN** the new name is saved in place, and the card, search and later matching all use it

#### Scenario: Delete offered only when empty
- **WHEN** a customer has no transactions
- **THEN** the card offers a delete action, and a customer with history does not

#### Scenario: Delete asks first
- **WHEN** the shopkeeper taps delete
- **THEN** a confirmation names the customer, and cancelling leaves the record untouched

### Requirement: Search customers

The system SHALL let the shopkeeper filter the customer list by typed name, including partial and case-insensitive matches.

#### Scenario: Partial match
- **WHEN** the shopkeeper types part of a customer name or note
- **THEN** the list narrows to customers whose name or note contains that text

#### Scenario: No match
- **WHEN** the typed text matches no customer
- **THEN** the list states that no customer matched and offers manual creation of that name

#### Scenario: Clear search
- **WHEN** the search field is cleared
- **THEN** the full ordered list returns

### Requirement: Expandable transaction history

The system SHALL let the shopkeeper expand a customer card to see that customer's transaction history and collapse it again.

#### Scenario: Expanding a card
- **WHEN** the shopkeeper taps a customer card
- **THEN** the card expands in place and shows each transaction with kind, amount, timestamp and stored items

#### Scenario: Collapsing a card
- **WHEN** the shopkeeper taps the expanded card again
- **THEN** it collapses and the list returns to its previous scroll position

#### Scenario: Multiple cards expanded
- **WHEN** the shopkeeper expands a second card
- **THEN** both may be open and the list keeps each card's content independent

### Requirement: Green confirmation card

The system SHALL show a green confirmation card after every applied ledger change, naming the customer, the action and the resulting balance.

#### Scenario: Credit confirmed visually
- **WHEN** a credit is applied
- **THEN** a green card appears stating the customer, the amount and the new outstanding total, and remains until the next turn or dismissal

#### Scenario: Confirmation is announced to assistive technology
- **WHEN** the confirmation card appears
- **THEN** it is exposed as a status announcement so a screen reader announces it without focus moving

#### Scenario: Amount is the most prominent element
- **WHEN** the confirmation card is shown
- **THEN** the amount is the largest text on the card and the undo action sits on the card itself

### Requirement: Unusual amount hint

The system SHALL show the customer's usual entry size on the confirmation card when the applied amount is more than three times the median of their last ten credit entries, without blocking the change.

#### Scenario: Amount far above the customer's norm
- **WHEN** a credit of 280 rupees is applied to a customer whose recent credit entries have a median of 90 rupees
- **THEN** the confirmation card shows the typical amount alongside the applied amount and keeps the undo action immediately available

#### Scenario: Ordinary amount
- **WHEN** the applied amount is within three times the customer's median credit entry
- **THEN** no comparison hint is shown

#### Scenario: Customer with little history
- **WHEN** the customer has fewer than three prior credit entries
- **THEN** no comparison hint is shown, because there is no reliable norm

#### Scenario: Payments do not set the norm
- **WHEN** the customer's history contains large payments as well as small credits
- **THEN** only credit entries contribute to the median used for the hint

### Requirement: High-value credit confirmation

The system SHALL hold a credit entry of 1,000 rupees or more and require an explicit confirmation before it is written to the ledger.

#### Scenario: Large credit is held
- **WHEN** a parsed credit is 1,000 rupees or more
- **THEN** nothing is saved, the amount and customer are shown on a large confirmation control, and the same is spoken aloud

#### Scenario: Confirmed large credit
- **WHEN** the shopkeeper taps the confirm action on a held credit
- **THEN** the entry is applied once, the normal green card appears, and the undo action is offered

#### Scenario: Cancelled large credit
- **WHEN** the shopkeeper cancels or leaves the confirmation
- **THEN** nothing is saved and the ledger is unchanged

#### Scenario: Large payment is not held
- **WHEN** a payment of any size is parsed
- **THEN** it is applied immediately without a confirmation step, because the cash itself is the check

#### Scenario: Choosing a customer confirms a large amount
- **WHEN** a held credit of 1,000 rupees or more also needs clarification between two customers
- **THEN** choosing a candidate card applies the amount without a second confirmation step, because the choice is itself the confirmation

#### Scenario: Held credit superseded by a mutating turn
- **WHEN** another credit or payment is parsed while a large credit is awaiting confirmation
- **THEN** the held credit is discarded unapplied, the shopkeeper is told aloud that it was not saved, and the new turn is handled normally

### Requirement: Pending turns survive read-only requests

The system SHALL keep a held confirmation or an open clarification when a later utterance only asks a question, and SHALL NOT require the shopkeeper to repeat a mutating entry.

#### Scenario: Balance question while a credit is held
- **WHEN** the shopkeeper asks for a balance while a large credit awaits confirmation
- **THEN** the balance is shown and spoken, and the held credit is still waiting with its original amount

#### Scenario: Summary while a clarification is open
- **WHEN** the shopkeeper asks for today's hisaab while two matching customer cards are shown
- **THEN** the summary is shown and the clarification panel remains open with the same candidates

#### Scenario: Confirm after a question
- **WHEN** the shopkeeper confirms the held credit after asking a question
- **THEN** the original amount is applied once to the original customer

### Requirement: Yellow retry banner

The system SHALL show a yellow retry banner whenever an utterance produced no ledger change because it was missing an amount, garbled, or failed.

#### Scenario: Missing amount
- **WHEN** a turn is rejected because no amount was heard
- **THEN** the banner states that nothing was saved and asks for the amount, with a retry action

#### Scenario: Garbled transcript
- **WHEN** a turn is rejected because the transcript was unclear
- **THEN** the banner states that nothing was saved and asks the shopkeeper to repeat clearly, with a retry action

#### Scenario: Banner clears
- **WHEN** a subsequent turn succeeds
- **THEN** the yellow banner is removed and replaced by the confirmation card

#### Scenario: Retry reopens listening
- **WHEN** the shopkeeper taps the retry action after a voice turn failed
- **THEN** the control returns to its idle listening state so the sentence can be spoken again

#### Scenario: Retry after a typed sentence
- **WHEN** the failed turn came from typed entry
- **THEN** the retry action restores that sentence in the text field for editing rather than discarding it

### Requirement: Clarification cards

The system SHALL display each matching customer for an ambiguous name as a choosable card showing the note, balance and last activity, and SHALL not apply the spoken command until one is chosen.

#### Scenario: Two matching cards
- **WHEN** an ambiguous name matches two customers
- **THEN** each is shown as a separate choosable card with its note, balance and last transaction day, and a question asks which one is meant

#### Scenario: Choosing a customer
- **WHEN** the shopkeeper taps one of the clarification cards
- **THEN** the pending command is applied to that customer and the normal confirmation appears

#### Scenario: Dismissing clarification
- **WHEN** the shopkeeper dismisses the clarification
- **THEN** nothing is saved and the list returns to its normal state

#### Scenario: New customer offered
- **WHEN** the spoken name matches no existing customer on a mutating intent
- **THEN** the panel offers a single card to create that customer, and nothing is saved until it is tapped

### Requirement: A balance answer points at the customer

The system SHALL bring the customer whose balance was asked about into view and mark it, so the number on screen matches the number that was spoken.

#### Scenario: Balance query for a listed customer
- **WHEN** a `check_balance` command is applied
- **THEN** that customer's card is highlighted and scrolled into view, and the card is expanded to show the recent entries behind the balance

#### Scenario: Customer hidden by search
- **WHEN** the customer is not visible because the list is filtered
- **THEN** the filter is cleared so the highlighted card can be seen

#### Scenario: Balance for a settled customer
- **WHEN** the queried customer has a zero balance
- **THEN** the card is highlighted and shown in its settled state rather than being skipped

### Requirement: Settle ambiguity with a note

The system SHALL let the shopkeeper add or change a customer's note from the clarification panel and from the customer card, so the same ambiguity is not asked again.

#### Scenario: Adding a note during clarification
- **WHEN** the shopkeeper types "mistri" on one of two same-named clarification cards
- **THEN** the note is saved on that customer and the pending command is applied to them

#### Scenario: Note prevents the next question
- **WHEN** a customer has the note "mistri" and the shopkeeper later says "Ramesh mistri"
- **THEN** that customer is chosen without a clarification panel

#### Scenario: Editing a note from the card
- **WHEN** the shopkeeper edits the note on an expanded customer card
- **THEN** the new note is saved immediately and shown on the card and in future clarification panels

#### Scenario: Empty note is allowed
- **WHEN** the shopkeeper clears a note
- **THEN** the customer keeps their name only and is still matched by it

### Requirement: Capture a customer's phone number

The system SHALL let the shopkeeper add or change a customer's phone number from the customer card and SHALL show it on the card once saved.

#### Scenario: Adding a number
- **WHEN** the shopkeeper taps the phone field on an expanded card and enters a number
- **THEN** the number is saved in canonical form and shown on the card

#### Scenario: No number yet
- **WHEN** a customer has no phone number
- **THEN** the card shows an add-number action rather than an empty gap

#### Scenario: Invalid entry
- **WHEN** the entered number cannot be a mobile number
- **THEN** the field states what is wrong and does not save the value, while the rest of the card remains usable

#### Scenario: Offer to add before a reminder
- **WHEN** a reminder is requested for a customer with no number
- **THEN** the reminder panel offers to add the number there, in addition to opening the contact picker

### Requirement: Undo banner

The system SHALL show an Undo Last Entry banner immediately after an applied change and SHALL remove it once undone, superseded, or expired.

#### Scenario: Undo offered
- **WHEN** a change is applied
- **THEN** an Undo Last Entry action is visible without scrolling

#### Scenario: Undo consumed
- **WHEN** the shopkeeper taps Undo Last Entry
- **THEN** the change is reversed, the banner disappears, and a short confirmation is shown and spoken

#### Scenario: Superseded undo
- **WHEN** another change is applied after the previous one
- **THEN** the Undo Last Entry action now targets the newest change only

### Requirement: Fixed hold-to-speak control

The system SHALL present a fixed, full-width-at-thumb microphone control at the bottom of the screen labelled to speak in both languages, with a visible pulse and interim transcript while held.

#### Scenario: Idle control
- **WHEN** no listening session is in progress
- **THEN** the control shows the label "Hold to Speak" together with its Hindi equivalent

#### Scenario: Active listening
- **WHEN** the shopkeeper holds the control
- **THEN** the control shows an animated pulse, changes colour, and displays the interim transcript as it arrives

#### Scenario: Processing state
- **WHEN** the press has been released and the transcript is being resolved
- **THEN** the control shows a processing indicator and does not accept a new press

### Requirement: Manual text fallback

The system SHALL provide a typed alternative that accepts the same sentences as speech, so the app remains usable without a working microphone.

#### Scenario: Typing an instruction
- **WHEN** the shopkeeper types an instruction and submits it
- **THEN** it is processed by the same intent pipeline and results in the same confirmation, clarification or retry behaviour

#### Scenario: Fallback discoverability
- **WHEN** microphone access is denied or unavailable
- **THEN** the typed alternative is offered directly in place of the microphone prompt

### Requirement: Speech capability notice

The system SHALL state plainly when voice input cannot work on this device or origin, and SHALL keep the typed alternative in the same place.

#### Scenario: Unsupported browser
- **WHEN** the browser exposes no speech recognition API
- **THEN** a persistent notice says voice input is unavailable in this browser and the typed field is shown beside it

#### Scenario: Insecure origin
- **WHEN** the page is served over plain HTTP from a non-localhost origin
- **THEN** the notice explains that the microphone needs HTTPS or localhost and the typed field remains usable

#### Scenario: Permission denied
- **WHEN** the shopkeeper denies microphone permission
- **THEN** the notice explains how to allow it, offers a retry action, and keeps the typed field visible

#### Scenario: Voice becomes available
- **WHEN** microphone permission is granted later in the session
- **THEN** the notice clears and the hold-to-speak control becomes active without a reload

### Requirement: First-run example ledger

The system SHALL offer to load a clearly labelled example ledger on an empty device so the interface can be explored without entering data.

#### Scenario: Empty ledger offers an example
- **WHEN** the ledger has no customers
- **THEN** the empty state offers "See an example" alongside speaking and typing

#### Scenario: Loading the example
- **WHEN** the shopkeeper taps "See an example"
- **THEN** three example customers with credits and a payment are added, each marked as example data

#### Scenario: Clearing the example
- **WHEN** the shopkeeper clears the example
- **THEN** only records marked as example data are removed and any real entries remain

#### Scenario: Real entries are never marked as example
- **WHEN** a real credit or payment is added after loading the example
- **THEN** that transaction and its customer are not marked as example data

### Requirement: Manual quick entry

The system SHALL let the shopkeeper add a credit or payment from a small typed form without using the sentence pipeline.

#### Scenario: Adding credit manually
- **WHEN** the shopkeeper opens the quick-entry form, enters a name and an amount, and chooses credit
- **THEN** the transaction is saved locally and the card and total update

#### Scenario: Adding payment manually
- **WHEN** the shopkeeper chooses payment in the quick-entry form
- **THEN** the amount reduces that customer's balance and the change is confirmed like a spoken payment

#### Scenario: Offline manual entry
- **WHEN** the device has no network connection
- **THEN** the quick-entry form still saves the entry and no network error is shown

#### Scenario: Bad amount
- **WHEN** the entered amount is empty, zero, or not a number
- **THEN** the form blocks submission and asks for a valid amount
