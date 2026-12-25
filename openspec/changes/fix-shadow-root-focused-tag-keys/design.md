# Design

## Cause

`onWindowKeyDown` and the list's `onKeyDown` listen on `window`. There, for a field in a shadow root, `document.activeElement` and `e.target` are both the host, so neither handler sees the focused tag or ×.

## Decisions

- **Read the focus from the field's own root**, `DOM.scope.getRootNode().activeElement`, as `src/parts/suggestions.js` already does after a choice. `e.composedPath()[0]` was rejected: it does not reach into a closed shadow root.
- **Fix both handlers together.** With only `onWindowKeyDown` fixed, one Backspace on the tag `a` of `a, b, c` with the list open removed `a` and `c` (tried in Chromium).
- **Close the list before Backspace or Delete on the × of the last tag moves the focus to the input.** The list's handler runs after `onWindowKeyDown`, for the same key, and finds the focus in an empty input. While the removed tag is still in the DOM, for its transition, that does no harm; without a transition the tag before it was removed too. This happened in the page already, but the fix would have brought it to the shadow root, where the stylesheet is often still loading when Tagify reads the transition's duration. The list closes by itself when the focus leaves a tag.

## Found and left alone

- `setReadonly(true)` during the edit of a tag in a shadow root does not end the edit, as it does in the page: it reads `document.activeElement` (`src/tagify.js`). Seen in Chromium. No key is involved.
- Enter on a focused tag with the list open adds the highlighted suggestion and edits the tag, in the page and in a shadow root. Seen in Chromium. In the page nothing changes; in a shadow root it only added the suggestion.

## Not verified

- Safari and Firefox on a real desktop. The tests ran in Playwright's builds.
- Keys pressed in the input no longer reach the `switch` of `onWindowKeyDown` in a shadow root. In normal mode that made no visible difference: Tab, Shift+Tab, ArrowDown and Backspace gave the same result before and after (Chromium).

## Open Questions

None.
