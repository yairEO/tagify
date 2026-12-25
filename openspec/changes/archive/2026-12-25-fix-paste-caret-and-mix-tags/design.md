# Design

Recorded after the code, as `proposal.md` says.

## Causes

- **Shadow root**: `onPaste` and `onEditTagPaste` (`src/parts/events.js`) read the caret with `window.getSelection().getRangeAt(0)`. For a field in a shadow root, Chromium gives a range outside the shadow tree (seen: `BODY`, offset 0), and `injectAtCaret()` of `src/tagify.js` drops a range outside the field.
- **Overwritten tag**: after the insertion, `onPaste` gave the data of the pasted tags to `getTagElms().slice(-tagsData.length)`, the last tags of the field, wherever the paste was.
- **Double insertion**: in mix mode the tags are inside `DOM.input`, so the paste event of a tag being edited bubbles to the input's own `onPaste`.

## Decisions

1. **`getCaretRange(scope)` in `helpers.js`** returns a copy of the selected range. It asks `getSelection()` of the field's root, which on a shadow root only Chromium has, or else the window; when that range is outside the field, it asks `Selection.getComposedRanges(root)`, for WebKit. The root is passed by itself, not as `{ shadowRoots: [root] }`: Safari 17 takes only that form, and WebKit's current `DOMSelection.idl` still accepts it. Firefox needs neither.
2. **`onPaste` also saves the caret when the paste happens, and uses it when the input no longer has the focus once `hooks.beforePaste` answers.** Reading it only after the answer had two faults on `origin/next`: the text was lost when another text field had the focus, and a button lost the focus to the field. While the input keeps the focus, the text goes to the caret of the moment, as before: with the saved one, the caret jumped back in front of text typed meanwhile. Without a caret in the input, the text goes to the end.
3. **`placeCaretAfterNode()` uses `collapse()`.** With `addRange()`, WebKit had no caret after a mix-mode paste in a shadow root (CI run 51760652470: `aXb` instead of `aXZb`).
4. **Without the focus in the input, `onPaste` places no caret, opens no list and looks for no mention.** A tag being edited counts as elsewhere. In mix mode it then uses the plain `injectAtCaret()` of `helpers.js`, since the method of the same name places the caret, and leaves out `onMixTagsInput()`, so no `input` event fires. Outside mix mode `input.set()` also clears the placeholder and an outdated suggestion.
5. **The step that handed out the tag data is removed, not corrected.** `createTagElem()` has already given each pasted element its data, and `injectAtCaret()` rebuilds `value` from the DOM and updates the field. The zero-width characters around the pasted tags come from `onMixTagsInput`, which runs right after.
6. **`onPaste` returns when the event comes from the tag being edited** (`state.editing.input`).

Rejected:

- **`e.stopPropagation()` in `onEditTagPaste`**, for decision 6: the listeners of the page would no longer see the paste.
- **Returning for a paste from any tag**, for decision 6: a tag that has the focus without being edited may still pass a paste on to the input.
- **Reading the caret after the answer, and only while the focus is in the field** (the earlier versions of the pull request): it kept the focus where it was, but lost the text with `pasteAsTags: false` and in mix mode.
- **A focus check inside the method `injectAtCaret()`**, for decision 4: programs call it from a button, for example an emoji picker, and may count on the caret going back. That is public behaviour to ask the maintainer about.

## Answer of the maintainer

On 2026-12-25, asked where the two mix-mode fixes should go: into pull request #1614, not into one of their own. So this change covers more than one cause, against the usual rule of `tagify-openspec`.

## Review (2026-12-25)

`/code-review` ran in a separate context on each of the two commits. The first run had three findings: the focus taken back (decision 4), and the two mix-mode defects, which `origin/next` has outside a shadow root too. The second run had none. The combined version came after those runs, and is covered by the next one.

A review with the instructions of `ponytail-review` followed on the combined version. It led to two removals, code that repeated what `onMixTagsInput` does and the data that `parseMixTags()` attached to its fragment for the removed step, and to a test of a mention pasted in a shadow root.

The maintainer then asked how good the fixes are. A run of a late answer in every mode showed the two faults of decision 2, which this file had listed as not fixed, and decisions 2 and 4 were made. `/code-review` on that version had nine findings: six are fixed (the caret after text typed meanwhile, the order of two pastes while the focus stays, a tag being edited, the placeholder, the outdated suggestion, the list of a mention) and three are below. A second run had five: three are fixed (the caret of an edited tag with `pasteAsTags`, the class of an empty field after an ordinary paste, which the first form had broken, and a stale `state.tag`) and two are below.

## Not fixed here

- In mix mode, a mention pasted with `pasteAsTags` ignores `maxTags`: with `maxTags: 1` and one tag, a second is added. `origin/next` does the same.
- After a late answer without the focus: a second pending paste at the same caret goes in before the first; what a program inserts next in mix mode goes in before the pasted text; and with `allowCaretBetweenTags` and `addTagOnBlur: false` the text goes to the end when the blur moved the input. Nothing is lost in any of them.
- After a late answer without the focus, in mix mode with `pasteAsTags`: a tag that lands right after a line break and before text makes `onInputDOMChange()` place the caret in the field. It does so for every such tag, whatever added it.
- In select mode with `pasteAsTags: false`, when the blur has selected the typed text, the text of a late answer goes into the input, which is hidden until the value is removed.
- In mix mode, a paste that found no caret in the input and is answered after the focus left still takes the focus. ASSUMPTION: only a paste event sent by a program, or a Safari before 17 in a shadow root, gets there.
- Other code reads `window.getSelection()` as before, for example the arrow keys in mix mode, and may miss the caret in a shadow root.

## Not verified

- A real Safari: WebKit was tested only as Playwright's build on Linux. ASSUMPTION: Safari 17 behaves the same; check by pasting into a field in a shadow root there.
- In Firefox, inside a shadow root, Enter did not end the edit of a tag (CI run 51760652470). ASSUMPTION: `onEditTagkeydown` reads `e.target` in a timer, when the event already points at the host; check with a test that only edits and presses Enter. The test of this change ends the edit with a blur.

## Open Questions

None.
