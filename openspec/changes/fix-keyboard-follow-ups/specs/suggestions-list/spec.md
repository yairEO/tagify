# Spec Delta

## Purpose

Defines, for the cases fixed by the change `fix-keyboard-follow-ups`, what Shift+Tab and Backspace do while the suggestions list of a field in normal mode is open.

## ADDED Requirements

### Requirement: Shift+Tab leaves the field backwards
While the list is open with a suggestion highlighted and text typed, Shift+Tab SHALL complete nothing and choose nothing, whatever `autoComplete.tabKey` says, and the browser SHALL move the focus to the previous element. The typed text is then handled as on any blur (with `addTagOnBlur`, the default, it becomes a tag), as Tab does with no suggestion highlighted (decision 4).

#### Scenario: By default, and with `tabKey: false`
- **WHEN** a button `before` stands in front of a field with `whitelist: ['apple', 'banana']`, `ap` is typed, `apple` is highlighted and Shift+Tab is pressed
- **THEN** the button `before` has the focus, no `dropdown:select` fires, and the only tag is `ap`

#### Scenario: With focusable tags
- **WHEN** the field holds `a` and `b` and has `a11y.focusableTags`, `ap` is typed, `apple` is highlighted and Shift+Tab is pressed
- **THEN** the × of `b` has the focus, no `dropdown:select` fires, and the tags are `a`, `b` and `ap`

### Requirement: Backspace in the open list reads the text before the key deletes it
While the list is open, Backspace SHALL remove a tag only when the input was empty before the key, in every engine (#910).

#### Scenario: The last typed character
- **WHEN** a field holding `a` and `b` has `whitelist: ['xyz']` and `dropdown: { enabled: 1 }`, `x` is typed, the list opens and Backspace is pressed
- **THEN** the input is empty, the tags are still `a` and `b`, and no `remove` fires
