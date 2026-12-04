# Spec Delta

## Purpose

Owns the shopkeeper's credit ledger — every customer, every credit given, every payment received — as durable on-device data that stays correct offline and can be reversed in one tap.

## ADDED Requirements

### Requirement: Customer records

The system SHALL maintain one customer record per distinct customer, holding a display name, an optional distinguishing note, an optional phone number, a current balance, and an ordered transaction history.

#### Scenario: Customer created from a confirmed entry
- **WHEN** the shopkeeper confirms creation of a new customer during a credit entry
- **THEN** a customer record is created with that name, the confirmed amount as its first transaction, and a balance equal to that amount

#### Scenario: Duplicate name accepted deliberately
- **WHEN** the shopkeeper confirms the second of two customers with the same name
- **THEN** both records are kept as separate customers with separate balances

#### Scenario: Customer with no transactions yet
- **WHEN** a customer is created without an applied amount
- **THEN** the record exists with a zero balance and an empty history

### Requirement: Customer note is editable at any time

The system SHALL let the shopkeeper add, change or clear a customer's note after creation, and SHALL keep the note available for name matching and display.

#### Scenario: Note added later
- **WHEN** the shopkeeper adds the note "mistri" to an existing customer named Ramesh
- **THEN** the note is stored immediately and the balance and history are unchanged

#### Scenario: Note changed
- **WHEN** the shopkeeper replaces a note
- **THEN** only the newest note is kept and used for matching

#### Scenario: Note cleared
- **WHEN** the shopkeeper clears a note
- **THEN** the customer retains their name and no note, and remains addressable by name

#### Scenario: Notes are not unique
- **WHEN** two customers share the same note
- **THEN** both records are kept and neither note is treated as an identifier

### Requirement: Customer name is editable

The system SHALL let the shopkeeper correct a customer's name from the card without changing that customer's identity, transactions or balance.

#### Scenario: Renaming a customer
- **WHEN** the shopkeeper edits the name on an expanded card and saves it
- **THEN** the customer keeps the same id, transaction history and balance, and the new name is used for display, search and matching

#### Scenario: Rename collides with another name
- **WHEN** the new name equals another customer's name
- **THEN** both records are kept, and a later utterance matching both returns `clarify` so the notes can tell them apart

#### Scenario: Empty name refused
- **WHEN** the shopkeeper clears the name and tries to save
- **THEN** the save is refused, the previous name remains, and the card says a name is required

### Requirement: Empty customer can be removed

The system SHALL let the shopkeeper delete a customer that has no transactions, and SHALL refuse to delete a customer with history.

#### Scenario: Removing an accidental customer
- **WHEN** a customer with no transactions is deleted
- **THEN** the record is removed and the total pending udhaar is unchanged

#### Scenario: Customer with history
- **WHEN** deletion is attempted for a customer who has any transaction
- **THEN** the action is refused and the card explains that only a customer with no entries can be removed

### Requirement: Phone numbers are normalised

The system SHALL store a customer's phone number in one canonical Indian form and SHALL reject values that cannot be a mobile number.

#### Scenario: Ten-digit number entered
- **WHEN** the shopkeeper enters `9876543210`
- **THEN** the stored value becomes `919876543210`

#### Scenario: Prefixed number entered
- **WHEN** the shopkeeper enters `+91 98765 43210` or `919876543210`
- **THEN** it is stored once as `919876543210` with no duplicated prefix

#### Scenario: Spacing and dashes
- **WHEN** the entered number contains spaces, dashes or brackets
- **THEN** they are removed before validation

#### Scenario: Invalid number
- **WHEN** the entered value is shorter than ten digits, longer than the canonical form, or not numeric
- **THEN** the number is not saved and the shopkeeper is told to check it, while the rest of the customer record still saves

#### Scenario: Number cleared
- **WHEN** the shopkeeper clears a customer's number
- **THEN** the customer is kept without a number and reminders fall back to the contact picker

### Requirement: Credit increases the balance

The system SHALL add a credit entry when the applied intent is `add_credit`, increasing the customer's balance by the entry amount.

#### Scenario: Credit applied
- **WHEN** a credit command for 180 rupees is applied to a customer with a balance of 0
- **THEN** a credit transaction of 180 is appended and the customer balance becomes 180

#### Scenario: Credit on a customer who already owes
- **WHEN** a credit of 100 rupees is applied to a customer owing 700
- **THEN** the balance becomes 800 and both transactions remain in the history

#### Scenario: Line items are preserved
- **WHEN** a credit command names items such as two kilos of sugar
- **THEN** the items are stored with that transaction and shown in the customer's history

