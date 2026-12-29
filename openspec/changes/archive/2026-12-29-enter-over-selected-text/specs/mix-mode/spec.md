## MODIFIED Requirements

### Requirement: Enter breaks the line unless the list can take it
In mix mode, Enter SHALL choose from the suggestions list when a value is being typed and its list is open. While a value is typed it SHALL do nothing when that list is about to be drawn, is loading (`loading(true)`), or is turned off (`dropdown.enabled: false`), which leaves Enter to the program. In every other case it SHALL make exactly one line break at the caret, or in the place of the selected text and tags (#1805), also when `hooks.beforeKeyDown` answers later, and a pattern character typed on the new line SHALL open the list. The line break SHALL go into the field also in a shadow root (#1795). When that hook rejects, or answers once the user went on to another place in the page, Enter SHALL make no line break, there or in the field, and SHALL leave the focus and the caret where they are.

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

#### Scenario: Text is selected
- **WHEN** the field holds `one two`, `e t` is selected, Enter is pressed, and `y` is typed
- **THEN** the field holds `on`, a line break, and `ywo`

#### Scenario: Ctrl or Cmd is held
- **WHEN** `e t` is selected in `one two`, and Ctrl+Enter or Cmd+Enter is pressed
- **THEN** the selected text stays

#### Scenario: Text is selected only after the key
- **WHEN** Enter is pressed at a caret, `two` is selected, and only then `hooks.beforeKeyDown` resolves
- **THEN** `two` stays, with a line break before it

#### Scenario: A readonly tag is selected with text
- **WHEN** the field holds `one `, a readonly tag and ` two`, the text from after `on` to before `wo` is selected, Enter is pressed, and `y` is typed
- **THEN** the field holds `on`, a line break, `y`, the readonly tag, and `wo`

#### Scenario: The selection ends inside a tag
- **WHEN** the field holds `one [[a]] two`, the mouse selects from after `on` into the tag, and Enter is pressed
- **THEN** the field holds `on`, a line break, the tag `a`, and ` two`

### Requirement: A deletion of tags asks the hook first
In mix mode, when the program gives a `beforeRemoveTag` hook, a key or a cut that would delete tags, Enter over a selection included (#1805), SHALL ask it once, with all those tags except readonly ones and tags already being removed (#1766). When the hook rejects, nothing SHALL be deleted. When it resolves, the deletion SHALL happen, and undo SHALL bring the tags back if the user did nothing in between. An answer that comes after the user went on SHALL NOT move the caret or the focus, nor delete text typed meanwhile, and then Enter SHALL make no line break.

#### Scenario: Delete before a tag, and the hook rejects
- **WHEN** the field holds `x [[a]] z`, the caret is right before `a`, Delete is pressed, and the hook rejects
- **THEN** the hook was asked once, and the field and `tagify.value` still hold `a`

#### Scenario: A cut selection with two tags
- **WHEN** the field holds `x [[a]] y [[b]] z`, the text from after `x` to before `z` is cut, and the hook resolves
- **THEN** the hook was asked once, with `a` and `b`, the field holds `xz`, and two `remove` events fire

#### Scenario: Text typed before the answer
- **WHEN** Delete is pressed right before `a`, `q` is typed, and only then the hook resolves
- **THEN** `a` is gone, and `q` stays

#### Scenario: Enter over a selection with tags
- **WHEN** the field holds `x [[a]] y [[b]] z`, the text from after `x` to before `z` is selected, and Enter is pressed
- **THEN** the hook is asked once, with `a` and `b`; when it resolves, the field holds `x`, a line break, and `z`; when it rejects, nothing changes

#### Scenario: A dialog answers for Enter
- **WHEN** Enter is pressed over a selection with a tag, a button takes the focus, and the hook resolves
- **THEN** the selected text and tags are gone, without a line break, and the button still has the focus

#### Scenario: Text typed over the selection before the answer for Enter
- **WHEN** Enter is pressed over a selection with a tag, `q` is typed, and only then the hook resolves
- **THEN** `q` is in the place of the selection, and there is no line break
