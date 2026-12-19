# Design

## Context

In mix mode the tags are elements inside the contenteditable `DOM.input`, between text nodes, and the content ends with a `<br>` that is not part of the text (`.agents/skills/tagify-internals/MIX-MODE.md`). `addTags()` hands mix mode to `addMixTags()` (`src/tagify.js`):

- With a `prefix` in the data, or a tag being typed (`state.tag`), `prefixedTextToTag()` makes one tag: it swaps the typed `@text` for it (`replaceTextWithNode`) or appends it to the input. A suggestion chosen from the list and a value ended with a delimiter take this path too.
- Otherwise each tag goes into a fragment, followed by `insertAfterTag()`, and `appendMixTags()` puts the fragment at the caret saved in `state.selection` (by `dropdown.show()` and on blur), or appends it to the input.
- `injectAtCaret()` inserts any node at the saved caret, or hands it to `appendMixTags()` when there is none.

## Causes and decisions

### 1. `addTags()` in a focused field throws (row 15 of "mix-mode, batch 1" of `scenarios.md`)

`appendMixTags()` without a saved caret focused the input, read the selection, and called `range.setStart(this.DOM.input, range.endOffset)`. `endOffset` belongs to the container of the caret, usually a text node, so it counts characters, and `setStart` reads it as an index among the children of the input: `IndexSizeError` when it is larger than their number. Then it appended the node anyway, after the `<br>`. In a focused field the caret is saved only when the list opened, so `addTags()` from a keyboard shortcut or a button that does not take the focus hit this.

**Decision.** `appendMixTags()` saves the caret of the moment (`setStateSelection()`) when no caret is saved and the selection is inside the input, and inserts there with `injectAtCaret()`, as for a saved caret. The two lines with `setStart` and `setEnd` go: they only prepared the throw.

`injectAtCaret()` without a saved caret hands its node to `appendMixTags()`, so in a focused field it now inserts at the caret as well, as its README row says ("at last caret position"), instead of after the `<br>`. The paste path passes a range and does not reach `appendMixTags()`.

### 2. A field that never had the focus (decision 47, #709)

`appendMixTags()` and `prefixedTextToTag()` appended with `this.DOM.input.appendChild()`, after the `<br>`, which `getMixedTagsAsString()` writes as a line break. Both now insert before the last child when it is a `<br>`, so the tag follows the text on the same line. `appendMixTags()` still moves the focus into the input and the caret after what it inserted, as today (answer 4); `prefixedTextToTag()` still does not focus the input.

`prefixedTextToTag()` also called `update()`, which writes the field, before `insertAfterTag()` inserted the no-break space after the tag, so the field lacked that space until the next change. `update()` now runs after it. The pinned test "with the list turned off, leaves Enter to the program, whose addTags() replaces the typed value" said so in a comment and asserted the field without the space: the fix gives it the space.

*Rejected: `setRangeAtStartEnd()` or `placeCaretAfterNode()` to find the end.* Neither inserts; the end of the text is a place among the children, and the `<br>` is the one node to skip.

### 3. A Node as `mixMode.insertAfterTag` (decision 42; answer 3)

`applySettings` merges the settings with `extend()`, whose `copy()` recurses into whatever `isObject()` (`src/parts/helpers.js`) accepts, a Text node included, and makes it a plain object. `insertAfterTag()` passed that to `insertBefore`, which throws a `TypeError`. `applySettings` already puts `dropdown.appendTarget` back from the given settings after the merge ("a DOM node does not survive the copy"); it now does the same for a Node in `mixMode.insertAfterTag`.

A Node can be in one place only: a second tag would move it away from the first. `insertAfterTag()` now inserts a copy (`cloneNode(true)`) when the node comes from the setting. A node given as its second argument is inserted as it is, since the caller may hold it (the FAQ recipe places the caret after what `insertAfterTag()` returns).

*Rejected: make `isObject()` refuse DOM nodes.* It decides what `normalizeTags`, the whitelist and `concatWithoutDups` treat as an object, in every mode: a larger change than one setting needs.

### 4. The `add` event (answer 1, answer 2)

