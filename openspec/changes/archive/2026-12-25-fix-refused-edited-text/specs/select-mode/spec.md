## ADDED Requirements

### Requirement: Text typed over the selected value and refused leaves the value in place
In select mode, when the user types over the text of the selected value, which is itself allowed, and the text is refused as the focus leaves the field, the selected value SHALL stay, with the text it had, and `invalid` SHALL fire once. This holds whatever `createInvalidTags`, `keepInvalidTags` and `editTags.keepInvalid` say, with or without `tagTextProp`. No `change` and no `edit:*` event SHALL fire, and the focus SHALL stay where the user put it.

#### Scenario: A blacklisted text typed after a click on the value (#1624)
- **WHEN** with `tagTextProp: 'name'` and the blacklist `['Annz']`, `{ value: '1', name: 'Ann' }` is selected, its text is clicked, `z` is typed at its end, and the field is left
- **THEN** `Ann` is selected and shown, not marked as invalid, and `invalid` fires once

#### Scenario: The value was refused itself
- **WHEN** `Ann`, which the `pattern` refuses, is shown as the value, and `z` is typed at its end and the field is left
- **THEN** `invalid` fires and the edit stays open with `Annz`

#### Scenario: A blacklisted text typed right after a choice
- **WHEN** `Ann` is chosen from the list, `z` is typed at the end of its text, and the field is left
- **THEN** `Ann` is selected and shown, not marked as invalid, and `invalid` fires once
