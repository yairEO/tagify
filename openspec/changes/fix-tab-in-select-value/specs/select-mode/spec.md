## MODIFIED Requirements

### Requirement: An enforced value is chosen, never typed
In select mode with `enforceWhitelist`, nothing SHALL change the text of the value, whether it is reached with a click or with Tab: a key is held back, text that arrives without a key (an Android keyboard, a cut, a drop) does not stay, and a paste inserts nothing. Backspace and Delete there SHALL remove the whole value once, with the list open or closed, also a value with `editable: false`, but not one with `readonly: true` (#880, #1724).

#### Scenario: A key typed into the value, and the field left
- **WHEN** with `enforceWhitelist`, the text of the value `Apple` is clicked, `x` is typed at its end, and the field is left with a click outside
- **THEN** the value `Apple` is kept

#### Scenario: A key typed into the value, then Backspace
- **WHEN** with `enforceWhitelist`, `Apple` is chosen from the list, the text of the value is clicked, `x` is typed at its end, and Backspace is pressed
- **THEN** the text read `Apple` after `x`; after Backspace the value is removed, `remove` fires once, and the original field is empty

#### Scenario: Text inserted without a key press
- **WHEN** with `enforceWhitelist`, the text of the value `Apple` is clicked, `x` arrives at its end as an `input` with no `keydown` (as from an Android keyboard), and the field is left with a click outside
- **THEN** the text reads `Apple` at once, and the value `Apple` is kept

#### Scenario: A paste into the value
- **WHEN** with `enforceWhitelist`, the text of the value `Apple` is clicked and `x` is pasted at its end
- **THEN** the text reads `Apple` and the value `Apple` is kept

#### Scenario: A key typed after Tab
- **WHEN** with `enforceWhitelist`, Tab moves the focus to the text of the value `Ann`, Escape closes the list, `x` is typed, and the field is left
- **THEN** the text reads `Ann` all the time, and no `invalid`, `add` or `change` fires

#### Scenario: Backspace or Delete after Tab
- **WHEN** with `enforceWhitelist`, Tab moves the focus to the text of the value, and Backspace or Delete is pressed, with the list open or closed
- **THEN** the value is removed, `remove` fires once, and the focus stays in the field

## ADDED Requirements

### Requirement: A field inside the tag keeps the focus
When the user goes from the text of a tag being edited, which was allowed before the edit, to a form field or a button inside the same tag (a custom template), the edit SHALL end as when the focus leaves the tag, and the element the user went to SHALL stay: a field keeps the focus and its text, and a button gets the click (#1697).

#### Scenario: Tab, or a click, after a click on the value
- **WHEN** a select field's tag holds an `<input>`, the text of the value `Ann` is clicked, with or without `x` typed at its end, and the user goes to that `<input>` with Tab or a click and types `hi`
- **THEN** the `<input>` has the focus and holds `hi`, also once the focus has left the field, and the value is `Ann` or `Annx` with its other data

#### Scenario: A refused text
- **WHEN** the same is done with `Annx` in the blacklist
- **THEN** the value is `Ann`, and the `<input>` has the focus and holds `hi`

#### Scenario: A button in the tag
- **WHEN** a tag is being edited and a button inside it is clicked, in select or normal mode
- **THEN** the button gets that first click

#### Scenario: A refused tag, corrected
- **WHEN** a refused tag that is about to be taken away is edited to an allowed text, and the user clicks the `<input>` inside it
- **THEN** the corrected tag stays

### Requirement: A click in a field inside a tag starts no edit
A click or double-click on a form field or an editable element inside a tag (a custom template) SHALL start no edit of that tag, in any mode, also with `editTags: 1`. In select mode, the list SHALL not take the caret out of such a field when it opens (#1697).

#### Scenario: A click on a field
- **WHEN** no tag is being edited, an `<input>`, a list box or a `contenteditable` element inside the tag of a select-mode value is clicked
- **THEN** that field has the focus, and no edit starts

#### Scenario: The list opens again
- **WHEN** Escape closes the list, Tab moves the focus from the text of the value to the `<input>` in its tag, the list opens, and `hi` is typed
- **THEN** the `<input>` holds `hi`
