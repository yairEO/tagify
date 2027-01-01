# Design

## Cause

`onKeydown` in `src/parts/events.js` reads the text at the key. Once the hook answers, `input.set()` and `addTags()` empty the whole input. In the open list, `onKeyDown` in `src/parts/suggestions.js` does the same through `selectOption()`, and with nothing highlighted it reads the text only after the answer. When typing closed the list meanwhile, `onKeydown` also took the key for its own, so `foo` and the suggestion `foo1` both became tags.

## Decision

- `input.asOnKey()` puts the input back to its text at the key, runs the code of the key as it was, and then puts what the user typed since after whatever is left, such as a completed suggestion. It takes the place of a refused text that is selected (#1843). Both key handlers use it.
- The key acts only when the input still starts with its text, or holds the suggestion that an earlier Tab completed. In any other case it does nothing, and the text stays. Only a suggestion that was picked is still added when the blur has emptied the input, as before.
- The list's handler marks the event (`isListKey`), so that `onKeydown` leaves the key to the list, also when typing has closed it.
- In the list, whether the user typed since is read when `beforeKeyDown` answers. A slow `suggestionClick` hook alone works as before.

## Rejected

- A log of what each key, a delimiter and the blur took from the input (`state.keyChanges`), and a search for the key's text anywhere in the input. It was finished and tested: 45 lines of code added and 10 removed, where this adds 34 and removes 11. All it did more is the first three rows of "Recorded, not coded". The maintainer asked for less code.
- For the second Enter, taking an input that is the end of its text: `banana`, Enter, Enter and then `a` of `apple` saved the tag `a`.
- Splitting the text and passing the part of the key on: the "no match" item read the whole input (`foobar`, and `bar` once more), and a no-break space no longer matched a whitelist item.
- Not emptying the input: the key's text has to go, and a blur caused by a listener would add it again (#1853).
- Emptying the input at the key: a hook that rejects would have to put the text back, and a hook reads the input too.

## Lines per case

Another agent outlined the smallest fix from the issue and the old code alone: about 6 lines in `onKeydown`, without the open list, a refused text and a second key.

| Case | Lines added in `src/`, without comments |
|---|---|
| Enter and Tab without a list | 26 |
| The open list | 8 |
| An earlier Tab, a refused text, select mode, a tag opened for an edit by a listener | 1 to 2 each, in the lines above |

## Recorded, not coded

All with a late `beforeKeyDown` hook:

- When the user types before the key's text, or changes it, Enter does nothing. All the text stays, and a second Enter adds it.
- `foo`, Enter, `bar`, Enter: the tag is `foo`, and `bar` stays in the input until the next Enter.
- `foo`, Tab on the suggestion `foo1`, Enter, `bar`: the tag is `foo`, and `1bar` stays.
- `foo`, Enter, `bar` and then a blur or a delimiter: the tag is `foobar`. It was before too, with `foo` next to it.
- `a`, Enter, a delimiter, `apple`: the late Enter takes the `a` of `apple` for its own, and `pple` stays. Before, `apple` was lost.
- A hook that changes the input's text only after a wait, not at once: Enter does nothing that time, and the text stays. Before, the tag had the text from before.
- A hook that changes the input's text again on each call: Enter and Tab on a suggestion do nothing, and the text stays. Before, the suggestion was chosen.
- Tab completes `foo1`, a comma adds it, and then `foo`, Enter, `1`: the input holds `foo1`, which counts as completed by Tab and is refused as a duplicate, so `foo` is not added. Before, the tag was `foo`.
- Tab in the open list, with nothing highlighted, when a `keydown` listener has emptied the input: the list may stay open. Before, it closed, and the text was added again.
- The list does not open for the text that stays, until the next character.
- A text selected elsewhere in the page at that moment counts as the refused text: what is left in the input gives way.
- When typing opens the list, Enter adds nothing, and the text stays in the input. As before.
- Within 100 ms after typing closed the list, a second Enter puts a line break in the input, which adds all its text (`foobar`). As before.
- With a slow `suggestionClick` hook too, text typed while that one is waited for can move the caret to the end.
- In a shadow root, where a browser may report the host as the place of the selection, a refused text stays with the later text after it.
- In select mode the field keeps its red border for a refused text until the next character.
- The text is put back by script, so undo stops there, and text being composed with an IME at that moment is replaced. Until now it was deleted, except after Enter in an empty input.

## Not verified

- Desktop Safari and iOS. The tests run in Playwright's WebKit.

## Open Questions

None.
