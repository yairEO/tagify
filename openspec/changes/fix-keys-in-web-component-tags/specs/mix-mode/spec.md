## MODIFIED Requirements

### Requirement: Paste and undo in a form field inside a tag are for that field
In mix mode, a paste in an `<input>` or `<textarea>` inside a tag (a custom template) SHALL go into that field, without `beforePaste` and without a `paste` event. Undo and redo SHALL work on what the user did in that field, and SHALL NOT bring back a step of the text from before Tagify changed that text (#1672). The same SHALL hold for such a field, or an editable element, in the open shadow root of a web component inside a tag (#1679), or of a tag that is itself a web component (#1758).

#### Scenario: Paste
- **WHEN** `12` is cut and pasted in an `<input>` inside a tag
- **THEN** the `<input>` holds `12` and keeps the focus, the text and the tags do not change, and no `paste` fires

#### Scenario: Undo stops at a change of Tagify's
- **WHEN** ` hi ` and `@k` are typed, the suggestion `kenny` is chosen, `12` is typed in an `<input>` inside its tag, and undo is pressed several times
- **THEN** the `<input>` is empty, and the text still holds ` hi ` and the tag

#### Scenario: A checkbox inside a tag
- **WHEN** in the same field a checkbox inside the tag is clicked, and undo is pressed
- **THEN** the text still holds ` hi ` and the tag

#### Scenario: Paste in a web component
- **WHEN** `12` is cut and pasted in an `<input>`, or an element with `contenteditable`, in the open shadow root of a web component inside a tag
- **THEN** that element holds `12` and keeps the focus, the text and the tags do not change, and no `paste` fires
