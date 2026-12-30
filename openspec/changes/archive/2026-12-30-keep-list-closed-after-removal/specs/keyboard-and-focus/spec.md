## ADDED Requirements

### Requirement: Removing a tag leaves the list closed
With `dropdown.enabled: 0`, in normal and select mode, the focus that the input gets after the user removed a tag with its ×, or with a key on a focused tag or × or in the text of a select-mode value, SHALL NOT open the suggestions list (#1833). In normal mode, a list that is open when a × is clicked SHALL stay open, also when the input is clicked right after it. The next click on the input, or typing in it, SHALL open the list.

#### Scenario: A click on a ×
- **WHEN** a field with `dropdown: { enabled: 0 }` holds `a`, does not have the focus, and the × of `a` is clicked
- **THEN** the tag is removed, the input has the focus, the list is closed and no `dropdown:show` fires

#### Scenario: A click on the input right after it
- **WHEN** the input is then clicked at once
- **THEN** the list opens
