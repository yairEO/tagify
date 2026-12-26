# Design

## Cause

- `dropdown.show()` returned for `settings.readonly`, not for `settings.disabled`. The `disabled` attribute was safe only because it sets `dropdown.enabled` to `false`; `setDisabled(true)` does not.
- `setReadonly()`, which `setDisabled()` calls, takes the focus out of the field, and relies on `onFocusBlur` to close the list and clear `state.hasFocus`. When a × had the focus, `onFocusBlur` returns before both, so the list's key handler stayed and went on taking keys.

## Situations

| | `setReadonly(true)` | `setDisabled(true)` | attribute |
|---|---|---|---|
| ArrowDown on a focused tag | was right | opened the list | was right |
| the list is open, the input has the focus | was right (the blur) | was right (the blur) | cannot happen |
| the list is open, a × has the focus | stayed open | stayed open | cannot happen |
| unlocked again, keys elsewhere on the page | opened the list | opened the list | cannot happen |

The same in normal and select mode. In mix mode ArrowDown on a tag never opens the list.

## Decisions

- `show()` checks `settings.disabled` beside `settings.readonly`, so every way to open the list is covered.
- Only the first lock closes the list: while a field is locked, no list opens.
- `state.hasFocus` is cleared in `setReadonly()`, not in the early return of `onFocusBlur`: that return also serves a click on a ×, where the focus goes on to the input.

## Left alone

- `dropdown.position: 'manual'`: the app draws that list and closes it, and Tagify binds no keys to it. A click on it still adds a tag to a locked field, as before.
- Enter pressed before the lock, with a `beforeKeyDown` or `suggestionClick` hook that answers after it, still adds the suggestion. The user chose it while the field was open. By reading.
- A `dropdown:hide` listener that unlocks the field at once, during the lock, leaves the input out of the Tab order. By reading; no known use.
- React: `showDropdown` turned on for a disabled field shows no list, but still gives the field its focus class, as it did for a read-only one. By reading.
- #1634 (Enter on a focused tag or × also adds the highlighted suggestion) in a field that is not locked, and #1636 (`userInput: false`, ArrowDown).

## Not verified

Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
