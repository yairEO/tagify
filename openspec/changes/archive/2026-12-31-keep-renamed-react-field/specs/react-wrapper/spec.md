## MODIFIED Requirements

### Requirement: A changed `name` renames the field
When the `name` prop changes, the original field SHALL get the new name and retain it across renders until the prop changes again.

#### Scenario: a renamed field in a form
- **WHEN** `name` changes from `one` to `two`
- **THEN** the submitted field has the name `two`, including after an unrelated prop changes.

#### Scenario: removing the name
- **WHEN** `name` is removed and an unrelated prop subsequently changes
- **THEN** the field contributes no key to form data.
