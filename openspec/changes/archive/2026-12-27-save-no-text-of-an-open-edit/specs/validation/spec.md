## ADDED Requirements

### Requirement: The text of an open edit is not saved
While a tag is edited, also after a refusal, `tagify.value` and the original field SHALL hold its text from before the edit (#1675). Escape SHALL leave nothing of the typed text in them.

#### Scenario: Another tag changes during the edit
- **WHEN** an edit of `Ann` to `Annz` was refused, `y` is typed after it, and another tag is removed
- **THEN** `tagify.value` and the original field hold `Ann`

#### Scenario: Escape after more typing
- **WHEN** more text is typed after the refusal, and Escape is pressed
- **THEN** the tag, `tagify.value` and the original field hold `Ann`

#### Scenario: Enter on the tag itself
- **WHEN** with `a11y.focusableTags` an edit of `cc` was refused, the tag gets the focus, and Enter and then Escape are pressed
- **THEN** `edit:start` has fired once, and the tag and `tagify.value` hold `cc`

#### Scenario: `replaceTag()` ends the edit
- **WHEN** `a` is edited to `ax`, and `replaceTag(tagElm)` is called without data
- **THEN** `tagify.value` and the original field hold `ax`

#### Scenario: Removed by its value
- **WHEN** the user types on after a refusal, and `removeTags()` is called with the value that `tagify.value` holds for the tag
- **THEN** the tag is removed
