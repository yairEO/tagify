# Design

## Cause

`removeAllTags()` (`src/tagify.js`) takes the edited tag out of the page while it has the focus. Chromium then fires `blur` inside the removal. `onEditTagBlur()` (`src/parts/events.js`) sees that `state.editing` is set, saves the edit and puts a new element in the place of the one that is being removed, so the removal fails. Firefox and WebKit fire no such `blur`, so nothing there clears `state.editing`.

With that `blur` comes a `focusout`, for which `onFocusBlur()` does what it does when the user leaves the field. In the middle of the removal that is wrong twice, which showed only once the removal no longer threw: the original field still holds the old value, so `change` fired with it (in mix mode with the text that was being dropped), and `tagify.value` is already empty, so a refused text waiting in the input passed `maxTags` or the check for duplicates and became a tag.

## Decisions

- Clear `state.editing` before the tags are removed. `replaceTag()`, `removeTags()` and Escape do the same, and the handler of the blur then does nothing.
- In `removeAllTags()`, not in `loadOriginalValues()`: every way of replacing all the tags goes through it.
- Without a condition on the edited tag, which `removeTags()` needs: here every tag goes.
- A guard, `state.isRemovingAll`, tells `onFocusBlur()` to skip those two steps. The rest stays: `blur` fires, `state.hasFocus` is cleared and the list closes, because the focus is gone. `blockChangeEvent` cannot serve: `removeAllTags()` alone must fire its own `change`, and `postUpdate()`, called there, clears it.
- Rejected: emptying `tagify.value` after the elements. The refused text would then be refused a second time, with a second `invalid`, and `change` would still fire.
- The typed text is dropped. These calls replace or remove everything, and two of the three engines did so already. Saving the edit first would fire edit events for a tag that is removed in the same moment.
- The focus is not put back in the field. It is lost in every engine in normal and select mode, before this change too, unless the suggestions list is open: then `removeAllTags()` itself focuses the input, as it did (in select mode only in Firefox and WebKit, where the list is still open).

## Checked

The old and the new code were run side by side in the three engines, in 10 setups (the three modes, `a11y.focusableTags`, an open list in normal and select mode, `enforceWhitelist` in select mode, `editTags.keepInvalid`, a refused text in the input, `onChangeAfterBlur: false`) and 5 ways to trigger it (both methods, a write to the original field, `addTags()`, and `loadOriginalValues()` from an `edit:input` listener), 150 runs. The first 8 setups were run on the old code too: in Firefox and WebKit the only difference is `state.editing`. With the fix the three engines agree in every case on the tags, `tagify.value`, the field, the `change` events and the next tag typed, and nothing throws.

## Recorded, not coded

- `loadOriginalValues()` without a value reads the original field, and in mix mode the text typed in a tag is written there while typing. That call therefore loads the typed text, as before.
- A `blur` listener that takes the edited tag away, or calls one of the two methods, during the removal in Chromium ends the guard early, or leaves it on after the error it already caused. No known use.
- Escape throws when an `edit:keydown` listener reloaded the field during that key, as before.
- In mix mode a key is followed by a timer of 10 ms that writes the field without a `change`. When one of the two methods is called before it fires, that write takes the place of theirs: the field gets a line break at its end, and `removeAllTags()` fires no `change` and no `remove`. The same without an edit, and before this change, in the three engines.

## Not verified

- Safari and Firefox on a real desktop. The tests ran in Playwright's builds.
- A call during an IME composition in Firefox and WebKit. In Chromium, where a composition can be simulated, the new value is loaded and the next tag is added as usual.

## Open Questions

None.
