# test-suite

## ADDED Requirements

### Requirement: Tests do not affect each other
Tests MAY share a browser page. A test SHALL give the same result whichever test ran before it in that page.

#### Scenario: Random order
- **WHEN** the suite is run in one browser with `--shuffle` and any seed
- **THEN** it has the same counts of passed and skipped tests as in the normal order

#### Scenario: A change that a navigation does not undo
- **WHEN** a test installs the fake clock, adds a route or changes the size of the window
- **THEN** the next test of that worker runs in a new page
