# Select mode

## MODIFIED Requirements

### Requirement: The focus stays in the field after a choice or a removal
In select mode, after a value is chosen from the list (with a click or Enter) or removed with its × button or with Backspace, the focus SHALL be inside the field (decisions 33 and 53, #1322), unless the user moved it elsewhere before Tagify's timers ran: then it SHALL stay where the user put it. When a `beforeRemoveTag` hook answers late, that holds for a form field, an editor or another Tagify field (#1763), but not for a button or a link: the focus then goes to the input, since a button may belong to the dialog that answers the hook.

#### Scenario: A value chosen with a click or Enter
- **WHEN** the input of an empty select field is clicked and a suggestion is chosen with a click, or with Enter
- **THEN** the value is selected and the active element is inside the field

#### Scenario: A value chosen with a click, with `userInput: false`
- **WHEN** with `userInput: false`, the input of an empty select field is clicked and a suggestion is chosen with a click
- **THEN** the value is selected and the active element is inside the field

#### Scenario: The × button removes the value
- **WHEN** the × button of the value is clicked
- **THEN** the value is removed and the active element is inside the field

#### Scenario: Backspace after Tab into the field
- **WHEN** Tab moves the focus into a select field that holds `apple`, the list opens, Backspace is pressed and `ban` is typed
- **THEN** the value is removed, the input holds `ban`, and the list shows `banana`

#### Scenario: Tab right after a choice
- **WHEN** a suggestion is chosen with a click and Tab is pressed at once
- **THEN** the next field has the focus, and still has it 500 ms later; `add` fired once and the value is `a`

#### Scenario: A slow hook, and the user in another field
- **WHEN** the value is removed with its × or with Backspace, a `beforeRemoveTag` hook has not answered yet, the user clicks another field, types `one`, the hook agrees, and the user types `two`
- **THEN** the value is removed, and the other field has the focus and holds `onetwo`

#### Scenario: A dialog that answers the hook
- **WHEN** the × is clicked, and the `beforeRemoveTag` hook is answered by a button in a dialog, or by a text box in a dialog that is then hidden
- **THEN** the value is removed and the input of the field has the focus

#### Scenario: Two select fields cleared one after the other
- **WHEN** the × of one select field and then the × of another are clicked, and their hooks answer in that order
- **THEN** the input of the second field has the focus

