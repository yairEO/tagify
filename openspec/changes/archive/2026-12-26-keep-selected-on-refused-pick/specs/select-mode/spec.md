## ADDED Requirements

### Requirement: A refused suggestion leaves the selected value in place
In select mode, when the user picks a suggestion that is refused while an allowed value is selected, the selected value SHALL stay and `invalid` SHALL fire once, whatever `createInvalidTags` says. No `add`, `remove` or `change` SHALL fire.

#### Scenario: A blacklisted suggestion picked with a click or Enter
- **WHEN** `apple` is selected and the blacklisted `banana` is picked from the list with a click, or with Enter
- **THEN** `apple` stays selected and shown, `invalid` fires once with `banana`, and another suggestion can then be picked
