## ADDED Requirements

### Requirement: A tag starts only where mixTagsAllowedAfter allows it
In mix mode, the pattern character SHALL start a tag only at the start of the text, after a tag or a line break, or after a character that the setting `mixTagsAllowedAfter` matches, when it is typed as when it is pasted with `pasteAsTags` (decision 12 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`). Anywhere else it SHALL be plain text: it opens no list, and the `input` event carries no `prefix`. `mixTagsAllowedAfter: null` SHALL allow every character. When several pattern characters before the caret may start a tag, the last one SHALL count.

#### Scenario: An e-mail address is typed (#1345)
- **WHEN** `mail test@test.com now` is typed
- **THEN** no list opens and no tag is made

#### Scenario: A value after an e-mail address
- **WHEN** `a@b.com @` is typed
- **THEN** the list opens with the whole whitelist

#### Scenario: Two pattern characters
- **WHEN** the pattern is `/@|#/`, `enforceWhitelist` is on, and `@zzz #` is typed
- **THEN** the list opens for `#`, with the whole whitelist

#### Scenario: Between two tags
- **WHEN** the caret is between two adjacent tags and `@` is typed
- **THEN** the list opens

#### Scenario: A letter left before the caret by a removed tag
- **WHEN** the field holds `a[[kenny]]b`, Backspace removes the tag, and `@` is typed
- **THEN** no list opens

#### Scenario: A whitelisted value is pasted after a letter
- **WHEN** `pasteAsTags` is on, the field holds `abc`, and `@kenny` is pasted at its end
- **THEN** the field holds `abc@kenny`, with no tag

#### Scenario: One pasted value after a letter and one after a space
- **WHEN** `pasteAsTags` is on and `a@kenny @stan` is pasted
- **THEN** only `stan` is a tag

### Requirement: Enter breaks the line unless the list can take it
In mix mode, Enter SHALL choose from the suggestions list when a value is being typed and its list is open. While a value is typed it SHALL do nothing when that list is about to be drawn, is loading (`loading(true)`), or is turned off (`dropdown.enabled: false`), which leaves Enter to the program. In every other case it SHALL make exactly one line break at the caret, also when `hooks.beforeKeyDown` answers later, and a pattern character typed on the new line SHALL open the list. When that hook rejects, Enter SHALL make no line break.

#### Scenario: Nothing matches the typed value
- **WHEN** `enforceWhitelist` is on, `meet @ noon` is typed, then Enter, then `x`
- **THEN** the field holds `meet @ noon`, a line break, and `x`

#### Scenario: The list was closed with Escape
- **WHEN** `hi @ke` is typed, Escape closes the list, and Enter is pressed
- **THEN** a line break follows `hi @ke`, and there is no tag

#### Scenario: A suggestion is highlighted
- **WHEN** the list is open with `kenny` highlighted and Enter is pressed
- **THEN** `kenny` becomes a tag, and there is no line break

#### Scenario: The list is turned off
- **WHEN** `dropdown.enabled` is `false`, `hi @ke` is typed, Enter is pressed, and the program calls `addTags(['kenny'])`
- **THEN** the field holds `hi ` and the tag `kenny`, with no line break

#### Scenario: A hook that answers later
- **WHEN** `hooks.beforeKeyDown` resolves 50 ms after the key, `hi` is typed, and Enter is pressed
- **THEN** the field gets one line break

### Requirement: A value that is no longer typed is forgotten
In mix mode, once typing or deleting leaves the caret where no tag starts, or Enter has broken the line, what was typed before SHALL stay plain text: the `input` event carries no `prefix`, and `addTags()` puts its tag in the field without replacing that text. A caret moved without typing does not end the value.

#### Scenario: The pattern character is deleted
- **WHEN** `hi @` is typed, Backspace deletes the `@`, and `addTags(['stan'])` is called at the caret saved with `setStateSelection()`
- **THEN** the field holds `hi ` and the tag `stan`

#### Scenario: Enter after an unfinished value
- **WHEN** `enforceWhitelist` is on, `@zzz` is typed, Enter is pressed, and `addTags(['stan'])` is called at the caret saved with `setStateSelection()`
- **THEN** the field holds `@zzz`, a line break, and the tag `stan`

### Requirement: A delimiter typed after a value makes it a tag in its place
In mix mode with the setting `delimiters`, a delimiter typed after a value SHALL replace the typed value by its tag, whether or not the list is open. The delimiter SHALL stay as text after the tag, with the caret after it.

#### Scenario: The list is open (#1249)
- **WHEN** `delimiters` is `,`, the list is open for `hi @foo`, and `,x` is typed
- **THEN** the field holds `hi `, the tag `foo`, and `,x`
