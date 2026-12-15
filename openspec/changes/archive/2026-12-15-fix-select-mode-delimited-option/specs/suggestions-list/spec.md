# Spec Delta

## Purpose

Adds to the requirement of #208 its two exceptions: `enforceWhitelist` (decided in the review of #1543) and select mode (this change).

## MODIFIED Requirements

### Requirement: A string item becomes the same tags whether or not text was typed
A string item of the whitelist that holds a delimiter SHALL become one tag per part when it is chosen, after typing as without typed text (#208). It SHALL become one tag, whole, after typing as without typed text, when `enforceWhitelist` is on, and in select mode, where the field holds one value. An object item is never split (#661).

#### Scenario: Chosen after typing
- **WHEN** the whitelist is `['F2YXJC2, F46R3L2']`, `F2` is typed and the suggestion is clicked
- **THEN** the tags are `F2YXJC2` and `F46R3L2`

#### Scenario: Chosen without typed text
- **WHEN** the same list is opened without typed text and the suggestion is clicked
- **THEN** the tags are `F2YXJC2` and `F46R3L2`

#### Scenario: With `enforceWhitelist`
- **WHEN** `enforceWhitelist` is `true`, the whitelist is `['F2YXJC2, F46R3L2']`, and the suggestion is clicked after typing `F2` or without typed text
- **THEN** the only tag is `F2YXJC2, F46R3L2`

#### Scenario: In select mode
- **WHEN** the mode is `select`, the whitelist is `['Paris, France', 'Berlin']`, and the suggestion `Paris, France` is clicked after typing `Par` or without typed text
- **THEN** the value of the field is `Paris, France`
