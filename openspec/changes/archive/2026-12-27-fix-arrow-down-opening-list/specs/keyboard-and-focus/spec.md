## ADDED Requirements

### Requirement: ArrowDown opens the closed list, also without user input
In normal and select mode with `userInput: false`, ArrowDown on Tagify's input SHALL open the closed suggestions list, and then SHALL NOT scroll the page (#1636). Where there is no list to show (a locked field, an empty whitelist) the page SHALL scroll as usual.

#### Scenario: After Escape
- **WHEN** with `userInput: false` and the whitelist `a`, `b`, `c`, Escape closes the list that opened on focus, and ArrowDown, ArrowDown and Enter are pressed
- **THEN** the list opens again, the page does not scroll, and the tag `b` is added

#### Scenario: A read-only field
- **WHEN** such a field is locked with `setReadonly(true)`, its input has the focus and ArrowDown is pressed
- **THEN** no list opens, and the page scrolls

### Requirement: ArrowDown on a focused tag or its × does not scroll the page
When ArrowDown opens the list while a tag or its × has the focus (with `a11y.focusableTags`, or in select mode after a choice with `userInput: false`), it SHALL NOT scroll the page (#1756).

#### Scenario: After a choice in select mode
- **WHEN** in select mode with `userInput: false`, Enter chooses `a`, and ArrowDown is pressed once the list is closed
- **THEN** the list opens again, and the page does not scroll

### Requirement: ArrowDown in a field inside a tag opens no list
In an `<input>`, `<textarea>`, `<select>` or editable element of its own inside a tag (a custom template), also in a web component with an open shadow root, ArrowDown SHALL NOT open the closed list (#1685). On the × of a tag, or a `<button>` inside it, it SHALL, and so on the text of a select-mode value, also when a custom template gives that text no class (then any editable element in the tag is taken for it).

#### Scenario: A number field
- **WHEN** the tag `a` contains an `<input type="number">` that holds `12` and has the focus, the list is closed, and ArrowDown is pressed
- **THEN** the field holds `11`, and the list stays closed
