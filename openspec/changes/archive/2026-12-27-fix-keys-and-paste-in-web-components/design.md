# Design

## Cause

Outside a shadow root, the browser reports the web component in place of the field in it, both as the target of an event and as the focused element. Tagify asked whether that element is a form field, and a component is none.

## The situations

Old and new code side by side in Chromium, Firefox and WebKit, with real keys, with Tagify in the page and in a closed shadow root of its own. In the component: `<input>` (text, number, range, checkbox), `<textarea>`, `contenteditable`, a `<button>`, an `<input>` in a component in a component, and an `<input>` in a closed shadow root.

| Situation | Before | After |
|---|---|---|
| navigation keys with the list open, normal and select mode, in a field or editable element | the highlight moves, the field gets no key | the field gets the key, the highlight stays |
| the same on a `<button>`, or in a closed shadow root | the highlight moves | the same |
| paste in a text field or editable element, mix mode | goes into the tag next to the component (Chromium, WebKit) or to the text (Firefox) | the field holds it |
| undo of text typed there, after Tagify changed the text | nothing | undone, and the text of the input stays |
| paste on a focused checkbox or range | goes to the text | nothing (Chromium), or as before (Firefox, WebKit with Tagify in the page), as for a plain one since #1672 |
| paste on a focused `<button>`, or in a closed shadow root | goes to the text, or into the tag | the same |

One case was not seen: the keys in `contenteditable` in select mode in Firefox, where the check's field was gone before the first key, with the old code too (as in #1673).

## Decisions

- **`isFieldInTag` stays as it is.** It says whether something is inside a tag, and the component is. What was wrong is the second question, whether that is a form field, which the two places ask apart.
- **The paste and undo handlers read `e.composedPath()[0]`, the list follows `shadowRoot.activeElement` (`getFocusedInside` in `helpers.js`).** One way for both was tried on paper and fails on each side:
  - `beforeinput` goes to the element whose step the browser is about to undo, which need not have the focus (#1672), so the focus is the wrong question there.
  - The list listens on `window`, where the path leaves out what is in a closed shadow root. With Tagify itself in one, the path would no longer show even a plain field in a tag, which #1673 fixed.
- **`contenteditable` counts in a web component, and not elsewhere in a tag.** Elsewhere its text is part of the text that `onBeforeInput` compares, and a paste left to the browser would bring its formatting into the input (#1672). Text in a shadow root is no part of either.

## Left alone

- A closed shadow root. No script outside can look into it, so Tagify can't tell a field there from a button. The keys and the paste do there what they did.
- A tag whose own element is the web component, with the field in its shadow root. Tagify takes it for a focused tag: Backspace in the field removes the tag. Seen in the three engines, with the old code too; #1758.
- ArrowDown in such a field while the list is closed opens the list in normal and select mode, as for a plain field (`onWindowKeyDown`, #1673). By reading.
- Text dropped on a form field in a tag is refused in mix mode, as for a plain field (#1672). By reading.

## Not verified

Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
