## MODIFIED Requirements

### Requirement: The keys of a field inside a tag are for that field
In a field of its own inside a tag (a custom template), Enter, Tab and ArrowRight SHALL choose and complete no suggestion, also when the focus moves before the `beforeKeyDown` hook answers (#1634). In mix mode Backspace, Delete and Enter there SHALL act only in that field, whatever the setting `backspace` (#1653). While the list is open, the keys that move its highlight (ArrowUp, ArrowDown, PageUp, PageDown, Home and End) SHALL act only on that field too (#1673). Tagify SHALL not prevent these keys. The same SHALL hold for a field or an editable element in the open shadow root of a web component inside a tag (#1686), or of a tag that is itself a web component: there Backspace and Delete SHALL not remove the tag in any mode, and Enter SHALL start no edit of it (#1758). Escape there SHALL close the list. On the × of a tag, or a button inside it, the keys that move the highlight SHALL still do so.

#### Scenario: Enter with the list open
- **WHEN** a field holds `a` and `b`, the tag `a` contains a `<textarea>`, that is clicked so that the list opens, and `12` and Enter are typed in it
- **THEN** it holds `12` and a line break, it keeps the focus, the tags are `a` and `b`, and no `add` fires

#### Scenario: A refused edit is open
- **WHEN** the edit of the tag `cc` into the duplicate `b` stays open, and Enter is pressed in a field inside the tag `a` with the list open
- **THEN** no suggestion is chosen, and the value still holds `cc`

#### Scenario: Backspace in mix mode
- **WHEN** a mix-mode field with `backspace: false` (or `'edit'`) holds the tags `a` and `b`, the tag `a` contains a field, and `12` and Backspace are typed in it
- **THEN** it holds `1` and keeps the focus, and no `edit:start` fires

#### Scenario: Navigation keys with the list open
- **WHEN** the tag `a` contains an `<input type="number">` that holds `12` and has the focus, the list is open, and ArrowUp is pressed
- **THEN** the field holds `13`, and the highlight of the list stays where it was

#### Scenario: Escape with the list open
- **WHEN** a field inside a tag has the focus, the list is open, and Escape is pressed
- **THEN** the list closes, and the field keeps the focus

#### Scenario: Navigation keys in a web component
- **WHEN** the tag `a` contains a web component whose open shadow root holds an `<input type="number">` with the value `12`, that field has the focus, the list is open, and ArrowUp is pressed
- **THEN** the field holds `13`, and the highlight of the list stays where it was

#### Scenario: Backspace in a tag that is itself a web component
- **WHEN** the template makes the tag `a` a web component whose open shadow root holds an `<input>` with the value `12`, that field is clicked, and End and Backspace are pressed
- **THEN** the field holds `1` and keeps the focus, the tag stays, and no `remove` fires

#### Scenario: Backspace on such a tag
- **WHEN** with `a11y.focusableTags` such a tag has the focus itself, and Backspace is pressed
- **THEN** the tag is removed
