## ADDED Requirements

### Requirement: A value refused without a tag leaves the selected one in place
In select mode, when a refused value creates no tag element (`createInvalidTags: false` or `skipInvalid: true`), the selected value SHALL stay, with the text it had, and no `add`, `remove` or `change` SHALL fire. With `createInvalidTags: false` and no value selected, the text the user typed or pasted SHALL stay in the input, as in normal mode. While a value is selected the input is hidden, and SHALL stay empty: the field shows the value it holds, also with `editTags.keepInvalid`.

#### Scenario: A refused value in an empty field (#1589)
- **WHEN** with `createInvalidTags: false` and `enforceWhitelist`, `zz`, which matches no option, is typed in an empty field and confirmed with Enter or a delimiter, or the field is left, or `zz` is pasted
- **THEN** Tagify's input holds `zz`, nothing is selected, the field is marked as invalid, and `invalid` fires once

#### Scenario: A refused suggestion while a value is selected (#1589)
- **WHEN** with `createInvalidTags: false`, `apple` is selected, `ban` is typed over its text to filter the list, and the blacklisted `banana` is clicked
- **THEN** `apple` stays selected and shown, `invalid` fires once with `banana`, and no `change` fires

#### Scenario: Text typed over the value and refused (#1589)
- **WHEN** with `createInvalidTags: false`, `zz` is typed at the end of the selected `apple`, `applezz` is blacklisted, and the field is left
- **THEN** `apple` is selected and shown, not marked as invalid, and no `change` fires

### Requirement: An empty option clears a select field
In select mode, choosing an option whose value is empty SHALL clear the field.

#### Scenario: An option "None"
- **WHEN** `a` is selected and the option `{ value: '', label: 'None' }` is clicked
- **THEN** nothing is selected, and `change` fires once with an empty value