`prefixedTextToTag()` triggered `add` with `{tag: newTag, data: tagData}`, where `newTag` is the `{tagElm, tagData, aggregatedInvalidInput}` object of `prepareNewTagNode()`, and `tagData` the data as given, before `transformTag`. `appendMixTags()` triggered one `add` with `{tags}`: the `{tagElm, tagData}` objects of `addMixTags()`, or the elements that `injectAtCaret()` inserted.

**Decision.** Both fire `add` once for each tag with `{tag, index, data}`, as `addTags()` does in normal mode: the element, `getTagIdx(tagData)`, and the data the tag was made of (`newTag.tagData`, after `transformTag`). `appendMixTags()` fires nothing for a node of `injectAtCaret()`, which inserts any node and fired nothing when the field had a caret.

The order of the events is unchanged: `appendMixTags()` fires after `update()`, `prefixedTextToTag()` after `postProcessNewTagNode()`, so a refused tag still fires `invalid` before `add` (decision 55).

### 5. `parseMixTags()` on a field that has tags (answer 5)

`parseMixTags()` pushed each new tag onto `this.value` without emptying it; `loadOriginalValues()` empties it first with `removeAllTags()`, a direct call did not. With `duplicates: false` (the default) a tag already in `this.value` was refused and written back as raw text. It now sets `this.value = []` before it reads the text, unless `skipDOM` (the paste path, which adds to the content). It still fires no `add`, `remove` or `change`, as on an empty field.

Emptying `value` showed a second cause. `innerHTML` replaces the trailing `<br>` with the rest, and the MutationObserver's `onInputDOMChange` (`src/parts/events.js`) removes the last tag of the input whenever a removed node is a `<br>` and that last child is a tag. That branch is meant for a user who deletes the line break after a tag that ends the text. So `parseMixTags()` of a text that ends with a tag, on a field that had content, lost that tag: on today's code the element stays and `tagify.value` and the field drop it ("Evidence"). The branch now also requires that the removed `<br>` came right after that tag (`record.previousSibling == lastInputChild`). A content replaced as a whole is one record whose `previousSibling` is `null`.

*Rejected: end the new content with a `<br>` when the old content ended with one, as `loadOriginalValues()` ends it.* `getMixedTagsAsString()` writes it as `\r\n`, and "FAQ: Writing to tagify textarea, parseMixTags() of a saved text on a textarea that already holds the saved text shows its text and its tags", which pins the field to the saved text, fails in the three engines. Ending every content with one would also change what "parseMixTags() and getMixedTagsAsString() are inverse" pins (not run).

### 6. A caret that moved, and a tag being edited (the ponytail review, 2026-12-18)

A review with `/ponytail:ponytail-review` after the archive found two faults of section 1, each confirmed by a test in the three engines:

- **The saved caret won over the caret of the moment.** `appendMixTags()` used `state.selection` whenever it was set, and every insert sets it (`injectAtCaret()` saves the caret after inserting), as do the list and the blur. A `Range` from `getRangeAt(0)` stays where it was when the user moves the caret, so a second `addTags()` after the caret moved went next to the first tag. `injectAtCaret()` without a range read `state.selection` the same way.
- **The caret in the text of a tag being edited counted as a caret in the input**, so `addTags()` during an edit put the new tag inside the edited one. With the list shown during the edit, the saved caret is inside that text too, which nested the tag on `next` already.

**Decision.** One method, `getMixInsertRange()`, says where a node added without a range goes, and `injectAtCaret()` and `appendMixTags()` both ask it: the caret of the moment, saved first with `setStateSelection()`, or else the caret saved last, each only when its start is in the input and not inside a tag; otherwise `null`, the end of the text. A caret saved outside the field therefore sends the node to the end of the text, where `injectAtCaret()` inserted nothing before (finding 4 of that review). An explicit `range` of `injectAtCaret()` is used as before, with its check against `DOM.scope` ("#1466 injectAtCaret() with a range outside the field inserts nothing").

## Evidence

Run on 2026-12-17 in Playwright's Chromium, Firefox and WebKit, on `origin/next` at f33941d9 (with `reference/01-fix.patch` where it says so):

