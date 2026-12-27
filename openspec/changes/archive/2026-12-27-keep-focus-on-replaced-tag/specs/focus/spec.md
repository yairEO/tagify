## MODIFIED Requirements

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
