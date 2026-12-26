# Design

## Cause

`onWindowKeyDown` and the list's `onKeyDown` listen on `window`. There, for a field in a shadow root, `document.activeElement` and `e.target` are both the host, so neither handler sees the focused tag or ×. `setReadonly` in `src/tagify.js` reads `document.activeElement` too, to end an open edit.

## Decisions

- **Read the focus from the field's own root**, `DOM.scope.getRootNode().activeElement`, as `src/parts/suggestions.js` already does after a choice. `e.composedPath()[0]` was rejected: it does not reach into a closed shadow root.
- **Fix both handlers together.** With only `onWindowKeyDown` fixed, one Backspace on the tag `a` of `a, b, c` with the list open removed `a` and `c` (tried in Chromium).
- **Close the list before Backspace or Delete on the × of the last tag moves the focus to the input.** The list's handler runs after `onWindowKeyDown`, for the same key, and finds the focus in an empty input. While the removed tag is still in the DOM, for its transition, only the same tag is removed again; without a transition the tag before it was removed too. This happened in the page already, but the fix would have brought it to the shadow root, where the stylesheet is often still loading when Tagify reads the transition's duration. The list closes by itself when the focus leaves a tag.
- **In a locked field, Enter, Backspace and Delete on a focused tag do nothing.** Its tags keep their `tabindex` (their × is hidden), and Enter edited them. In a disabled field Backspace and Delete removed them. #1195 already says that keys do neither in a read-only field; its test does not set `a11y.focusableTags`. Backspace and Delete are still kept from the browser, now also in a read-only field: Playwright's WebKit goes back a page on Backspace.
- **In select mode, Enter on a value that cannot be edited opens the list.** Its edit did that too, and only the edit is unwanted.
- **Enter edits only what a double-click edits.** It ignored `editTags: false`, `userInput: false` and a read-only tag, and the fix would have brought that into the shadow root.
- **`setReadonly()` blurs only when it locks, or lifts a lock.** The blur is there to end an edit. It stays when a lock is lifted: a field created locked has no focus listeners until then, so with the focus kept its list would ignore the keys. With the focus now found in a shadow root, `setDisabled(false)` on every render of a component would have interrupted the user there, as it did in the page.

## Found and left alone

All were seen in the three engines, in the page and before this change. Each has another cause, so none is fixed here. In a shadow root the first three now behave as in the page.

- Enter on a focused tag or × with the list open also adds the highlighted suggestion (#1634).
- In select mode, Enter or Space on the × removes the value and leaves the focus nowhere. Backspace moves it to the input (#1635).
- With `userInput: false`, ArrowDown does not reopen a list that Escape closed. In a shadow root it did until now (#1636).
- With the list open, Backspace in a field of its own inside a tag (a custom template) removes the last tag (#1633).

- In a field disabled after its creation, the keys still open the list and add a suggestion. A list that was open when the field was locked stays usable while a × has the focus (#1645).

## Not verified

- Safari and Firefox on a real desktop. The tests ran in Playwright's builds.
- Keys pressed in the input no longer reach the `switch` of `onWindowKeyDown` in a shadow root. With the default settings that made no visible difference: Tab, Shift+Tab, ArrowDown and Backspace gave the same result before and after (Chromium).

## Open Questions

None.
