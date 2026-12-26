## ADDED Requirements

### Requirement: Escape drops the text typed over the selected value
In select mode, Escape in the text of the value being edited SHALL bring back the text the value had before the edit. Nothing is added, and no `change` SHALL fire.

#### Scenario: Escape after a typed character (#1639)
- **WHEN** the text of the value `Ann` is clicked, `z` is typed at its end, and Escape is pressed
- **THEN** the value, its text and the original field hold `Ann`, and no error is thrown
