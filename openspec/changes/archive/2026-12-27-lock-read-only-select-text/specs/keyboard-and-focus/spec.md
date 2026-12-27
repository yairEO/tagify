## ADDED Requirements

### Requirement: Backspace does not edit a read-only tag
With `backspace: 'edit'`, in normal and select mode, Backspace SHALL NOT start an edit of a tag whose data has `readonly: true`, whether the list is open or closed (#1722).

#### Scenario: Backspace, then typing
- **WHEN** a field with `backspace: 'edit'` holds `{ value: 'a', readonly: true }`, its input (in select mode the text of the value) is clicked, the list opens, and Backspace is pressed
- **THEN** no tag is being edited, and the tag stays `a`
