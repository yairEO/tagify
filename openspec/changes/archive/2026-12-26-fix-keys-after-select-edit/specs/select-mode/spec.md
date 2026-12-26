## ADDED Requirements

### Requirement: Leaving the text of the value ends the focus state
In select mode, when the focus moves from the text of the value to an element outside the field and its list, the field SHALL lose the class `tagify--focus` and close its list, whether the text was changed, emptied, refused or left as it was. After Enter, which moves the focus to no other element, Tab SHALL go on to the next field.

#### Scenario: Tab from the text of the value (#1649)
- **WHEN** the text of the value `Ann` is clicked, with or without typing in it, Tab moves the focus to the next field, and ArrowDown, ArrowDown and Enter are pressed there
- **THEN** the class `tagify--focus` is gone, no list opens and the value does not change

#### Scenario: Tab after Enter
- **WHEN** a text is typed at the end of the value, saved or refused with Enter, and Tab is pressed
- **THEN** the next field has the focus
