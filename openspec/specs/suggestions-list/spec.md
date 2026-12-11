# suggestions-list Specification

## Purpose

Defines, for the cases fixed by the change `fix-dropdown-defects`, how the suggestions list of a field in normal mode is chosen from with the mouse, Tab and the right arrow key. The decisions behind them are in `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`.

## Requirements

### Requirement: Every item of the whitelist can be chosen
A suggestion SHALL be chosen in the same way whatever its value, the number `0` included (decision 10, #1363).

#### Scenario: The number 0
- **WHEN** the whitelist is `[0, 1]`, the list is open without typed text, and the suggestion `0` is clicked
- **THEN** the only tag is `0`

#### Scenario: The README's whitelist of strings and numbers
- **WHEN** the whitelist is `['foo', 'bar', 'and baz', 0, 1, 2]`, `dropdown.enabled` is `0`, the input is clicked and the suggestion `0` is clicked
- **THEN** the only tag is `0`

### Requirement: A string item becomes the same tags whether or not text was typed
A string item of the whitelist that holds a delimiter SHALL become one tag per part when it is chosen, after typing as without typed text (#208). An object item is never split (#661).

#### Scenario: Chosen after typing
- **WHEN** the whitelist is `['F2YXJC2, F46R3L2']`, `F2` is typed and the suggestion is clicked
- **THEN** the tags are `F2YXJC2` and `F46R3L2`

#### Scenario: Chosen without typed text
- **WHEN** the same list is opened without typed text and the suggestion is clicked
- **THEN** the tags are `F2YXJC2` and `F46R3L2`

### Requirement: `autoComplete.tabKey` decides what Tab does on a highlighted suggestion
With text typed and a suggestion highlighted, Tab SHALL complete the text when `autoComplete.tabKey` is `true`, its default, so that a second Tab adds the tag; when it is `false`, one Tab SHALL add the highlighted suggestion as a tag, as Enter does (decision 1).

#### Scenario: By default
- **WHEN** `ap` is typed, `apple` is highlighted and Tab is pressed
- **THEN** the input reads `apple` and there is no tag; a second Tab adds the tag `apple`

#### Scenario: `tabKey: false`
- **WHEN** `autoComplete.tabKey` is `false`, `ap` is typed, `apple` is highlighted and Tab is pressed
- **THEN** the only tag is `apple`

### Requirement: Tab with nothing typed leaves the field
With nothing typed, Tab SHALL move the focus to the next element and add nothing, also while the list is open with a highlighted suggestion (decision 2, #1480, #293).

#### Scenario: A list opened on focus
- **WHEN** `dropdown.enabled` is `0`, the input is clicked, the list shows its two items and Tab is pressed
- **THEN** the button after the field has the focus, the input is empty and there is no tag

### Requirement: The right arrow key completes the suggested text
With the default settings, the right arrow key SHALL complete the typed text to the suggestion shown in the input when the caret is at the end of the typed text and no tag follows the input; with the caret inside the typed text it SHALL only move the caret (decision 3). `autoComplete.rightKey: true` adds the tag instead.

#### Scenario: The caret at the end
- **WHEN** `ap` is typed, the input suggests `ple` and the right arrow key is pressed
- **THEN** the input reads `apple` and there is no tag

#### Scenario: The caret inside the text
- **WHEN** `ap` is typed, the caret is moved two characters left, the right arrow key is pressed and `x` is typed
- **THEN** the input reads `axp` and there is no tag
