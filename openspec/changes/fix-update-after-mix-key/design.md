# Design

## Cause

After each key in mix mode, `onMixTagsInput()` (`src/parts/events.js`) calls `update({ withoutChangeEvent: true })` from a timer of 10 ms. `update()` (`src/tagify.js`) writes the field at once and leaves the rest (`change`, the persisted data, the callback that fires `remove`) to a second timer of 100 ms, which every new `update()` replaces. So the `update()` of the key replaced the one of a call made in those 10 ms. It also wrote the field again, now with the `<br>` that `onInputDOMChange` had put in the emptied input.

## Decision

The timer of the key compares `debouncedUpdateTimeout` with its value at the key press. When it differs, an `update()` ran since. That one read the input with the key already in it, so that key is saved, and the timer leaves it alone. The rest of the timer (the `input` event, the list) runs as before.

Rejected:

- Clearing the timer of the key in `removeAllTags()`: the `input` event would be lost, and the other three methods would stay wrong.
- Keeping the `change` and the callback of the replaced call inside `update()`: `loadOriginalValues()` relies on the replacement to stay silent, and the field would still get the line break.

## Situations

| Situation | Result |
|---|---|
| Key in the text, or in a tag being edited | both go through the same timer; both repaired |
| `onChangeAfterBlur: true` or `false` | same as the call at another moment |
| Two keys within 10 ms | the first timer saves both keys, the second finds that done (two exceptions: "Recorded, not coded") |
| A key that adds or removes a tag itself | returns before the timer, unchanged |
| Call with `withoutChangeEvent: true` | no `change` (with the default `onChangeAfterBlur`), `remove` fires |
| Normal and select mode | not concerned: this timer is of mix mode |

## Checked

The old and the new code were run side by side in the three engines: six calls (`removeAllTags()` with and without `withoutChangeEvent`, `loadOriginalValues()` with a value and with an empty one, `addTags()`, `removeTags()`), made just before the key, right after it, 50 ms after it and right after a key in an edited tag, with both values of `onChangeAfterBlur`; 144 runs each. With the fix, each call right after a key gives the same field and the same Tagify events as 50 ms after it. The calls 50 ms after the key are unchanged.

## Recorded, not coded

A call made up to 100 ms **before** a key loses its events in the same way: `removeAllTags()` and then a key fires no `remove`, and `change` waits for the blur. There the update of the key is needed, since it saves the typed character, so this fix does not reach it. The behaviour is as before.

Two edits never save themselves in mix mode, at any typing speed and before this change too: text typed once the field holds `maxTags` tags (`onMixTagsInput()` returns before it sets the timer), and the line break of Enter (it waits for the next key). Until now the timer of an earlier key saved such an edit by chance when it came in the same 10 ms. When something else saved the field in between, it no longer does. The repair belongs to those two paths.

## Not verified

- Safari and Firefox on a real desktop, and Android. The tests ran in Playwright's builds.

## Open Questions

None.
