## MODIFIED Requirements

### Requirement: Enter breaks the line unless the list can take it
In mix mode, Enter SHALL choose from the suggestions list when a value is being typed and its list is open. While a value is typed it SHALL do nothing when that list is about to be drawn, is loading (`loading(true)`), or is turned off (`dropdown.enabled: false`), which leaves Enter to the program. In every other case it SHALL make exactly one line break at the caret, also when `hooks.beforeKeyDown` answers later, and a pattern character typed on the new line SHALL open the list. The line break SHALL go into the field also in a shadow root (#1795). When that hook rejects, or answers once the user went on to another place in the page, Enter SHALL make no line break, there or in the field, and SHALL leave the focus and the caret where they are.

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

#### Scenario: The field is in a shadow root
- **WHEN** the field in a shadow root holds `one two`, `x` is typed after `one `, then Enter, then `y`
- **THEN** the field holds `one x`, a line break, and `ytwo`, and nothing is added to the page

#### Scenario: The user clicked another field before the hook answered
- **WHEN** Enter is pressed, another field is clicked, `hooks.beforeKeyDown` resolves, and `y` is typed
- **THEN** the other field holds `y`, and no line break is made
