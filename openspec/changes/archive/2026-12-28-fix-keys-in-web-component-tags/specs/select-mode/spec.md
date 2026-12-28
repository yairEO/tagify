## MODIFIED Requirements

### Requirement: A click in a field inside a tag starts no edit
A click or double-click on a form field or an editable element inside a tag (a custom template), also in the open shadow root of a web component that is inside the tag or is the tag (#1758), SHALL start no edit of that tag, in any mode, also with `editTags: 1`. In select mode, the list SHALL not take the caret out of such a field when it opens (#1697).

#### Scenario: A click on a field
- **WHEN** no tag is being edited, an `<input>`, a list box or a `contenteditable` element inside the tag of a select-mode value is clicked
- **THEN** that field has the focus, and no edit starts

#### Scenario: The list opens again
- **WHEN** Escape closes the list, Tab moves the focus from the text of the value to the `<input>` in its tag, the list opens, and `hi` is typed
- **THEN** the `<input>` holds `hi`

#### Scenario: A field in a web component
- **WHEN** in select mode the value contains a web component whose open shadow root holds an `<input>` with the value `12`, that field is clicked, and End and Backspace are pressed
- **THEN** the field holds `1`, and the value is not being edited
