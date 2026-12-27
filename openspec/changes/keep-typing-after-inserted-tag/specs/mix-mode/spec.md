## ADDED Requirements

### Requirement: Typing goes on after an inserted tag
In mix mode, text typed after a mention was pasted with `pasteAsTags`, or after `addTags()`, `addMixTags()` or `injectAtCaret()` put the caret after what they inserted, SHALL go right after it, on the same line, in the page and in the original field, wherever in the field it was inserted (#1723).

#### Scenario: A mention pasted into an empty field
- **WHEN** `pasteAsTags` is on, `@aa` is pasted into an empty field, and `Z` is typed
- **THEN** the field is the tag `aa` and then `Z`, on one line

#### Scenario: A mention pasted right before another tag
- **WHEN** the field starts with the tag `cc`, `@aa` is pasted before it, and `Z` is typed
- **THEN** `Z` is between `aa` and `cc`

#### Scenario: A mention pasted before the text of a new line
- **WHEN** Enter breaks the line before `yo`, `@aa` is pasted there, and `Z` is typed
- **THEN** the new line is the tag `aa` and then `Zyo`

#### Scenario: `addTags()` on an empty field without the focus
- **WHEN** `insertAfterTag` is empty, `addTags(['x'])` is called on an empty field that never had the focus, and `Z` is typed
- **THEN** the field is the tag `x` and then `Z`, on one line
