# Design

## Cause

After a key in mix mode, a timer of 10 ms in `onMixTagsInput()` (`src/parts/events.js`) calls `update()`, which writes the field.

- `onMixTagsInput()` returned at `hasMaxTags()` before it set that timer. Enter inserts its `<br>` in `onKeydown()`, so no `input` event follows and nothing set it (#1664).
- `update()` (`src/tagify.js`) leaves `change` and the callback that fires `remove` to a timer of 100 ms, which every new `update()` replaces. The one of the key replaced the one of the call before it (#1665).

## Decisions

- **One function, `saveMixKey()`, sets the timer**, called before the check of `maxTags` and after Enter's `<br>`. Not at once: `onInputDOMChange` tidies the line breaks right after the key, and the field must hold the result.
- **The timer keeps its 10 ms.** The maintainer asked whether something better exists, and two were tried in the three engines. A microtask runs between two `input` listeners in Chromium and WebKit, so what a listener of the program then makes of the text (an emoji for `:)`) is shown but not saved. A timer without a delay runs before a timer that such a listener sets. The 10 ms cover such a timer nearly always (239 of 240 runs), so no test holds them to it. Both also need a second save for Backspace on Android, whose tag goes only once the `beforeKeyDown` hook has answered. What they would win: a blur within 10 ms of the key fires its `change` at once. No user is that fast, and the text is saved either way.
- **The save of a key repeats the arguments of the update it replaces** (`pendingUpdate`). Rejected: keeping them in `update()` for every caller. Select mode calls `removeAllTags()` for each choice, and relies on the next update to drop the `remove`.
- **`loadOriginalValues()` passes `withoutChangeEvent` to `removeAllTags()`**: after a load of an empty value, a key within 100 ms would otherwise take over a `change` that the load never meant to fire.
- **A paste clears `pendingUpdate`**: `injectAtCaret()` runs a plain `update()` just before the save, which used to cancel its `change`. Pasted text goes on firing `change` on the blur. With `maxTags` reached a paste used to fire it at once; now it waits for the blur there too.
- **A key typed in a tag being edited saves nothing.** The first version did not have this, and `/code-review` found what it led to: `onEditTagInput()` writes the half-typed text into the data of the tag, so that text was saved, and Escape does not write the field again. The form then submitted a text the user had dropped. Below `maxTags` this was so before this change; at the limit the old early return hid it. The end of a confirmed edit saves it, as in normal mode. The key is told apart by its target inside `state.editing.input`, the text of the tag. (That was its first `contenteditable` element, which in a custom template may be another one; it now comes from `getTagTextNode()`. The paste in a tag being edited reads it too.) Neither alone is enough: a refused edit stays open while the user types in the text around it, and a custom template may have a field of its own in a tag, whose data a program sets while the user types there.
- **No `input` event once `maxTags` is reached**, as before: the README describes it as "when a tag is being typed".

## Situations

Old and new code side by side in the three engines, 133 each: 7 settings (default, `maxTags` 0 and 1, both values of `onChangeAfterBlur`, with and without a list) and 19 actions (a key, Enter once, twice, before a tag and before undo, deleting text and everything, a paste, a mention, an edit with and without a change, and a key right after `removeAllTags()`, `addTags()` and `loadOriginalValues()`). The differences are those of the two issues, `addTags()` right before a key, which now also keeps its `change`, and the paste above, found this way. One more, in Chromium only, is a race of the comparison itself: Enter in an edited tag with an open list.

A second comparison covered editing: 4 settings and 7 actions (Escape, fast typing, Enter, a click outside, the old text typed back, a paste, and typing in the text while a refused edit is open). The field now holds the old text while the edit is open and after Escape, and the new one once it is confirmed. With `onChangeAfterBlur: false`, `change` therefore fires for the confirmed text, no longer for the half-typed one.

## Recorded, not coded

`addTags()` followed within 100 ms by a key that deletes a tag still fires `change` on the blur: that key saves by another path, and its own `change` waits for the blur too.

A program that empties the field in its own `keydown` listener for Enter, as a chat box may, and does not reject `beforeKeyDown`: Tagify then still inserts its line break, as before, and that line break is now in the field too.

A key followed within 10 ms by the blur is saved, and its `change` waits for the next one. Typed text already did this.

## Not verified

Safari and Firefox on a real desktop, and Android. The tests ran in Playwright's builds.

## Open Questions

None.
