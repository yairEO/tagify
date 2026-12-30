## ADDED Requirements

### Requirement: A tag emptied by an edit is removed with its old text
When an edit ends with an empty text, the tag SHALL get its text from before the edit back, and keep data that the app set meanwhile, before the `beforeRemoveTag` hook is asked (#1628). The hook and the `remove` event SHALL get that data. A tag that the hook keeps SHALL show that text and SHALL be editable, also while the hook has not answered. This SHALL hold in every mode, but not for a new tag of `addEmptyTag()`, which has no old text. When the focus goes to no other element, the field SHALL not count as focused after the edit, unless a chosen suggestion was refused by a late `suggestionClick` hook.

#### Scenario: The hook rejects
- **WHEN** the text of the tag `Ann` is deleted while it is edited, the edit ends, and the hook rejects
- **THEN** the tag shows `Ann`, the original field still holds it, and it can be edited again

#### Scenario: The hook has not answered
- **WHEN** the same happens, and the promise of the hook is pending
- **THEN** the hook was called with a tag whose data and element hold `Ann`, and the tag shows `Ann`

#### Scenario: No hook
- **WHEN** the field holds `a` and `b`, there is no hook, and the text of `a` is deleted while it is edited
- **THEN** `b` is the only tag, and `remove` fires once with the value `a`

#### Scenario: Nothing else gets the focus
- **WHEN** the text of a tag is deleted while it is edited, the edit ends as with Enter
- **THEN** the field does not count as focused, does not have the class `tagify--focus`, and its suggestions list is closed

#### Scenario: A new tag with a given value
- **WHEN** `addEmptyTag({ value: 'x' })` is called, the user deletes the `x`, Enter is pressed, and the hook rejects
- **THEN** the original field does not hold `x`
