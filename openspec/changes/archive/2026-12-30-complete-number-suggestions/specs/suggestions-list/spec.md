## ADDED Requirements

### Requirement: A number of the whitelist is completed as text is
With a number other than 0 as the value of the highlighted suggestion, Tab and the right arrow key SHALL complete the typed text and close the list, as for a value that is text, so that a second Tab adds the tag (#1826).

#### Scenario: Tab twice
- **WHEN** the whitelist is `[10, 200]`, `1` is typed, `10` is highlighted and Tab is pressed
- **THEN** the input reads `10` and there is no tag; a second Tab adds the tag `10`
