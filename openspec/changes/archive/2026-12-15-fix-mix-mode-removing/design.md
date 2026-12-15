# Design

## Context

See `proposal.md` for the motivation. Everything below was run on 2026-12-14 in a scratch worktree of `origin/next` at `12c7782`, with `@playwright/test` 1.66.0 and its builds of Chromium, Firefox (162) and WebKit, on Windows.

### The scope, counted again

The request named 22 marks: 19 in `tests/mix-mode.spec.js`, one in `tests/events.spec.js`, two in `tests/recipes.spec.js`. On `origin/next` there are 17:

- `tests/mix-mode.spec.js` holds 14 `test.fail(` lines, not 19. Commit `6025342` (2026-12-13, "Update the Firefox marks for Firefox 162") removed the five Firefox-only marks of the line-break family: Firefox 162 no longer makes its own line break on Enter, and no longer removes a tag on Backspace with `backspace: false`. No Firefox-only mark is left (one of the five, #475 with `backspace: false`, was not about line breaks). The same commit turned the mark of "Enter after a pattern character that became no tag makes a line break" from every engine but Firefox into every engine: the browser's own line break had hidden the defect in Firefox.
- `addTags()` on a field that never had the focus (decision 47, #709) is not fixed. Its test in `mix-mode.spec.js` never had a mark: it checks only that the field contains the tag, not where ("a line break precedes the tag today, which is not decided"). Its twin in `tests/recipes.spec.js` ("FAQ: Add a tag at *caret* position in *mixed mode*, in a field never focused the tag and a space go right after the text") asserts the place and carries the mark: the tag is appended after the trailing `<br>`, so a line break precedes it. (`e118717`, of 2026-12-05, fixed another `addTags()` defect: a TypeError for a tag given with a `prefix`.)
- The two FAQ recipes are that one and "FAQ: Writing to tagify textarea, parseMixTags() of a saved text on a textarea that already holds the saved text…" (a row of a table, marked by `test.fail(!!defect, defect)`). The third mark of `recipes.spec.js`, "README: Persisted data…", is not mix mode.
- The `add` detail mark of `events.spec.js` is "in mix mode, "add" gives the tag element and the data of the tag, for a tag chosen from the list and for one added with addMixTags()".

### The review of the plan

A review of the plan (2026-12-14, `/code-review` of `0263a38`) found five defects in the first version of the patches. Each was reproduced by a new test before it was fixed, in the three engines, and the maintainer chose the scope of findings 4 and 5 and the new tests the same day:

| # | Finding | Where it is handled |
|---|---|---|
| 1 | Patch 01 counted a refused tag (shown for 1000 ms) and a hiding tag (300 ms) as tags: a key pressed meanwhile put them into `tagify.value`, and the next key reported them as removed: a `remove` for a tag that was never accepted, or a second one for a tag `removeTags()` had already reported | Cause 1, the count |
| 2 | Patch 02 removed a hiding tag again: the second `remove` had `index` -1, and the first never fired | Cause 2 |
| 3 | Patch 02 read the caret inside the promise of `beforeKeyDown`, after the key's own action when the hook answers later (any engine) or in a Firefox that runs the callback late: one press could remove the space after a tag and the tag | Cause 2 |
| 4 | Pre-existing: the readonly check before patch 02 looked at the wrong tag, so with a readonly tag last in the field Backspace moved the caret to just before that readonly tag and patch 02 never ran | Cause 2 (the maintainer chose to fix it here) |
| 5 | Patch 03 also rewrites the field when a kept invalid tag (`keepInvalidTags`) is removed, a case the plan did not name | Cause 3 (the maintainer chose to keep it, document it and test it) |

A second review the same day (`/ponytail-review` of `4363fdc`) found two more, and the maintainer chose the fixes:

| # | Finding | Where it is handled |
|---|---|---|
| 6 | Patch 02 made Delete use the node before the caret too: with the caret right after a readonly tag, Delete moved the caret before that tag and deleted nothing, where it deleted what follows on `origin/next` | Cause 2: Delete keeps the old check |
| 7 | The spec promised one `remove` for every tag that leaves the field, but a tag kept by `keepInvalidTags` that the browser removed fired none (its × fires one). The maintainer wants the event | Cause 1, the kept invalid tags |

### The three changes

By root cause, the 17 marks fall into three changes of 7, 5 and 5 marks. This change is the first; the other two are described under "The other two changes" and will be planned and proven each in its own change.

| Change | Marks | Root cause |
|---|---|---|
| `fix-mix-mode-removing` (this one) | 7 | Removing tags: the path where the browser removes tag elements fires no event; Backspace cannot remove a tag that starts a line in Chromium and WebKit; a silent removal does not rewrite the field |
| `fix-mix-mode-adding` | 5 | Adding tags: `appendMixTags`, `prefixedTextToTag` and `parseMixTags` |
| `fix-mix-mode-typing` | 5 | Typing after the pattern character, and the list |

Removing goes first: it holds the oldest issues (#422, #335, #1366, #1482) and the Firefox page crash that the request put in scope, and it touches neither the adding nor the typing paths.

### Cause 1: no `remove` when the browser removes a tag (patch 01)

Backspace after a tag, Delete before it, and Backspace or Delete on a selection are left to the browser: the mix-mode branch of `onKeydown` (`src/parts/events.js`) handles a few cases itself (readonly tags, `backspace: 'edit'`, Android Chrome, a zero-width space before a tag on Delete) and lets the key do its own action in the others. The browser removes the tag element, the `input` event follows, and `onMixTagsInput` notices that the number of tag elements differs from `this.value.length`. It then rebuilds `this.value` from the DOM and calls `update({withoutChangeEvent:true})`, and that is all: nothing compares the old value with the new one, so nothing fires `remove`.

The fix keeps the old value, rebuilds as before, and fires `remove` for each old entry whose `__tagId` is no longer among the new entries (`__tagId` is how `getTagIdx` matches entries; object identity does not hold, `tagify-internals`). `index` is the entry's position in the old value, as `removeTags` gives the position before the removal. Readonly tags that the same handler puts back get a new `__tagId` on the entry itself (`createTagElem` writes it on the object it gets), so they are not reported.

Before the events, the handler calls `setStateSelection()`. The #1366 test calls `tagify.injectAtCaret(e.detail.data.value)` in its listener; `injectAtCaret` inserts at `state.selection.range`, which is otherwise stale or empty here (it is saved on `dropdown.show()` and on blur). With an empty one it falls back to `appendMixTags`, which throws `IndexSizeError` (the defect of the next change).

The count and the rebuilt value leave out a refused tag (class `tagNotAllowed`, in the DOM for 1000 ms, or for good with `keepInvalidTags`) and a hiding one (class `tagHide`, in the DOM for the 300 ms of its transition), as `updateValueByDOMTags()` does, and as `postProcessNewTagNode` and `removeTags` keep them out of `this.value`. Counted, a key pressed while such a tag is in the DOM put it into the value, and once its element was gone the next key reported it as removed (finding 1 of the review). On `origin/next` that miscount fires nothing, so the two tests that cover it (`removing tags › typing while a removed tag is still hiding fires "remove" once`, `a refused tag › typing while the refused tag is shown fires no "remove" for it`) pass before and after patch 01: they failed only with the first version of the patch, in the three engines (two `remove` for the hiding tag; one for the refused tag).

**The kept invalid tags** (finding 7). With `keepInvalidTags`, a refused tag stays as an invalid tag; it fired `invalid` and `add` when it appeared (decision 55), and its × fires `remove` with `tag` and `index` (the silent branch of `removeTags`). It is never in `this.value`, so the comparison above cannot see it go. Patch 01 binds a `beforeinput` listener in mix mode (in the table of `binding()`, as `dblclick` is bound only outside select mode): before each edit of the browser, `onMixTagsBeforeInput` notes the elements of the kept invalid tags (`state.mixInvalidTags`, only with `keepInvalidTags`). At the start of `onMixTagsInput`, each noted element that is no longer in the page fires `remove` with the same detail as its ×, `tag` (the element, which still holds its data) and `index` (`getTagIdx`, -1 as for the ×), unless its data says `__removed`, which `removeTags()` sets on every tag it removes itself; the list is then emptied. `beforeinput` comes only before an edit of the browser (typing, Backspace, Delete, cut, drop, undo), never before Tagify's own changes (`replaceTag` of an edited tag or of a kept duplicate that became valid, `removeAllTags`, loading a value), which is why the `MutationObserver` of the input, which sees all of them, was not used. The test `a refused tag › with \`keepInvalidTags\`, Backspace directly after the kept tag removes it and fires "remove" once` gets no `remove` without this, in the three engines.

What the measurements showed (patch 01 alone, task 1.4, three engines): the four marked tests pass, and so do the other tests of `mix-mode.spec.js` (319 passed, 2 skipped), among them `#713 #658 Backspace at the start…`, `#778 #678 typing and deleting fast…` and `#762 Delete at the end…`, which assert that no `remove` fires.

*Alternative rejected: handle Backspace and Delete next to a tag in `onKeydown` and remove the tag with `removeTags()`.* The decision of which node a key deletes is the browser's (a tag, a zero-width space, a selection across lines); copying it is the code the comment of #762 in that branch says was disabled once for being worse than the defect. The browser's result, read after the fact, is right by construction.

*Alternative rejected: give the event the removed element as `tag`.* The element is gone from the DOM when `onMixTagsInput` runs, and nothing keeps a reference to it: `this.value` holds data, not elements. Keeping one (a map from `__tagId` to element, or reading `removedNodes` in the `MutationObserver`, whose records arrive in no fixed order with the `input` event) is more code for a property the README does not list. Open question 1.

### Cause 2: Backspace cannot remove a tag that starts a line (patch 02)

The scenario of #1482: `@kenny`, Enter on the suggestion, Enter (line break), `@stan`, Enter on the suggestion, Enter. The input's children, then each Backspace (Chromium; WebKit the same):

```
start  "​" <kenny> " " <BR> "" <stan> " " <BR> "" <BR>   caret: input, offset 8
BS 1   "​" <kenny> " " <BR> "" <stan> " " <BR>           caret: " ", offset 1
BS 2   "​" <kenny> " " <BR> "" <stan> <BR>               caret: input, offset 6
BS 3   (nothing changes, and so on for every further press)
```

After the second press the caret is in the input itself, between its children, right after `<stan>`. The handler of `onKeydown` finds the tag there (`isCaretAfterTag` is true because the anchor is an element) but leaves the key to the browser, and Chromium and WebKit delete nothing at such a position before a non-editable element. Firefox builds the line differently (`"\n​" <stan>`, from `onInputDOMChange`) and deletes the tag on the third press.

The fix, in three parts:

- **The node before the caret is read when the key is pressed**, next to the text that `onKeydown` already reads there (commit `8508ae9`, #910): when the selection is collapsed and its anchor is an element, `nodeBeforeCaret` is the child before the caret offset. The mix-mode branch runs inside the promise of `hooks.beforeKeyDown`, which comes after the key's own action when the hook answers later, in any engine (commit `a3071bd`), and in a Firefox that runs the callback late (`8508ae9`). Read there, the caret may already be past what the key deleted: Backspace after the no-break space that follows a tag deleted the space, left the caret right after the tag, and patch 02 then removed the tag in the same press (finding 3; the test `removing tags › with a \`beforeKeyDown\` hook that answers later, Backspace after the space that follows a tag removes only the space` failed that way in the three engines, Firefox 162 included).
- **The readonly check uses that node.** Before patch 02, the branch picks the tag to check for `readonly` with `lastTagElems[Math.min(lastTagElems.length, sel.anchorOffset) - 1]`, which uses the caret's offset among all the children of the input as an index among the tags: whenever that offset is at least the number of tags, it picks the last tag of the field. When that tag is readonly, the branch moves the caret to the end of the text node before it (`getfirstTextNode`), just before the readonly tag, and returns, and the tag before the caret stays (finding 4, on `origin/next` too; the test `removing tags › #1482 Backspace right after a tag removes it when the last tag is readonly` failed that way in the three engines). It now picks `nodeBeforeCaret` when that is a tag, and nothing otherwise, for Backspace only. Delete acts on what follows the caret, so it keeps the old check: with the new one, Delete right after a readonly tag moved the caret before that tag and deleted nothing (finding 6; the test `removing tags › Delete right after a readonly tag deletes what follows the caret` failed that way in the three engines). The old check is not right for Delete either (it looks at a tag before the caret), but it is what `origin/next` does, and fixing Delete is not part of this change.
- **Backspace with a tag as `nodeBeforeCaret` removes that tag**: Tagify prevents the key, saves the caret (`setStateSelection()`, for the same reason as in cause 1) and calls `removeTags(tag, false, 0)`. A tag that is hiding (class `tagHide`) is already being removed: the key is prevented and nothing else happens. Removed again, it fired `remove` with `index` -1 at once, and its first removal then found no element and fired nothing (finding 2; the test `removing tags › Backspace right after a tag that is still hiding does not remove it a second time` got `[-1]` for `[0]` in the three engines). The key is prevented also for the hiding tag: left to the browser, it deletes the hiding element itself, in the three engines, and the removal under way then finds no element and fires nothing (in task 2.2, before patch 02, the test gets `[]` in the three engines; nothing on `origin/next` fires `remove` on that path either).

The duration 0 removes the element at once, as the browser's own Backspace does. `removeTags` fires `remove` with `tag`, `index` and `data`, updates the value and the field, and fires `change`.

With the fix the third press removes `stan` in the three engines (Firefox now through the same code). Further presses remove what precedes, one thing each: in Chromium and WebKit the `<BR>`, the no-break space, then `kenny`; in Firefox the zero-width space, the `\n`, the no-break space. The test pressed 6 times, a count that was written down while the tag never went; with 6 presses `kenny` is gone too in Chromium and WebKit, and the test, which expects `tagify.value` to be `['kenny']`, fails there. The test now presses 3 times (the line break, the no-break space, the tag), which is what its title says. Its final assertions are unchanged; the two waits on the highlighted suggestion are replaced (below). Open question 2.

*Alternative rejected: change `onInputDOMChange` so that Chromium's line has Firefox's shape.* Commit `679cec1` ("fixes #1482") went that way: it removes a tag when a removed `<br>` leaves it the last node. Here an empty text node sits between the `<br>` and the tag, the case it misses (row deferred 2.9 of `scenarios.md`). Reacting to every shape of DOM a browser can produce is the slope that commit started on; acting on the caret position covers all shapes where the caret ends next to the tag.

### Cause 3: a refused tag stays in the field (patch 03)

A refused tag is added to the DOM, so the field (written from the DOM in mix mode, `getMixedTagsAsString`) gets it. `postProcessNewTagNode` removes it after 1000 ms with `removeTags(tagElm, true)`. `silent` skips `removeTagsFromValue` and `update()`, which is right in normal mode, where the field is written from `this.value` and the refused tag was never in it. In mix mode nothing rewrites the field, so it keeps the tag, also after a blur.

The fix: in `removeNode` of `removeTags`, after the element is removed, `silent` in mix mode calls `update()`. `update()` without `withoutChangeEvent` fires `change`: the field changed back, after a `change` that reported the refused tag when it was added.

`silent` comes from two places. `postProcessNewTagNode` passes it for the refused tag it removes after 1000 ms. And `removeTags` sets it itself when it removes a single tag with the class `tagNotAllowed`, whoever asked: with `keepInvalidTags`, the invalid tag stays, and the user removes it with its × (finding 5). In mix mode the field held that tag too, and kept it after the × until now; with patch 03 the field drops it and `change` fires, after the `remove` that `keepInvalidTags` fires on that path (with `tag` and `index`, no `data`, as on `origin/next`). The maintainer chose to keep this, as the same defect, and the test `a refused tag › with \`keepInvalidTags\`, the remove button of the kept tag takes it out of the field, and fires "change"` covers it: without patch 03 the field still holds two `[[`.

*Alternative rejected: `update()` for every silent removal, in every mode.* In normal and select mode the refused tag was never in the field, so `update()` would rewrite the field, the persisted data and the state classes for nothing (`triggerChangeEvent` fires no `change` when the field is unchanged).

*Not part of the fix:* the typed `@a` of the duplicate test is gone with the refused tag (the mark said so); the test does not assert it, decision 55 does not decide it, and keeping the typed text is the `createInvalidTags: false` setting's job.

### The Firefox page crash

From the logs of the Firefox jobs of the workflow "Tests" (77 jobs, 2026-11-30 to 2026-12-14, read with `gh api`, one job per run): 6 contain `Page crashed`, all in this test, all in its first attempt, all at line `await expect(t.suggestion('stan')).toHaveClass(active)` (the second list), with the call log `waiting for locator('.tagify__dropdown').locator('.tagify__dropdown__item').filter({ hasText: /^\s*stan\s*$/ })` then `Page crashed`. They started between 2026-12-04 14:24 and 2026-12-05 13:22 UTC. The skill's count, 4 of the 11 runs of 4 and 5 December, was made on 5 December before the last two: one in a run that was then cancelled, one at 13:22. The 50 jobs that ran the whole suite after that did not crash. Which commit made it stop is not known. None of the commits that followed changed this test or `tests/support/` before 2026-12-13 (`6025342` changed only marks of other tests, `e47e239` the number of workers); the source changed in many places that day and after, the stylesheet (`026bffa`) and the list (`9f02267`) among them.

This matches the trait in `tagify-browser-differences` ("Playwright's Firefox can crash the page (`Error: Page crashed`) when a locator assertion waits on elements of the suggestions list while it is open… Routes that held: … reading through `t.run()`"). Patch 02 adds a helper `activeSuggestion(t)` at the top of `tests/mix-mode.spec.js` that reads the text of the highlighted item through `t.run()`, and the test polls it with `expect.poll()` in place of both `toHaveClass(active)` assertions. Other tests of the file keep their `toHaveClass(active)`: none of them crashed. Two of the tests this change adds (`a refused tag › typing while the refused tag is shown…` and `…with \`keepInvalidTags\`…`) wait for the list with `expect(t.suggestions.first()).toHaveText('a')`, as the existing test `with \`duplicates: false\`, a second tag with the same value is refused…` does, which has not crashed; a `Page crashed` there is a finding of the same kind (`tagify-ci-and-prs`).

The helper reads the item only while `DOM.dropdown.isConnected`. A first version read it whether or not the list was in the page, and the test then failed in WebKit in 2 of 20 runs, and in 2 of 60 runs of a copy that logged every key: Enter on `stan` came before the second list was in the page, so nothing chose it. Two facts let it through. `listShown(t, 2)` waits for the second `dropdown:show` since the start, and the first list had fired five (the logging copy recorded four while `kenny` was typed and one as it was chosen), so it did not wait for the second list at all. And `dropdown.show()` fills the list element (and highlights its first item) at once, but puts it in the page from a timer; the timer that binds the list's keys runs before that one. A locator assertion matches only elements in the page, which is why `toHaveClass(active)` never showed this. With `isConnected`, the logging copy passed 100 of 100 runs in WebKit. Other tests that call `listShown(t, 2)` follow it with a locator assertion and are covered the same way.

### The prototype

The three patches, after both reviews, in the scratch worktree:

- The tasks of groups 1 to 4 were run as written, on `origin/next` (`12c7782`) with this change folder: every count and `--shortstat` they quote is what the run printed. `tests/mix-mode.spec.js` in three engines ends at 337 passed, 2 skipped.
- The suite in three engines (task 4.1): 3,181 passed, 68 skipped, exit 0. `pnpm run test:dist` (task 4.2): 1,066 passed, 17 skipped, exit 0. Task 4.6 finds nothing.
- The 7 tests whose marks go and the 8 added, 20 times each in Chromium, Firefox, WebKit and `dist` (task 4.3): 1,200 passed.
- Without the source half of the patches (the tests half applied), the 7 marked tests fail in the three engines, each for the reason of its mark (Firefox passes the #1482 test by itself). Each of the eight added tests failed in the three engines with an earlier version of the patches, or without the fix it comes with ("The review of the plan"). Before the patches, four of them fail too (task 1.2: `keepInvalidTags` and Backspace; task 2.2: the readonly and the hiding tag; task 3.2: `keepInvalidTags` and the ×), and four pass, as they guard against what only an earlier version of the patches did.
- The two tests added by the second review were also run 20 times each in the three engines: 120 passed. The first form of the `keepInvalidTags` Backspace test typed a character before Tagify had moved the caret after the new tag, and failed once in Chromium; it now waits for that with `listClosed` and `caretAfterTag`, as the #470 test does.
- Before the reviews, the first version of the patches passed the suite (3,157 passed), `test:dist` (1,058) and 560 repeats of the 7 tests: the suite had no test for what the reviews found.
- The read-only passes over the plan (accuracy, then readability for an applier) replaced the `page.waitForTimeout(200)` of the test `removing tags › with a \`beforeKeyDown\` hook that answers later…`, which `tagify-testing` forbids (task 4.6): its hook counts its answers in `window.answered`, and the test polls that count until it is 1. They also made every test command of `tasks.md` run in the background with its exit code in its file, defined "prints", and wrote the texts of group 5 as fenced blocks with checks against a leading space, a `YYYY-MM-DD` left in place and a backslash before a backtick. Group 5 was run on copies of the four files in a scratch folder: every `Verify:` held.

### Not verified

- Firefox before 162. Patch 02 reads the node before the caret when the key is pressed, so a late callback (finding 3) does not change what it removes; that is shown with a hook that answers later, in the three engines of Playwright 1.66 (Firefox 162 only), not in an older Firefox. In a late callback the browser's own Backspace may already have removed the tag: `removeTags()` then finds no element and fires nothing, and the `remove` comes from patch 01.
- Undo of a Backspace that patch 02 handled: Tagify, not the browser, removed the tag, so the browser's undo history may not hold it, as for the × button.
- Desktop browsers; Android Chrome, whose Backspace takes its own branch (`isChromeAndroidBrowser()`) before patch 02's.
- Undo and redo (Control+Z, Control+Y) that bring tags back or remove them again: they go through the same `onMixTagsInput` path and fire `remove` for what they remove. Decision 52 records that Control+Z can bring a tag back without its data in WebKit; not tried.
- Whether the Firefox page crash is gone for good, or whether the `t.run()` route prevents it: it has not happened since 2026-12-05, with or without the route.
- `mixMode.integrated`: the paths changed here do not read `DOM.originalInput`, so it should behave the same; no test covers removing there.

## Goals / Non-Goals

**Goals:**

- One `remove` per tag removed in mix mode, by any means (`specs/mix-mode/spec.md`).
- Backspace removes a tag that starts a line, in the three engines.
- A refused tag leaves the original field when it disappears.
- The 7 marks go; the #1482 test reads the open list in the page.

**Non-Goals:**

- The adding and typing defects of mix mode (the other two changes).
- The `tag` property of `remove` on the browser's path (open question 1).
- Undo of a removed tag (decision 52).
- Rebuilding or committing `dist/`.

## Decisions

1. **Read the browser's result for cause 1, act on the caret for cause 2.** Cause 1 compares the value before and after the browser's own action; cause 2 replaces the browser's action only where it does nothing. Where the browser deletes, Tagify still lets it.
2. **Save the caret before each `remove` of the keyboard paths**, so that a listener can insert at the caret (#1366).
3. **Rewrite the field after a silent removal in mix mode only**, also for a kept invalid tag (finding 5).
4. **The #1482 test presses Backspace 3 times and reads the open list through `t.run()`** (open question 2).
5. **What a key acts on is read when the key is pressed**, not in the promise of `beforeKeyDown` (finding 3); the readonly check and patch 02 read the same node (finding 4).
6. **A refused or hiding tag is not a tag of the value**, for the count of patch 01 as in `updateValueByDOMTags()` (finding 1), and patch 02 leaves a hiding tag to the removal under way (finding 2).
7. **Eight tests are added** (one per finding, two for finding 1), each shown failing with an earlier version of the patches.
8. **A kept invalid tag removed by the browser fires `remove` like its ×**, found through `beforeinput` (finding 7); Delete keeps its old readonly check (finding 6).

## The other two changes

Each will be its own OpenSpec change, planned and proven like this one. Causes read in the code, not yet proven by a patch.

**`fix-mix-mode-adding`** (5 marks):

- `tests/mix-mode.spec.js`, `addTags() › adds the tag at the caret of the focused field, and fires "add" once`: `appendMixTags` (`src/tagify.js`), when no caret was saved, calls `setStateSelection()` and then `range.setStart(this.DOM.input, range.endOffset)`: the offset belongs to the text node that holds the caret, not to the input, so it throws `IndexSizeError`.
- `tests/recipes.spec.js`, `FAQ: Add a tag at *caret* position in *mixed mode*, in a field never focused…`: the same branch appends the tag with `appendChild`, after the trailing `<br>` that Tagify keeps at the end, so a line break precedes the tag.
- `tests/mix-mode.spec.js`, `settings › \`mixMode.insertAfterTag\` given as a Node…` (decision 42): `applySettings` merges the settings with `extend()`, which copies every object that `isObject()` accepts into a plain object; a Text node is such an object, so `settings.mixMode.insertAfterTag` is `{}` and `insertBefore` throws in `prefixedTextToTag` before the value is updated and `add` fires.
- `tests/events.spec.js`, `in mix mode, "add" gives the tag element and the data of the tag…`: `prefixedTextToTag` fires `add` with `tag: newTag`, the object `{tagElm, tagData, aggregatedInvalidInput}` of `prepareNewTagNode`, and no `index`; `appendMixTags` fires one `add` with `{tags}` for all tags.
- `tests/recipes.spec.js`, `FAQ: Writing to tagify textarea, parseMixTags() of a saved text on a textarea that already holds the saved text…`: `parseMixTags` checks each tag against `this.value` for duplicates but does not empty it first, so with `duplicates: false` every tag of the loaded value counts as a duplicate of itself and is written as text, while `this.value` keeps the old entries.

**`fix-mix-mode-typing`** (5 marks):

- `the pattern character opens the suggestions only after a character of \`mixTagsAllowedAfter\`` (decision 12) and `pasting › with \`pasteAsTags\`, a pattern character that directly follows a letter makes no tag`: `onMixTagsInput` matches the pattern anywhere in the text before the caret, and `convertPastedTextToMixTags` tests `mixTagsAllowedAfter` on the character after the matched value; neither tests the character before the pattern character.
- `line breaks › Enter after a pattern character that became no tag makes a line break`: the Enter case of the mix-mode branch of `onKeydown` returns while `state.tag` is set, and `state.tag` stays set for text such as `a@b.com now` that no list is shown for.
- `typing after the pattern character › #366 with \`duplicates: true\`, a whitelisted value that is a tag already is still offered`: `applySettings` sets `dropdown.includeSelectedTags` from `duplicates` only when it is `undefined`, but its default in `defaults.js` is `false`, so it never is.
- `a list shown within 100 ms after the previous one closed can still choose a suggestion`: the list's state after `dropdown.hide()` (`state.dropdown.visible` stays truthy for 100 ms); to be diagnosed.

Not marked, seen on the way, for `fix-mix-mode-typing`: the mix-mode branch prevents Enter only inside the promise of `beforeKeyDown` (the other modes prevent it synchronously, `tagify-internals`). That is a probable cause of the Firefox line breaks that Firefox 162 no longer shows (the row of 2026-12-13 in "Fixed since" leaves the cause open).

## Risks / Trade-offs

- **`remove` now fires on paths where listeners never saw it** → what the README and decision 13 promise; the release notes say so. A listener that reads `e.detail.tag` gets `undefined` on the browser's path (open question 1).
- **A `change` event when a refused tag leaves a mix field** → the field really changes back.
- **Patch 02 replaces the browser's Backspace in one caret position**, also in Firefox, which handled it → the result is the same as Firefox's (the tag goes), and `remove` and `change` fire as for the × button.
- **`onKeydown` reads the selection at every key, in every mode** (`nodeBeforeCaret`) → one `getSelection()` per key, used only by the mix-mode branch; it is read there for the same reason as the text above it.
- **With `keepInvalidTags` in mix mode, removing a kept invalid tag now rewrites the field and fires `change`** → the field held a tag that was gone (finding 5).
- **A new `beforeinput` listener in mix mode** → it runs before every edit of the browser and only reads the tag elements when `keepInvalidTags` is set. A `beforeinput` that no `input` follows leaves a list behind; the next `onMixTagsInput` reads it, and fires only for an element that has left the page without `__removed`.
- **The `remove` of a kept invalid tag has `index` -1 and no `data`** → the same as its × on `origin/next`; changing both is not part of this change.

## Migration Plan

Three fix commits, one per patch, each with its marks; then one commit with the records. Rollback: revert the commits.

## Release notes

Proposed (open question 3), as a fix:

> Mix mode: removing a tag with Backspace, Delete or a deleted selection fires `remove` for each tag, with `index` and `data` (#422, #335, #1366). Backspace removes a tag that starts a line in Chrome and Safari (#1482), also when the last tag is readonly. A refused tag no longer stays in the original field after it disappears, and with `keepInvalidTags` an invalid tag removed with its × leaves the field too, with a `change` event. With `keepInvalidTags`, an invalid tag removed with Backspace, Delete or a deleted selection fires `remove` as its × does, with `tag` and `index`.

Confirmed by the maintainer on 2026-12-14, with the two additions after the first review (the readonly tag, `keepInvalidTags`) and the last sentence, added after the second review.

## Open Questions

1. **`remove` without `tag` on the browser's path.** When the browser removes the tag (Backspace or Delete next to it, a deleted selection), the element is gone before Tagify sees it, so `e.detail` has `index` and `data` but no `tag`. Recommended: accept it, and say so in the release notes. The other way keeps a reference to each tag element by `__tagId`, which is more code.
2. **The #1482 test presses Backspace 3 times instead of 6.** With the fix, 6 presses also remove the line break, the space and `kenny` in Chromium and WebKit, one thing per press; the test expects `kenny` to stay. 3 presses are the line break, the space and the tag, as the title says. The final assertions are unchanged. Recommended: 3.
3. **Release notes**: a fix, not a breaking change, with the line above. Recommended: as written.

Answered by the maintainer on 2026-12-14: 1, accepted (no `tag` on the browser's path); 2, 3 presses; 3, a fix, with the line above. After the review the same day: finding 4 is fixed in patch 02, finding 5 is kept, documented and tested, and the six tests are added; the release-notes line grew by two clauses, which the maintainer confirmed the same day.
