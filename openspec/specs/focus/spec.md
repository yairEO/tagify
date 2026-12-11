# focus Specification

## Purpose

Defines when Tagify places the caret: only while the focus is inside the field, and after a chosen suggestion at the end of the input's text.

## Requirements

### Requirement: Tagify never takes the caret or the focus from an element outside it
Tagify SHALL place the caret, in its input or in a tag being edited, only while the active element of the field's root node (the document, or the shadow root the field is in) is inside the field. When the focus or a selection is elsewhere, adding tags, loading the original field and creating Tagify SHALL leave them where they are.

#### Scenario: The original field is written from outside
- **WHEN** another editable element has the caret after `he` of its text `hello`, `b` is written to the original field, and `Z` is typed once the tag `b` shows
- **THEN** the other element's text is `heZllo` and Tagify's input is empty

#### Scenario: Tagify is created next to an editable element that has the caret
- **WHEN** Tagify is created on a field with a value while another editable element has the caret, and `Z` is typed
- **THEN** the key lands in the other element, and Tagify's input does not have the focus

#### Scenario: Tagify is created while text of the page is selected
- **WHEN** Tagify is created on a field with a value while the word `world` of a paragraph is selected
- **THEN** `world` stays selected, and Tagify's input does not have the focus

#### Scenario: Code adds a tag from a button
- **WHEN** `q` is typed in the field and a button whose click calls `addTags('x', true)` is clicked
- **THEN** the tags `q` and `x` are added, and Tagify's input does not have the focus

#### Scenario: The focus leaves for another editable element
- **WHEN** `q` is typed in the field, another editable element is clicked, and `Z` is typed
- **THEN** `q` becomes a tag, the key lands in the other element, and Tagify's input stays empty; the same holds when Tab or Escape leaves the field

#### Scenario: The caret in a tag being edited
- **WHEN** `editTag()` is called while Tagify's input has the focus, or Backspace puts the last tag in edit mode (`backspace: 'edit'`)
- **THEN** the caret is at the end of the tag's text

#### Scenario: The field leaves the page in a "change" listener (#900)
- **WHEN** a select-mode field is removed from the page by a listener of `change` after a suggestion is chosen
- **THEN** nothing is logged

### Requirement: After a chosen suggestion the caret is at the end of the input
Outside mix mode, when a suggestion is chosen and text stays in Tagify's input (with `dropdown.clearOnSelect: false`, or a refused value with `createInvalidTags: false`), the caret SHALL be at the end of that text.

#### Scenario: `clearOnSelect: false` (#600)
- **WHEN** `dropdown.clearOnSelect` is `false`, `b_` is typed, the suggestion `b_1` is clicked, and `2` is typed
- **THEN** the tag `b_1` is added, and Tagify's input holds `b_2`
