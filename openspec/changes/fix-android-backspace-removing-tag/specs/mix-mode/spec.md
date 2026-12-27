## ADDED Requirements

### Requirement: Backspace in Chrome on Android deletes one thing
In mix mode in Chrome on Android, one Backspace SHALL delete one character or one tag, whether or not the keyboard reports which key was pressed (#1692). When Chrome deletes nothing right after a tag, Tagify SHALL do what the `backspace` setting says with that tag (#628).

#### Scenario: The character after a tag
- **WHEN** the field holds `z [[a]][[b]]x w`, and Backspace is pressed after `x`
- **THEN** only `x` is deleted, both tags stay, and with `backspace: 'edit'` no edit starts

#### Scenario: Right after a tag
- **WHEN** the field holds `z [[a]]x`, and Backspace is pressed right after `a`
- **THEN** the text is `z x`, and one `remove` fires

#### Scenario: Chrome deletes nothing
- **WHEN** Backspace is pressed right after a tag, and the input does not change
- **THEN** Tagify removes the tag with one `remove` and puts the caret in its place; with `backspace: 'edit'` it opens the tag; with `backspace: false`, and for a readonly tag, the tag stays

#### Scenario: Chrome deletes nothing, and `beforeRemoveTag` keeps the tag
- **WHEN** the same happens, and the hook opens a dialog and rejects once it is answered
- **THEN** the dialog keeps the focus, and the tag stays

#### Scenario: A program deletes the character
- **WHEN** `x` is typed right after a tag, and `document.execCommand('delete')` deletes it, which fires no `beforeinput`
- **THEN** the tag stays
