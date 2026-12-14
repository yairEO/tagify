# Spec Delta

## Purpose

Defines, for the cases fixed by the change `fix-select-mode-follow-ups`, what Backspace and Delete do to an enforced select-mode value, and where the focus goes then.

## ADDED Requirements

### Requirement: Backspace on an enforced value focused after a choice
With `enforceWhitelist`, after a value was chosen with Enter, Backspace SHALL remove the value once, and the focus SHALL stay in the field.

#### Scenario: The list closed
- **WHEN** a select field with `enforceWhitelist` and `whitelist: ['Apple', 'Banana']` is clicked, Enter chooses `Apple`, and Backspace is pressed
- **THEN** the field is empty, `remove` fired once, and the focus is in the field

#### Scenario: The list still open
- **WHEN** the same field has `dropdown: { closeOnSelect: false }` and a `beforeRemoveTag` hook that resolves after 50 ms, Enter chooses `Apple`, and Backspace is pressed
- **THEN** the field is empty, the hook was called once, and `remove` fired once

### Requirement: Delete in an enforced value removes it
With `enforceWhitelist`, Delete in the text of the value SHALL remove the whole value, as Backspace does (#880).

#### Scenario: Delete after a click on the text
- **WHEN** a select field holding `Apple` with `enforceWhitelist` is clicked on the text of the value, the list opens, and Delete is pressed
- **THEN** the field is empty and `remove` fired once
