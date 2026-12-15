# Design

## Context

See `proposal.md` for the motivation. Everything below was run on 2026-12-13, on Windows 11, in worktrees of `origin/next` at `652d542` (the later `20f5f09` only adds `.claude/skills`), with `@playwright/test` 1.66.0 and its builds of Chromium, Firefox and WebKit. Decision numbers are those of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`.

The causes were found by removing the 15 marks and tracing every `focus()` and `blur()` call, every `focusin` and `focusout`, and the calls of `dropdown.show()`, `dropdown.hide()` and `removeTags()`, in a scratch spec file. They were then fixed one on top of the other; `reference/00-…patch` to `reference/09-…patch` are their diffs, in the order `tasks.md` applies them. Each patch holds the source of its cause and the removal of its own marks.

**The structure all causes share.** In select mode a field holds at most one value. While it holds one, its input is `display: none` (`src/tagify.css`, `.tagify--select .tagify__tag + .tagify__input`), and the text of the value (`<span class="tagify__tag-text" contenteditable>`, when `userInput` is on) stands in for it: Tab into the field reaches that text, and a click on it enters edit mode (`onClickScope` → `onDoubleClickScope` → `editTag()`), which is how the user types to filter the list. Code written for normal mode moves the focus to `this.DOM.input`; on a hidden element `focus()` does nothing, and a focused element that becomes hidden loses the focus to `<body>`.

**Seen red first, group by group** (the green counts include the three tests that the review of the plan added on 2026-12-13, one in patch 02 and two in patch 07: 276 before them, 279 from group 2 and 285 from group 7, worked out from the 3 tests × 3 engines and not run again group by group; measured with the frame patch last, as it was first planned; with it first, as patch 00, the counts are the same and the listed tests of groups 2, 3, 4, 6 and 7 stand 2 lines lower, as `playwright test --list` shows), in the order of `tasks.md`: the source part of each patch applied on the previous group, then `tests/select-mode.spec.js` and `tests/focus.spec.js` run in the three engines with the marks of that group still in place, then the whole patch, then the same run again:

| Group | Red (source part only) | Green (whole patch) |
|---|---|---|
| 1 | 6 failed (2 tests × 3 engines) | 276 passed, 3 skipped |
| 2 | 14 failed (5 tests in Chromium and Firefox, 4 in WebKit, which skips the fuzz test) | 279 passed, 3 skipped |
| 3 | 6 failed (2 × 3) | 279 passed, 3 skipped |
| 4 | 3 failed (1 × 3) | 279 passed, 3 skipped |
| 5 | 3 failed (1 × 3) | 279 passed, 3 skipped |
| 6 | 2 failed (1 test in Chromium and Firefox; WebKit skips it) | 279 passed, 3 skipped |
| 7 | 6 failed (2 × 3) | 285 passed, 3 skipped |
| 8 | 6 failed (2 × 3) | 285 passed, 3 skipped |
| 9 | none: 285 passed, 3 skipped | 285 passed, 3 skipped |

Patch 00 (a test and one skill line) has no red step; its test passed 40 times in each engine (below). Every red failure was `Expected to fail, but passed.` on a test of that group's marks, and nothing else failed. That is 46 in all: the 16 tests × 3 engines, less the two that WebKit skips.

**The prototype, all ten patches applied:**

- the whole suite, one engine at a time, before the review added three tests: Chromium 1,049 passed, 18 skipped; Firefox 1,046 passed, 21 skipped; WebKit 1,038 passed, 29 skipped (with the three tests, `tasks.md` expects 1,052, 1,049 and 1,041; worked out, not run, as the maintainer chose); each exit 0, none retried;
- `pnpm run test:dist`: 1,050 passed, 17 skipped before the three tests (1,053 expected with them), exit 0 (the build output restored afterwards);
- `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs`, with and without `deferred`: both exit 0;
- the marks in `tests/*.spec.js`: 54 before, 39 after;
- the flaky test of patch 00, alone, `--repeat-each=40 --retries=0` in the three engines: 120 passed;
- `#394 #390 Tab after a selection moves to the next field, which keeps the focus`, alone in WebKit, `--repeat-each=20`: 20 passed (see cause 2).
- the 16 tests whose marks the change removes, `--repeat-each=20 --retries=0` (step 5 of `tagify-fix-known-defect`), before the review: 920 passed and 40 skipped in the three engines (WebKit skips two of them), 320 passed in `dist`; no failure.

## The causes

### 1. A click in an empty field (#1437, decision 27)

`src/parts/events.js`, `onClickScope`, its last branch: a click on the input within 500 ms of the field's focus, in select mode with the list closed, calls `onDoubleClickScope` with `target: this.getTagElms()[0]`, to put the value in edit mode. An empty field has no tag, so `e.target.closest` throws `Cannot read properties of undefined (reading 'closest')`. The list is closed there when the whitelist is empty (the first test) or after Escape (the second, which also expects the list to open again). The fix calls `onDoubleClickScope` only with a value, and opens the list when there is none (it already did so for `userInput: false`). `src/parts/events.js` +5 −2.

### 2. The focus after a choice or a removal (#1322, decisions 33 and 53)

- **A choice**: `src/parts/suggestions.js`, `selectOption`, focuses `this.DOM.input` from a timer after every choice. In select mode the choice has just hidden the input. The fix focuses the text of the value instead, the element Tab reaches; with `userInput: false` that text is not editable and cannot take the focus, so the tag element itself takes it (`tabIndex="-1"`; patch 06 keeps Backspace on it from removing the value). A test of that case was added on 2026-12-13, after a review of the plan found the focus still on `<body>` there. Since the focus now stays in the field, the timer could take it back from an element the user moved to in between: WebKit presses a Tab that comes right after the click before the timer runs, and the test `#394 #390 Tab after a selection moves to the next field, which keeps the focus` caught the focus coming back. So the timer does nothing when the active element of the field's root node is outside the field and is not `<body>` (the requirement of `openspec/specs/focus/spec.md`: "Tagify never takes the caret or the focus from an element outside it").
- **The × button**: `onClickScope` calls `removeTags()`, which waits for the `beforeRemoveTag` promise, and focuses the input at once, while the value still hides it. The fix focuses the input after that promise in select mode, once the input shows again; other modes keep the immediate focus.
- **A click on the value opened the list only through its focus.** `onFocusBlur` opens the list when the value's text gets the focus. With the focus already there after a choice, a click on the value opened nothing (`#775 the list reopened on the value lists every item`, a passing test, failed with the two fixes above). The fix opens the list in the click handler itself, where a click on a tag in select mode is handled, if it is closed. This also opens the list for `userInput: false`, where the value's text is not focusable and the list never opened (the mark "a click on the text of the value opens the list").

Patch 02 also makes the fuzz test "Backspace in a field reached with Tab clears a value that was typed in it" pass in Chromium and Firefox (WebKit skips it): measured in the red run of group 2. Its mark says the focus is lost at once after Tab into the field; which part of patch 02 ends that was not traced ("Not verified").

*Alternative rejected: keep the input focusable instead of `display: none`* (zero width, transparent). One rule of CSS would keep every `this.DOM.input.focus()` working, but the input would be a second stop for Tab inside the field (after the value's text; `#1431 Tab and Shift+Tab through three select fields focus one at a time, each with its own list` would fail), and text typed into it would be invisible.

### 3. Tab after typed text (#725, #903)

`src/parts/events.js`, `onKeydown`: Tab with typed text is `preventDefault()`ed (the early condition) and the text is added from a timer (case `Tab` into `Enter`), as in normal mode, where the input keeps the focus. In select mode the added value hides the input, so the focus drops to `<body>` (#725); with `enforceWhitelist` and text that matches nothing, nothing is added and the focus stays in the input (#903). Decision 33 wants Tab to move to the next field. The fix leaves Tab alone in select mode: the browser moves the focus, and the blur selects the typed text (`onFocusBlur`, `addTagOnBlur`, on by default). 2 conditions.

That alone fixed #725, not #903: the blur calls `addTags()`, which in select mode starts with `removeAllTags()`, and `removeAllTags()` focuses the input from a timer whenever `state.dropdown.visible` is set (commit `98d7612`, 2022: "if the dropdown is currently visible, refocus"). That flag stays set for a moment after the list closed, so the focus came back. The fix adds the condition the 2022 commit meant: the list element is in the page (`this.DOM.dropdown.isConnected`). No test pins the refocus of `removeAllTags()`.

**What changes beyond the marks.** Tab in select mode adds typed text only through the blur. With `addTagOnBlur: false`, or `'blur'` left out of `addTagOn`, Tab no longer selects typed text; it did before, and lost the focus. The defaults file describes `addTagOn` as applying "in a normal mode". See "Open Questions", 3.

### 4. Tab in the value's text while it is edited (decision 33)

`src/parts/events.js`, `onEditTagkeydown`, case `Enter`/`Tab`: Tab is `preventDefault()`ed and the text is blurred from a timer, which ends the edit in normal mode. In select mode the blur leaves the focus on `<body>`. The fix lets Tab go in select mode: the browser moves the focus and the text's own blur ends the edit. That blur (`onEditTagBlur`) replaces the tag, so the element that had the focus is gone before `focusout` reaches `<tags>`, and `onFocusBlur` never closes the list; the fix closes it in the same branch. `src/parts/events.js` +7.

### 5. Tab reaches every select field (#1431)

`src/parts/events.js`, `onWindowKeyDown`, runs for every instance on the page. It returns unless its field has the focus, except for Tab while its `state.dropdown.visible` is set, and its case `Tab` then focuses its own value's text. Commit `cbb6864` (2024, "Tab key didn't work after you select a suggestion with mouse because the input lose focus") added both, a workaround for cause 2. With the focus lost to `<body>`, the workaround let the field whose list had just closed catch the next Tab. Through three select fields, the list of the middle field still counts as open 50 ms after Shift+Tab left it (the flag stays set for 100 ms after the list closed), so the next Shift+Tab is caught by the middle field and focuses its value again: 0, 1, 2, 1, 1. With cause 2 fixed, the focus is no longer lost, and the exception goes. The case `Tab` stays for the field that has the focus. 1 condition and the variable it used.

### 6. Backspace without user input (decision 40)

With `userInput: false` the value's text is not editable and the tag element takes the focus (`tabIndex="-1"`). Two handlers then remove the value on Backspace: `onWindowKeyDown`, for a focused tag, and, once the list listens (patch 02 opens it on that click), the list's `onKeyDown`, which removes the tag before the input when nothing is typed. The fix stops both for select mode without user input (a `break` in the first, a `return` in the second). The key is still `preventDefault()`ed in the first: WebKit would go back a page.

The test pressed Backspace right after the click. Before patch 02 no list opened; after it, the list's handler is bound from a timer, and a Backspace that comes before it reaches only the first handler. So the test passed with the first guard alone, by its timing. It now waits for the list (`listListens`, the helper at the top of the file), and fails without the second guard (measured: the list's handler removed the value).

### 7. Typing into an enforced value (#880)

`src/parts/events.js`, `onKeydown`, already `preventDefault()`s every key but Tab in select mode with `enforceWhitelist` and a value, and its case `Backspace` removes the value. But with a value the input is hidden: after a click on the value, the keys go to the value's text in edit mode, to `onEditTagkeydown`. There `x` was inserted (`Applex`), and when the field was left, the edited text failed the whitelist, so the value was cleared (`invalid` and `change`, no `remove`). The fix does in `onEditTagkeydown` what `onKeydown` does: a key that would write (one character without Ctrl or Meta, Backspace, Delete) is prevented, and Backspace removes the value and then focuses the input, which shows again. Text can reach the value without such a key: an Android keyboard reports its letters as `Unidentified` (and types through composition, whose `beforeinput` a page cannot cancel), and a cut or a drop is no key. So `onEditTagInput` undoes any change: in select mode with `enforceWhitelist` it writes the value's text back and puts the caret at its end (the maintainer chose this over cancelling `beforeinput`, which misses Android, on 2026-12-13). A paste does not fire `input` (`onEditTagPaste` inserts the text itself), so that handler inserts nothing in this case. It sets `state.editing = false` before `removeTags()`, as code that removes an edited tag must (`tagify-internals`, "Edit mode"). `src/parts/events.js` +27. Tests added with the review: text inserted without a key press (`page.keyboard.insertText`, an `input` with no `keydown`) is undone and the selection kept; a paste inserts nothing. Both failed before the fix (`Applex`) in the three engines, except the paste test in Firefox, where a synthetic paste event inserted nothing even before the fix: it proves the paste in Chromium and WebKit.

### 8. A selection is not an edit (decision 18)

A click on the value enters edit mode (`editTag()` fires `edit:start`), and `selectOption`, called while `state.editing` is set, ends the edit with `onEditTagDone()`, which fires `edit:beforeUpdate` and `edit:updated`. The fix: `editTag()` fires no `edit:start` in select mode, and `selectOption` in select mode clears `state.editing` and adds the choice with `addTags()`, as it does in an empty field. `src/parts/suggestions.js` +4, `src/tagify.js` +2 −1. The patch also corrects the sentence of `.agents/skills/tagify-internals/SKILL.md` that called decision 18 a mark, and says there that select mode focuses the value's text, not the hidden input. The test "a click on the text of the value, then on another item…" also asserts that `add` fires once (added with the review).

Measured, the events of choosing `banana` in a field with `apple`, after a click on the text of the value:

- before: `focus`, `click`, `edit:start`, `dropdown:show`, `dropdown:select`, `edit:beforeUpdate`, `dropdown:updated`, `edit:updated`, `dropdown:hide`, `change`;
- after: `focus`, `click`, `dropdown:show`, `dropdown:select`, `dropdown:updated`, `add` (`banana`), `dropdown:updated`, `dropdown:hide`, `change`.

After a click on the frame instead, the same, with `blur` and `focus` after `click`, before and after. No `remove` fires for `apple`, before or after.

A value the user types into the field, and leaves, is still an edit. Measured, `apple` clicked, `x` typed at its end, a click outside: before, `edit:start`, `edit:keydown` ×2, `edit:input`, `edit:beforeUpdate`, `edit:updated`, `change` (among others); after, the same without `edit:start`. See "Open Questions", 1.

*Alternative rejected: drop every `edit:*` event in select mode, in `trigger()`.* One line, but it would also silence `edit:input`, which a page can use to load suggestions while the user types into the value.

### 9. A dead statement

`src/tagify.js`, `input.set()`: `if( !value && hideDropdown ) this.dropdown.hide.bind(this)` creates a bound function and drops it. Its variable `hideDropdown` has no other reader. Both go. An earlier session made it call `hide()`: three passing tests broke (#749, #1054 and a select-mode Backspace test), and the mark of #900, which it made pass, has since been fixed otherwise (the row of 2026-12-06 in "Fixed since"). Deleting it changes nothing: the statement never ran anything.

### The flaky test of the frame, patch 00 (`tagify-test-timing`)

`Backspace while the frame of the field has the focus never reaches the original field, in select mode, where it removes the value` (`tests/select-mode.spec.js`) focuses `<tags>` and presses Backspace at once. In select mode that focus opens the list, and the list's `onKeyDown`, which removes the value, is bound from a timer after `dropdown.show()`: the window "List opening" of `tagify-test-timing`. Proved with the page clock paused after `mount()`: the same two actions remove nothing and the value stays `apple`, in the three engines. `tagify-ci-and-prs` records failures in WebKit on CI, in Firefox under load and in Chromium with 4 workers; the one record that names its symptom (Chromium, #1555: "the value `apple` stayed") is this one. The fix waits for `listListens` in the select-mode row. Not a defect of Tagify: a user does not press a key within a few milliseconds of a focus.

It is patch 00, applied before every other: the test is in every run of `tests/select-mode.spec.js`, so it could fail any group's run. A literal dry run of this plan, with the patch last, stopped at task 1.2 when it failed there in WebKit (7 failed instead of 6).

## Goals / Non-Goals

**Goals:**

- The 15 marks disappear, with no assertion changed (`specs/select-mode/spec.md`).
- Each cause is one commit, reviewable alone.
- The known flaky test of select mode is fixed and leaves the list of flaky tests.

**Non-Goals:**

- `state.actions.addNew`, read in `onFocusBlur` and set nowhere. The change does not edit `onFocusBlur`, so it stays (the rule of the least change).
- A select field with a value and `userInput: false` cannot be reached with Tab (its input is hidden, the value's text is not editable, and, without `a11y.focusableTags`, the tag and `<tags>` have `tabIndex="-1"`). Read from the code, not measured, not marked.
- Rebuilding or committing `dist/`.

## Risks / Trade-offs

- **Patch 08 changes the events of a choice** → a breaking change with its release-notes line, decided by the maintainer (Open Questions, 1).
- **Patch 02 adds a focus from a timer** → it only moves the focus inside the field, or from `<body>`; the check of the active element keeps it from taking the focus from elsewhere, and `#394` pins that in WebKit.
- **Patch 03: Tab without `addTagOnBlur`** → Open Questions, 3.
- **Measured in Playwright's builds only** → the same builds CI uses.

## Not verified

- Desktop browsers. Everything ran in the builds Playwright ships.
- A field inside a shadow root: the check of patch 02 reads the root node's `activeElement`, which is `null` when the focus is outside the shadow root, and then the timer focuses the value, as before the change for the input.
- A real Android keyboard (cause 7): its typing was imitated with `insertText`. Undoing a change in the middle of an IME composition was not tried.
- The counts of `tasks.md` that include the three tests added with the review were worked out, not run, except `tests/select-mode.spec.js` and `tests/focus.spec.js` together in the three engines: 285 passed, 3 skipped.
- Select mode with a custom `tag` template whose text element differs from `tagify__tag-text`: patch 02 focuses `getTagTextNode()`, which finds the element by that class.
- Screen readers.
- Which part of patch 02 makes the fuzz test pass (cause 2).

## Seen on the way, not fixed here

- After a value typed into a select field is saved by leaving the field, `dropdown:show` fires (measured in Chromium, before and after this change).

## Migration Plan

One commit per patch, 00 to 09, each with the marks it removes; then one commit with the records (`tasks.md`, the rows of "Fixed since"). Rollback: `git revert` of any one commit; patches 02 and 05 belong together (05 removes the workaround that 02 makes unnecessary).

## Release notes

For the release notes, under the breaking changes (confirmed by the maintainer on 2026-12-13, Open Questions, 1):

> Select mode: choosing an option no longer fires `edit:start`, `edit:beforeUpdate` or `edit:updated`; it fires `add` and `change`, as the first choice in an empty field already did. Listen to `change` (or `add`) for the new value.

And under the fixes:

> Select mode keeps the focus after a value is chosen or removed, Tab moves to the next field, and a click in an empty field no longer throws (#1322, #725, #903, #1437). With `enforceWhitelist` the value cannot be typed into and Backspace removes it (#880); with `userInput: false` the keyboard cannot remove it.

And under the changes of behaviour (accepted by the maintainer on 2026-12-13, Open Questions, 3):

> Select mode: Tab after typed text selects it through the blur of the field, so with `addTagOnBlur: false` (or `'blur'` left out of `addTagOn`) Tab no longer selects typed text; it moves to the next field.

## Open Questions

None left. Answered by the maintainer on 2026-12-13, every recommendation accepted; the questions as they were put follow.

- 1: accept patch 08 as planned, a breaking change with the release-notes line above; a typed value fires the edit events without `edit:start`.
- 2: yes, Backspace on the focused frame removes the value; that is the intended behaviour.
- 3: accept; in select mode Tab selects typed text only through the blur.

1. **Patch 08, the events of a choice (breaking).** Recommended: accept it as planned, with the release-notes line above. A choice fires `add` and `change`, no `edit:*`; a click on the value fires no `edit:start`. One consequence to decide with it: a value of the user's own, typed into the value's text, still fires `edit:keydown`, `edit:input`, `edit:beforeUpdate` and `edit:updated`, but no longer `edit:start` (cause 8). Recommended: accept it, as the README row of `edit:start` now says; firing `edit:start` at the first typed key instead is possible, at the cost of a new branch in `onEditTagInput`.
2. **Backspace on the focused frame in select mode** (the row of 2026-12-04 in "Fixed since"). Row 1.12 of the deferred rows expected the value "unchanged"; since the change of that day, the focused frame opens the list, and Backspace in an open list with nothing typed removes the value cleanly, as the `backspace` setting says in every open list. Patch 00 (then numbered 10) makes the test of it wait for the list, so it pins that removal in every run. Recommended: confirm the removal as the intended behaviour. If not, the list's Backspace must skip a select field whose frame has the focus, a separate change.
3. **Tab without `addTagOnBlur` (patch 03).** In select mode Tab now adds typed text only through the blur, so with `addTagOnBlur: false` (or `'blur'` left out of `addTagOn`) Tab selects nothing and moves on. Recommended: accept; `addTagOn` is described for normal mode, and in select mode a typed value is a filter first.
