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
Outside mix mode, when a suggestion is chosen and text stays in Tagify's input (with `dropdown.clearOnSelect: false`, or a refused value with `createInvalidTags: false`), the caret SHALL be at the end of that text. With `clearOnSelect`, a refused value chosen with Enter or Tab SHALL be selected instead (#1843).

#### Scenario: `clearOnSelect: false` (#600)
- **WHEN** `dropdown.clearOnSelect` is `false`, `b_` is typed, the suggestion `b_1` is clicked, and `2` is typed
- **THEN** the tag `b_1` is added, and Tagify's input holds `b_2`

#### Scenario: `clearOnSelect: false` and Enter (#1843)
- **WHEN** the same is done with the caret before the `_`, and with Enter on the highlighted `b_1`
- **THEN** Tagify's input holds `b_2`

#### Scenario: A suggestion chosen for a tag while text waits in the input (#1843)
- **WHEN** with `addTagOnBlur: false`, `xyz` is typed, a tag is edited, a suggestion is chosen for it with Enter, a listener of `edit:updated` focuses the input, and `w` is typed
- **THEN** the input holds `xyzw`

### Requirement: The end of an edit leaves the focus where the user put it
When the edit of a tag ends because the user went on to another field, to Tagify's input or to another tag, that element SHALL keep the focus, in every mode and also with `a11y.focusableTags` (#1677). With `a11y.focusableTags`, the edited tag SHALL get the focus when the edit ended with Enter, with a click on that tag, with Select All in mix mode, or with a click on the padding of a field that does not hand the focus on to its input (mix and select mode, and `focusable: false`).

#### Scenario: A click on the next field
- **WHEN** a tag is double-clicked, `z` is typed at its end, another field is clicked, and `Q` is typed
- **THEN** the edit is saved, and the other field has the focus and holds `Q`; in select mode the same holds with Tab

#### Scenario: A click on Tagify's input
- **WHEN** a tag is being edited, the input is clicked after the last tag, and `Q` is typed
- **THEN** the input has the focus, and its text ends with `Q`

#### Scenario: Enter
- **WHEN** with `a11y.focusableTags`, the edit of a tag is confirmed with Enter
- **THEN** the edited tag has the focus

#### Scenario: Select All in mix mode
- **WHEN** in mix mode with `a11y.focusableTags`, a tag is being edited, Ctrl+A and then Backspace are pressed
- **THEN** the other tags stay

#### Scenario: A button that inserts a tag, in mix mode
- **WHEN** in mix mode the text of a tag is changed, and a button of the page that calls `addMixTags()` is clicked
- **THEN** the new tag is right after the edited one

#### Scenario: A click on a refused duplicate that the edit makes valid
- **WHEN** a field with `keepInvalidTags` holds `a` and a refused second `a`, the first is changed to `az`, and the second is clicked
- **THEN** both tags are valid, and the second has the focus

#### Scenario: A field in the refused duplicate
- **WHEN** a field inside the second tag is clicked as above, and Backspace is pressed
- **THEN** both tags stay

#### Scenario: A listener that focuses another field
- **WHEN** the second tag is clicked as above, and a listener of `edit:updated` focuses another field
- **THEN** that field keeps the focus

#### Scenario: A click on the padding with `focusable: false`
- **WHEN** in normal mode with `focusable: false` and `a11y.focusableTags`, a tag is being edited and the padding of the field is clicked
- **THEN** the edited tag has the focus
