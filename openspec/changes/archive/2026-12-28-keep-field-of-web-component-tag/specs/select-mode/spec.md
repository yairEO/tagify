## MODIFIED Requirements

### Requirement: A field inside the tag keeps the focus
When the user goes from the text of a tag being edited, which was allowed before the edit, to a form field or a button inside the same tag (a custom template), the edit SHALL end as when the focus leaves the tag, and the element the user went to SHALL stay: a field keeps the focus and its text, and a button gets the click (#1697). The same SHALL hold for a field or a button in the open shadow root of a tag that is itself a web component; what a web component changed on its own tag SHALL stay, unless the template gives something else there for the new text (#1771).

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

#### Scenario: A tag that is itself a web component
- **WHEN** the template makes the tag `a` a web component whose open shadow root holds an `<input>` with `777` typed in it, `x` is typed at the end of the text of the tag, that field is clicked, and `8` is typed at its end, in normal, mix or select mode
- **THEN** the tag is `ax`, and the field has the focus and holds `7778`

#### Scenario: A web component that writes to its own attributes
- **WHEN** the same component keeps the text of its field in an attribute `quantity` of the tag, `x` is typed at the end of the text of the tag, and the field is clicked
- **THEN** the field holds `777`, and the `title` of the tag is `ax`

#### Scenario: A refused text, corrected later
- **WHEN** in that component `x` is typed in the tag and refused, the field is clicked and `8` typed in it, and then the text of the tag is corrected and the field clicked again
- **THEN** the edit has ended, and the field still holds the `8`
