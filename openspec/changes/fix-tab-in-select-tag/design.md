# Design

## Cause

The `Tab` case of `onWindowKeyDown` (`src/parts/events.js`) focuses the text of the value before the browser moves the focus. The browser then goes on from the text, whatever had the focus. From an element after the text (a field in the tag) Tab comes back to it; from one before the text (the ×) Shift+Tab does.

## Decisions

- **The text is still focused first in two cases.** (1) The focus is not inside the tag: `<body>` after Enter ended an edit (#1649), or a field in the header of the list, which stands elsewhere in the page. (2) Tab on the tag itself, which has the focus after a choice with `enforceWhitelist`, and after a saved edit with `a11y.focusableTags`: there it stands for the value, and Tab goes to the next field (#903, #1649).
- **Shift+Tab on the tag itself is left to the browser**: from the text it would return to the × with `a11y.focusableTags`.
- **Removing the case** was rejected for the two cases above.
- **Leaving every key inside the tag to the browser, the tag itself included** (the first version) was rejected: after a choice with `enforceWhitelist`, Tab stopped on the text, and the test of #903 failed.

## The situations

Old and new code side by side in Chromium, Firefox and WebKit, up to five presses of Tab and of Shift+Tab, in the three modes, with and without `a11y.focusableTags`, `userInput: false` and `readonly`; from the text, the tag, the ×, the field, `<tags>` itself and after Enter; with an `<input>`, a `<button>`, an element with `contenteditable`, and nothing in the tag.

- Normal and mix mode: no difference. By reading, one was not in the comparison: in normal mode, with a refused edit open in the first tag, Tab inside another tag no longer jumps to that edit.
- Select mode with an `<input>` in the tag: stuck before, reaches the next field now.
- Select mode with `a11y.focusableTags`: Shift+Tab was stuck on the ×, with the built-in template too. Tab from the ×, which used to skip the text, now stops on it.

## Left alone

Four older faults, all also there without this change:

- The blur of the value's text reads the text of the whole tag, so with a `<button>` or other text in the tag, Tab into the text and on saves that text too: `Ann` becomes `Annedit`.
- When the text was clicked, which starts an edit, Tab to the field in the tag ends the edit and replaces the tag, so the focus is lost to `<body>`. The next Tab reaches the field, and with this change the one after it leaves.
- When the × is the last element of the tag in a custom template, with `a11y.focusableTags`, Tab from it leaves the field, but `onFocusBlur` returns early for a ×: the field keeps `tagify--focus` and its list stays open. Before this change Tab never left such a ×. The built-in template keeps the class the same way with `userInput: false`.
- A Tagify inside the tag of another one stays stuck, as `isBelong` is false for the outer one. By reading.

## Not verified

Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
