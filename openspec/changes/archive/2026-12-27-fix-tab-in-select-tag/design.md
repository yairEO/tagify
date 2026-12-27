# Design

## Cause

The `Tab` case of `onWindowKeyDown` (`src/parts/events.js`) focuses the text of the value before the browser moves the focus. The browser then goes on from the text, whatever had the focus. From an element after the text (a field in the tag) Tab comes back to it; from one before the text (the ×) Shift+Tab does.

## Decisions

- **The text is still focused first in two cases.** (1) The focus is not inside the tag: `<body>` after Enter ended an edit (#1649), or a field in the header of the list, which stands elsewhere in the page. (2) Tab on the tag itself, which has the focus after a choice with `enforceWhitelist`, and after a saved edit with `a11y.focusableTags`: there it stands for the value, and Tab goes to the next field (#903, #1649).
- **Shift+Tab on the tag itself is left to the browser**: from the text it would return to the × with `a11y.focusableTags`.
- **Removing the case** was rejected for the two cases above.
- **Leaving every key inside the tag to the browser, the tag itself included** (the first version) was rejected: after a choice with `enforceWhitelist`, Tab stopped on the text, and the test of #903 failed.

- **A × that loses the focus to an element outside the field now ends the focus state** (`onFocusBlur`), in every mode. In a custom template that puts the × last, Tab can only now leave from it, and the list stayed open: Enter in the next field would have replaced the value. A × that loses the focus inside the field, or to nothing (the click that removes its tag), changes nothing, as before. The rest of `onFocusBlur` (`blur`, adding the text) stays skipped for a ×: `blur` already fired when the focus came to the ×, and adding the text could put back a value whose removal waits for a `beforeRemoveTag` hook that focuses a dialog. A version that ran it was rejected in review. The same line repairs the built-in template with `userInput: false`, where the field kept `tagify--focus`.

## The situations

Old and new code side by side in Chromium, Firefox and WebKit, up to five presses of Tab and of Shift+Tab, in the three modes, with and without `a11y.focusableTags`, `userInput: false` and `readonly`; from the text, the tag, the ×, the field, `<tags>` itself and after Enter; with an `<input>`, a `<button>`, an element with `contenteditable`, and nothing in the tag.

- Normal and mix mode: Tab goes where it went. Where it leaves the field from a ×, as in mix mode after a last tag, the focus state now ends. By reading, one was not in the comparison: in normal and mix mode, with a refused edit open in the first tag, Tab inside another tag no longer jumps to that edit.
- Select mode with an `<input>` in the tag: stuck before, reaches the next field now.
- Select mode with `a11y.focusableTags`: Shift+Tab was stuck on the ×, with the built-in template too. Tab from the ×, which used to skip the text, now stops on it.

## Left alone

Four older faults, all also there without this change:

- The blur of the value's text reads the text of the whole tag, so with a `<button>` or other text in the tag, Tab into the text and on saves that text too: `Ann` becomes `Annedit`.
- When the text was clicked, which starts an edit, Tab to the field in the tag ends the edit and replaces the tag, so the focus is lost to `<body>`. The next Tab reaches the field, and with this change the one after it leaves.
- A Tagify inside the tag of another one stays stuck, as `isBelong` is false for the outer one. By reading.
- Tab from a last × to the browser's own toolbar (the field is the last on the page) gives no `relatedTarget`, as does a window switch: the list stays open. By reading.

## Not verified

Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
