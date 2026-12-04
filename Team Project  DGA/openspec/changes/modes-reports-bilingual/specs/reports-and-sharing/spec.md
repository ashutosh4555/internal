# Spec Delta

## Purpose

Shows the books by period and in the order the shopkeeper wants, and lets them send them.

## ADDED Requirements

### Requirement: Periods and order
The system SHALL show entries and totals for today, the last seven days, this month or all time, ordered by newest, oldest or largest, and SHALL sort customers by dues, recency, name or number of entries.

#### Scenario: Remembered order
- **WHEN** the user picks a customer order and reloads
- **THEN** the same order is used

### Requirement: Sharing
The system SHALL offer a prepared report, dues list, statement or reminder through WhatsApp and Telegram links and a copy action, and SHALL NOT send anything by itself.

#### Scenario: Own number
- **WHEN** an own WhatsApp number is saved and a report is shared
- **THEN** the WhatsApp link addresses that number