### Requirement: Payment reduces the balance

The system SHALL add a payment entry when the applied intent is `record_payment`, reducing the customer's balance by the entry amount.

#### Scenario: Part payment
- **WHEN** a payment of 500 rupees is applied to a customer owing 800
- **THEN** a payment transaction of 500 is appended and the balance becomes 300

#### Scenario: Full settlement
- **WHEN** a payment equals the outstanding balance
- **THEN** the balance becomes zero and the customer is shown as settled

#### Scenario: Payment larger than the balance
- **WHEN** a payment exceeds the outstanding balance
- **THEN** the balance becomes negative, the excess is shown as an advance to that customer, and the transaction is recorded as entered

#### Scenario: Payment for an unknown customer
- **WHEN** a payment arrives for a customer that does not exist
- **THEN** no transaction is created until the shopkeeper confirms creating that customer

### Requirement: Ledger totals

The system SHALL keep an up-to-date total pending udhaar equal to the sum of all positive customer balances, shown without requiring a reload.

#### Scenario: Total recalculated after a change
- **WHEN** any transaction is added or undone
- **THEN** the displayed total pending udhaar reflects the new sum immediately

#### Scenario: Advances do not reduce the total
- **WHEN** one customer has an advance balance
- **THEN** that advance does not reduce the total pending udhaar owed by other customers

### Requirement: Offline durability

The system SHALL store customers and transactions in the browser so they survive a reload, a reconnect, and a period with no network, using IndexedDB with a local-storage fallback.

#### Scenario: Reload retains data
- **WHEN** the app is closed and reopened on the same device and browser
- **THEN** all customers and transactions are present with the same balances

#### Scenario: Fully offline entry
- **WHEN** the device has no network connection and the shopkeeper speaks or types a credit sentence
- **THEN** the sentence is resolved and the transaction is stored locally with no error

#### Scenario: Primary storage unavailable
- **WHEN** IndexedDB cannot be opened or written
- **THEN** the system falls back to local storage and continues, and states plainly that storage is limited

#### Scenario: Storage exhausted
- **WHEN** a write fails because device storage is full
- **THEN** the system does not silently drop the entry, reports that the entry was not saved, and suggests freeing space

### Requirement: Ledger survives app updates

The system SHALL preserve stored customers and transactions across application releases that change the local storage shape.

#### Scenario: Data carried forward
- **WHEN** a new version of the app opens a ledger written by an older version
- **THEN** customers, notes, transactions and balances are migrated and remain readable

#### Scenario: Migration failure
- **WHEN** stored data cannot be migrated
- **THEN** the app does not delete or overwrite it, explains that an update could not read the ledger, and offers export of the raw data

#### Scenario: Newer data than the app
- **WHEN** the app opens data written by a newer version it does not understand
- **THEN** it refuses to write and says the app must be updated, rather than downgrading the data

### Requirement: One writer at a time

The system SHALL prevent two open tabs from silently overwriting each other's ledger changes.

#### Scenario: Second tab opens
- **WHEN** the ledger is already open in another tab
- **THEN** the second tab shows a read-only state explaining that the ledger is open elsewhere

#### Scenario: Tab closes
- **WHEN** the writing tab is closed
- **THEN** the remaining tab can take over writing without a reload losing data

#### Scenario: Change from another tab
- **WHEN** a transaction is written in the active tab
- **THEN** other open tabs refresh their view rather than continuing to show stale balances

### Requirement: Apply each turn at most once

The system SHALL apply the ledger effect of a single spoken turn exactly once, even if the same result is submitted twice.

#### Scenario: Duplicate submission
- **WHEN** the same command result is applied twice in quick succession
- **THEN** only one transaction exists and the balance moves once

#### Scenario: Retry after an ambiguous response
- **WHEN** a submission's outcome is unknown and the same turn is retried
- **THEN** the ledger does not double count the entry

### Requirement: Undo last entry

The system SHALL reverse the most recently applied ledger change as a single action, restoring prior balances and history, and SHALL offer that action immediately after each change.

#### Scenario: Undo a single credit
- **WHEN** the shopkeeper taps Undo Last Entry after a credit was added
- **THEN** that transaction is removed, the balance returns to its previous value, and the total pending udhaar is recalculated

#### Scenario: Undo is limited to one step
- **WHEN** the shopkeeper taps Undo again after an undo
- **THEN** nothing further is reversed and the control is no longer offered

#### Scenario: Undo after a creation
- **WHEN** the undone entry was the transaction that created a customer
- **THEN** the customer record is also removed and no orphaned customer remains