| What was run | Result |
|---|---|
| Copies of the three spec files with every mark made a no-op, the 5 tests of the marks, on today's code | 15 failed (5 tests × 3 engines), each for the reason of its mark |
| The 17 added tests without marks, with the four spec files, on today's code | the 17 failed in the three engines (51), each for the reason now in its mark; 964 passed, 2 skipped |
| The plan commit's state (marked), `mix-mode`, `events`, `recipes` and `api` specs | 1,203 passed, 6 skipped |
| `parseMixTags('x [[{"value":"a"}]]')` on a textarea holding `hi`, on today's code | in the three engines the tag element is shown, `tagify.value` is `[]` and the field is `x \n` |
| A first version of the fix, the same four files | 11 failed: the second cause of section 5 (two `parseMixTags()` rows); a plain space where the marked "adds the tag at the caret of the focused field" expects the no-break space, an error of the test hidden by its throw, corrected in the plan commit; the "start" row in Chromium ("Left out"); and the pinned test of section 2 |
| The fix with a `<br>` that ends the new content (rejected above) | the FAQ test fails in the three engines: the field gets a trailing line break |
| `reference/01-fix.patch`, the same four files | 1,203 passed, 6 skipped |
| `reference/01-fix.patch`, the whole suite in the three engines | 3,997 passed, 68 skipped; no marked test passed unexpectedly |
| `reference/01-fix.patch` with one part broken on purpose, the tests matching `given as a Node\|parseMixTags\(\)` in the three engines | without the copy of the Node: "…follows each of two tags added with addTags()" fails (3); without the condition in `onInputDOMChange`: the `duplicates: true` row (3) and the "twice" row in WebKit fail; without emptying `value`: the 3 `parseMixTags()` rows and the FAQ row fail (12) |
| A review of the diff by an agent that did not write it, by reading, with `.agents/skills/tagify-review/SKILL.md` | no defect in the code; 3 README sentences and 2 release-notes sentences that claimed too much (corrected); one rule no test pinned, that a node given as the second argument of `insertAfterTag()` is not copied (patch 03 adds the test); the rest under "Left out" |
| The test of patch 03 | passes in the three engines; fails in the three when `insertAfterTag()` always copies |
| `transformTag` upper-casing the value, a suggestion chosen with Enter and `addTags(['bart'])`, on the branch, in Chromium | `e.detail.data.value` of the two `add` events is `HOMER` and `BART` |
| "injectAtCaret() puts a tag at the caret of the focused field, and fires no "add"", added after the proof | fails on `origin/next`'s `src/` with `IndexSizeError` in the three engines; on the branch 30 passed (10 times in each engine) and 10 passed against the bundle |
| 12 user edits around a tag that ends the text (2026-12-18), with a probe in `onInputDOMChange` that records each time the condition of 2021 (without `record.previousSibling`) holds, run with that condition and with the narrowed one, in the three engines: a tag alone on a new line with the caret after it and Backspace (the case its comment names), Delete, Backspace twice, Backspace before the tag; a tag at the end of a line with Backspace, Enter then Backspace once and twice, Enter then undo; select all then Backspace or cut; text after a tag on its own line removed with Backspace; two lines of tags with Backspace | the condition of 2021 holds in none of the 72 runs, and every result is the same under both conditions: since #1482, `onKeydown` removes a tag next to the caret before the browser edits the content. So no user edit tried reaches the branch, only `parseMixTags()` did, and no test can pin the narrowing; "#1482 Backspace on a new line after a tag on its own line removes the line break and then the tag" pins the outcome of the case it was written for |
| `/ponytail:ponytail-review` of #1601 by a fresh agent, by reading | the two faults of section 6, a caret saved outside the field that `injectAtCaret()` ignored, and 3 smaller points (a backward selection made by script, the end-of-text code written twice, `addTags()` with a `prefix` adding only the first tag, which was so before) |
| The 5 tests of section 6 on the branch before it (a680be51) | the 15 runs fail in the three engines: the second tag next to the first, `x` inside `a` (its text `ax `), nothing inserted for a caret saved outside |
| A second review of section 6 by an agent that did not write it, by reading, with `.agents/skills/tagify-review/SKILL.md` | no fault in the code; one new reach (below, "Left out"); 2 README rows and 1 release-notes line that said too little or too much, corrected |
| Section 6, the four spec files in the three engines; the whole suite in Chromium | 1,224 passed, 6 skipped; 1,344 passed, 18 skipped |
| Section 6 with one part broken on purpose: no caret of the moment; no check for a tag; a saved caret taken anywhere | each fails its own tests in the three engines (6 runs each) |
| `pnpm run test:fix` at `cf3d6451`, after section 6 and its review, with 15 titles and 10 repeats | `The fix is proven`: 1,320 runs of the 33 tests of the titles, then 5,363 passed and 85 skipped in the three engines and against the bundle |
| `next` moved by 2 commits (tests of the browser's undo and redo, with 3 new marks); the branch rebased onto ca18fefb without a conflict | marks: 15 on `next`, 12 with this change |
| `pnpm run test:fix` at `25e4093a`, the rebased branch, first run | not proven: the machine slept for about 12 hours during its repeats, and Firefox closed under 2 tests in their setup (`page.goto` and `page.evaluate` of `mount()`: target closed), before they reached Tagify |
| `pnpm run test:fix` at `25e4093a`, run again | `The fix is proven`: 1,320 runs of the 33 tests of the titles, then 5,423 passed and 93 skipped in the three engines and against the bundle |
| `pnpm run test:fix` at `53e4f26e`, with the 12 titles of task 3.1 and 10 repeats | `The fix is proven`: 1,080 runs of the 27 tests of the titles, then 5,339 passed and 85 skipped in the three engines and against the bundle |

Every added test fails today. Every part of the patch is pinned by a test that fails without it.

## Left out

- **Chromium types before the no-break space after `addTags()` at the very start of the text.** The MutationObserver puts a zero-width space before a tag that becomes the first node, after `placeCaretAfterNode()` placed the caret, and Chromium then types between the tag and the space. Firefox and WebKit type after it. A saved caret at the start does the same today. The row keeps a mark narrowed to Chromium.
- **The order of `tagify.value` for a tag typed before another tag.** `prefixedTextToTag()` appends to `value` (`postProcessNewTagNode()`), so its `index` is that of the end of `value`, not of its place in the text. As today.
- **`addTags()` with a `prefix` on a field that never had the focus** does not move the focus into it, unlike `addTags()` without one. As today.
- **`createInvalidTags: false`** still makes `addMixTags()` and `prefixedTextToTag()` read `.tagElm` of nothing, and throw on a refused value (`tagify-internals`, "Known gaps").
- **What the review found that was there before, or is suspected without a test that can show it** (2026-12-18):
  - `getMixInsertRange()` takes the selection in the input for the caret of a focused field without checking the focus. A browser that keeps the selection after the focus moved (suspected: Firefox) then gets its caret placed in the input; the code before also took the focus there (`DOM.input.focus()`).
  - `prefixedTextToTag()` places the caret from a timer, after `add`, so a listener of `add` that focuses another field loses its caret. As before.
  - A Node from another frame fails `instanceof Node`, and the merge still flattens it.
  - The end of the text takes the focus (`appendMixTags()` calls `DOM.input.focus()`), also from another field, against the rule of `tagify-internals` that Tagify never takes the focus from an element outside it. It did so before for a field without a caret (answer 4); section 6 adds one more way there, `injectAtCaret()` with a caret saved outside the field, which inserted nothing before.
  - `injectAtCaret()` without a range in normal or select mode now uses a saved caret only inside `DOM.input`, not elsewhere in `DOM.scope`; no caller in `src/` does this (the paste paths pass a range).
  - In a shadow root, `window.getSelection()` does not reach the input in Chromium (suspected, from the review), so every add goes to the end of the text. As before.
  - After `addTags()` during an edit of a tag, the edit ends, and what the user types next goes into the text, not into that tag (suspected).
  - Text or tags selected in a focused field are replaced by the tag (`range.deleteContents()` in `injectAtCaret`), and the tags removed that way fire no `remove`. A selection saved on blur did the same before.
  - A tag given with a `prefix` to a focused field goes at the end of the text and takes the caret there, not at the caret.
- **The trailing line break of the field** (#983) stays: the `<br>` that ends the content is written as `\r\n` once Tagify adds it.

## Not verified

- **Desktop browsers and mobile**: everything ran in Playwright's builds.
- **A Node other than a Text node** as `insertAfterTag` (an element): read, not tested. `cloneNode(true)` copies its children, not its listeners.
- **The React wrapper**: not run.

## Release notes

Changed after the ponytail review of 2026-12-18 (the first fix, and the line on a tag being edited): to be confirmed again. Before that, confirmed by the maintainer on 2026-12-18, after a check of every line against the code, which split the first item, added `injectAtCaret()` to the first fix, and removed three claims that were not true everywhere.

> **Breaking**
> - **Mix mode: `add` fires once for each tag, with the tag element and its data**, as in normal mode: `e.detail.tag` is the tag element, `e.detail.index` its position in `tagify.value`, and `e.detail.data` its data after `transformTag`. The `onAdd` prop of the React wrapper gets the same event. Before:
>   - `addTags()` and `addMixTags()` fired a single `add` for all the tags they added, with `e.detail.tags`, a list of `{ tagElm, tagData }` objects, instead of `tag`, `index` and `data`. Read `e.detail.tag` and `e.detail.data` instead.
>   - For a tag typed after the `pattern` character, chosen from the suggestions, or given to `addTags()` with a `prefix`, `e.detail.tag` was an internal object instead of the element, `e.detail.data` was the data as given (before `transformTag`), and there was no `e.detail.index`.
> - **`injectAtCaret()` no longer fires `add`.** Before, it fired `add` (with `e.detail.tags`) for an element it inserted into a field without a saved caret position, and nothing otherwise. To add a tag with its event, use `addTags()`.
>
> **Fixed** (all in mix mode)
> - **`addTags()`, `addMixTags()` and `injectAtCaret()` add at the caret in the field, wherever the user moved it.** Without one they use the caret Tagify saved last in the field (when the field lost the focus, while the suggestions list was shown, or after an earlier add), and otherwise add at the end of the text, moving the focus into the field. Before, a saved caret was used even after the user had moved the caret, so a second tag landed next to the first one; without a saved caret they threw an `IndexSizeError` (`addTags()` then listed the tag in `tagify.value` without showing it) or put the tag on a new line at the end; and `injectAtCaret()` inserted nothing when the saved caret was outside the field. A tag given with a `prefix` takes the place of the value being typed after the `pattern` character, if there is one, and otherwise still goes at the end of the text.
> - **A tag added while another tag is being edited is no longer put inside that tag.** Before, it was when the suggestions had been shown during the edit.
> - **A tag added to a field without a caret, such as one that never had the focus, goes right after the text, on the same line** (#709). That holds for `addTags()`, `addMixTags()` and `injectAtCaret()`, and for a tag given with a `prefix`. Before, a line break came before it.
> - **`mixMode.insertAfterTag` given as a DOM node works**: each tag is followed by its own copy of the node (`cloneNode(true)`, which does not copy event listeners). Before, adding a tag threw a `TypeError`.
> - **`parseMixTags()` replaces the tags of the field together with its text.** Before, on a field that already had tags, the old tags stayed in `tagify.value`, and a tag that was already there appeared as raw text (`[[{"value":"a"}]]`) unless `duplicates: true`. On any field that had content, a tag that ended the new text was dropped from `tagify.value` and from the textarea while it still showed. As before, it fires no `add`, `remove` or `change`.
> - **The textarea gets the `mixMode.insertAfterTag` text after a new tag (a no-break space by default) as soon as the tag is added.** Before, for a tag chosen from the suggestions, or added by `addTags()` while a value was being typed or with a `prefix`, it reached the textarea only with the next change.

## Answers of the maintainer

On 2026-12-17 the maintainer took the six recommendations:

1. In mix mode every added tag fires its own `add` with `tag`, `index` and `data`; `detail.tags` goes.
2. `injectAtCaret()` never fires `add`.
3. A Node given as `insertAfterTag` is copied for each tag.
4. On a field that never had the focus the tag goes at the end of the text, before the trailing line break, followed by `insertAfterTag`; adding still moves the focus into the field, as today.
5. `parseMixTags()` on a field with tags replaces them, and fires no `add`, `remove` or `change`.
6. `test:fix` repeats the tests of the title 10 times instead of 20, changed in this pull request (its own commit).

## Open Questions

None.
