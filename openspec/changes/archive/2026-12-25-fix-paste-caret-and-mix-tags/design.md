# Design

Recorded after the code, as `proposal.md` says.

## Causes

- **Shadow root**: `onPaste` and `onEditTagPaste` (`src/parts/events.js`) read the caret with `window.getSelection().getRangeAt(0)`. For a field in a shadow root, Chromium gives a range outside the shadow tree (seen: `BODY`, offset 0), and `injectAtCaret()` of `src/tagify.js` drops a range outside the field.
- **Overwritten tag**: after the insertion, `onPaste` gave the data of the pasted tags to `getTagElms().slice(-tagsData.length)`, the last tags of the field, wherever the paste was.
- **Double insertion**: in mix mode the tags are inside `DOM.input`, so the paste event of a tag being edited bubbles to the input's own `onPaste`.

## Decisions

1. **`getCaretRange(scope)` in `helpers.js`** returns the window's range when it is inside the field, and else asks the shadow root: `ShadowRoot.getSelection()`, which only Chromium has, or `Selection.getComposedRanges(root)` for WebKit. The root is passed by itself, not as `{ shadowRoots: [root] }`: Safari 17 takes only that form, and WebKit's current `DOMSelection.idl` still accepts it. Firefox needs neither.
2. **The shadow root is asked only while the focus is in the field.** The first version did not check it, and a late answer of `hooks.beforePaste` took the focus back from a button.
3. **`placeCaretAfterNode()` uses `collapse()`.** With `addRange()`, WebKit had no caret after a mix-mode paste in a shadow root (CI run 51760652470: `aXb` instead of `aXZb`).
4. **With `pasteAsTags` outside mix mode, `onPaste` inserts at the caret only while the focus is in the field.** Otherwise the pasted text alone becomes the tag. Firefox keeps the old caret and took the focus back; WebKit has no selection while a button has the focus, so `getRangeAt(0)` threw and the paste was dropped (CI run 51761678898).
5. **The step that handed out the tag data is removed, not corrected.** `createTagElem()` has already given each pasted element its data, and `injectAtCaret()` rebuilds `value` from the DOM and updates the field. The zero-width characters around the pasted tags come from `onMixTagsInput`, which runs right after.
6. **`onPaste` returns when the event comes from the tag being edited** (`state.editing.input`).

Rejected:

- **`e.stopPropagation()` in `onEditTagPaste`**, for decision 6: the listeners of the page would no longer see the paste.
- **Returning for a paste from any tag**, for decision 6: a tag that has the focus without being edited may still pass a paste on to the input.
- **Decision 4 also with `pasteAsTags: false`**: the pasted text would be lost, since only the input holds it.

## Answer of the maintainer

On 2026-12-25, asked where the two mix-mode fixes should go: into pull request #1614, not into one of their own. So this change covers more than one cause, against the usual rule of `tagify-openspec`.

## Review (2026-12-25)

`/code-review` ran in a separate context on each of the two commits. The first run had three findings: the focus taken back (decision 2), and the two mix-mode defects, which `origin/next` has outside a shadow root too. The second run had none. Decision 4 and the combined version came after those runs, and are covered by the next one.

A review with the instructions of `ponytail-review` followed on the combined version. It led to two removals, code that repeated what `onMixTagsInput` does and the data that `parseMixTags()` attached to its fragment for the removed step, and to a test of a mention pasted in a shadow root.

## Not fixed here

- In mix mode, a mention pasted with `pasteAsTags` ignores `maxTags`: with `maxTags: 1` and one tag, a second is added. `origin/next` does the same.
- With `pasteAsTags: false`, and in mix mode, a paste whose hook answers after the focus moved to a button may still take the focus back outside a shadow root. The requirement "Tagify never takes the caret or the focus from an element outside it" of the `focus` spec forbids it.
- Other code reads `window.getSelection()` as before, for example the arrow keys in mix mode, and may miss the caret in a shadow root.

## Not verified

- A real Safari: WebKit was tested only as Playwright's build on Linux. ASSUMPTION: Safari 17 behaves the same; check by pasting into a field in a shadow root there.
- In Firefox, inside a shadow root, Enter did not end the edit of a tag (CI run 51760652470). ASSUMPTION: `onEditTagkeydown` reads `e.target` in a timer, when the event already points at the host; check with a test that only edits and presses Enter. The test of this change ends the edit with a blur.

## Open Questions

None.