#### Scenario: Undo does not touch clarification or errors
- **WHEN** a turn required clarification or failed
- **THEN** no undo target is created because nothing was saved

### Requirement: Transaction ordering and timestamps

The system SHALL order each customer's history newest first and record each transaction's local timestamp and kind.

#### Scenario: Ordering after multiple entries
- **WHEN** three transactions are added to one customer
- **THEN** the history lists them newest first and each shows its kind, amount and time

#### Scenario: Undo of a non-latest entry is refused
- **WHEN** the shopkeeper wants to reverse an entry that is not the most recent
- **THEN** only the most recent entry can be undone in this version and no out-of-order removal occurs

### Requirement: Amounts are whole rupees

The system SHALL store and display all amounts as whole rupees.

#### Scenario: Fractional parsed amount
- **WHEN** a parsed amount contains paise
- **THEN** it is stored as whole rupees using the nearest rupee and the stored value is shown

#### Scenario: Display formatting
- **WHEN** an amount is displayed
- **THEN** it is shown with the rupee symbol and Indian digit grouping

### Requirement: No account required

The system SHALL make the ledger usable immediately on first launch without sign-up, sign-in, or a server-side dataset.

#### Scenario: First launch
- **WHEN** the app is opened for the first time
- **THEN** an empty ledger is available to add the first customer without any onboarding gate

#### Scenario: Data stays on device
- **WHEN** the ledger is used across sessions
- **THEN** no customer name, balance, transaction or transcript is transmitted to any server, because resolution and storage both happen on the device

### Requirement: Ledger export

The system SHALL export the entire ledger as one JSON file containing every customer, note, phone number, transaction and timestamp, produced on the device with no network request.

#### Scenario: Export completeness
- **WHEN** the shopkeeper exports the ledger
- **THEN** the file contains every customer and every transaction, and re-importing it would restore the same balances

#### Scenario: Sharing the file
- **WHEN** the export is produced
- **THEN** the shopkeeper can save or share it through the device share sheet, for example to WhatsApp or a cloud drive

#### Scenario: Privacy notice before export
- **WHEN** the shopkeeper starts an export
- **THEN** the app states that the file contains all customer names and amounts in readable form before the file is created

#### Scenario: Versioned file
- **WHEN** the file is written
- **THEN** it carries a format version so a future app can recognise or refuse it

### Requirement: Ledger import

The system SHALL restore a ledger from a file it previously exported, replacing existing data only after explicit confirmation.

#### Scenario: Valid import
- **WHEN** the shopkeeper imports a file exported by the app
- **THEN** every customer, note and transaction is restored and balances match the exported ledger

#### Scenario: Confirmation before replacing
- **WHEN** a valid import is chosen while the ledger already has data
- **THEN** the app shows the incoming customer and transaction counts and requires confirmation before anything is replaced

#### Scenario: Unreadable or invalid file
- **WHEN** the chosen file is not valid JSON, is not a ledger export, or has an unknown version
- **THEN** the import is refused with a plain explanation and the existing ledger is untouched

#### Scenario: Interrupted import
- **WHEN** the import fails part way through writing
- **THEN** the previous ledger remains intact rather than being left half-replaced

#### Scenario: Import clears session state
- **WHEN** an import succeeds
- **THEN** any undo target, held confirmation, open clarification, and open summary are cleared, because they referred to data that no longer exists

#### Scenario: Import is a restore, not a merge
- **WHEN** the shopkeeper imports a file while the current ledger has customers
- **THEN** the app states plainly that the imported file replaces the current ledger, so importing is not a way to combine two phones' records

#### Scenario: Stale turn is not replayed
- **WHEN** an import completes while a failed turn could still be retried
- **THEN** the retry is discarded and the imported ledger is not changed by the old turn

### Requirement: Backup is prompted, not just possible

The system SHALL remind the shopkeeper to keep a copy off the device when no export or summary message has happened recently.

#### Scenario: Weekly reminder
- **WHEN** seven days have passed since the last export or summary send and the ledger has entries
- **THEN** a dismissible prompt offers a one-tap export or a send of today's hisaab

#### Scenario: Reminder is dismissible
- **WHEN** the shopkeeper dismisses the prompt
- **THEN** it does not return that day

#### Scenario: Copy made
- **WHEN** the shopkeeper exports or sends a summary
- **THEN** the reminder countdown restarts

#### Scenario: Empty ledger
- **WHEN** the reminder becomes due and the ledger has no customers
- **THEN** no backup reminder is shown

