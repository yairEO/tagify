# Design

## Context

See `proposal.md` for the motivation. Everything below was run on 2026-12-11, on Windows 11, in a worktree of `origin/next` at `40ab6df`, with `@playwright/test` 1.65.1 and its builds of Chromium, Firefox and WebKit. The four causes were built there one on top of the other; `reference/01-…patch` to `reference/04-…patch` are their diffs, in order. Each patch holds the source of its cause, its tests and, for 01 to 03, its README sentence.

Decision numbers are those of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`. "The keys change" is `fix-keyboard-and-focus-defects` (#1544, merged, folder `openspec/changes/fix-keyboard-and-focus-defects/`, not archived yet); "the list change" is `fix-dropdown-defects` (#1543, archived as `openspec/changes/archive/2026-12-11-fix-dropdown-defects/`).

**Seen red first, group by group,** in the order of `tasks.md`: the tests and README part of each patch applied, then its spec file run in the three engines, then the source part, then the same run again. Every red failure was an assertion of a new or changed test, for the reason of its group, and nothing else failed:

| Group | Spec file | Red (tests part only) | Green (with the source) |
|---|---|---|---|
| 1 | `tests/keyboard.spec.js` | 12 failed (4 tests × 3 engines): the tag `c` or the input not focused after Enter or Space on a × | 203 passed, 1 skipped |
| 2 | `tests/keyboard.spec.js` | 3 failed (1 × 3): the input reads `Z` in Chromium (the text became a tag), `Zxy` in Firefox and WebKit (the input moved past `b`, the caret at the start of the text) | 206 passed, 1 skipped |
| 3 | `tests/dropdown.spec.js` | 9 failed (3 × 3): the button `before`, or the × of `b`, not focused after Shift+Tab | 429 passed |
| 4 | `tests/remove-tags.spec.js` | 1 failed, Firefox only: `b` removed by the Backspace that empties the input | 87 passed |

**The prototype, all four patches applied:**

- the whole suite, one engine at a time: Chromium 1,041 passed, 18 skipped; Firefox 1,040 passed, 19 skipped; WebKit 1,032 passed, 27 skipped; each exit 0, none retried;
- `pnpm run test:dist`: 1,042 passed, 17 skipped, exit 0;
- the tests of this change (`-g` of task 5.7: the rows of the × in the table, the two tests of the last tag, the Enter test of the keys change, and the tests of groups 2 to 4, 16 per engine), `--repeat-each=20 --retries=0` in the three engines in one run: 960 passed (16 tests × 3 engines × 20), exit 0;
- `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs`, with and without `deferred`: both exit 0;
- the marks in `tests/*.spec.js`: 61 before and after;
- on a clean `origin/next`, the four patches applied in order with `git apply --check` and `git apply` give exactly the tested tree (the files compared byte for byte).

The probes of "what the fix makes reachable" below ran as a scratch spec file in the three engines, on `origin/next` and with the patches.

## The causes

### 1. Enter or Space on a focused × (open question 5 of the keys change)

`src/parts/events.js`, `onWindowKeyDown`, the cases `' '` and `'Enter'`: with the × as `e.target` they called `removeTags(e.target.parentNode)` and nothing else. Since cause 4 of the keys change a focused × keeps the focus, so the focus stayed on the × while its tag faded out, and fell to `<body>` when the element was removed. The case `Backspace`/`Delete` of the same function, since the review of #1544, focuses the next sibling of the tag, or the input (`(nextTag ? nextTag : this.DOM.input).focus()`). The fix does the same in both cases: read `nextTag` before `removeTags`, focus it or the input after (8 lines added, 3 changed or removed, with the comment). Tests: `tests/keyboard.spec.js`, the table of keys on a focused tag and its ×, rows "Enter" and "Space" on the × (focus column `null` → `tag c`), and the new "with `a11y.focusableTags`, Enter (Space) on the focused × button of the last tag removes it and focuses the empty input".

**What the fix makes reachable, and what the tests check for it.** The focus now lands, during the keydown, on a tag or on the input. A key's later events then go there: Enter on a focused tag starts editing it (`onWindowKeyDown`), and Enter in the input could add a line break. Measured in the three engines: neither happens; the input stays empty (its `innerHTML` is `""`), and no `edit:start` or `add` fires. The tests assert both, and every row of the table now asserts that no `edit:start` fired. A `preventDefault()` for Enter, as Space has, was tried and dropped: the tests pass without it in the three engines, and the change of the least does the job.

*Alternative rejected: fold Space and Enter into one case.* It saves two lines and moves the Enter case's code for a focused tag (`editTag`) under a condition; the review reads a move.

*Alternative rejected: focus the input always (`focusInputOnRemove`).* That setting is about a click on the × (its README row since #1544); a key on a focused tag already goes to the next tag, and the keyboard user is in the middle of the tags.

### 2. ArrowRight in typed text (open question 1 of the keys change)

`src/parts/events.js`, `onKeydown`, case `ArrowRight`: `repositionScopeInput('right')` moved the input past the tag after it whenever there was one, also when the input held text. It holds text after the user moved the empty input between two tags and typed. Moving a focused element blurs it in Chromium, so the blur turned the text into a tag (tags `a`, `b`, `Z` in the test); Firefox and WebKit kept the text and put the caret at its start. The fix is cause 2 of the keys change for the other arrow: `!s &&` in front of `repositionScopeInput('right')`, where `s` is the trimmed text read when the key is pressed. 1 line. Test: `tests/keyboard.spec.js`, "ArrowRight in text typed between two tags moves the caret inside the text, and the input stays before the next tag". The README rows of `allowCaretBetweenTags` ("← and → move it only while it is empty") and `autoComplete.rightKey` ("→ first moves an empty input past the next tag") change.

**Decision 3 and the list's own ArrowRight.** With the list open the input never moves (`repositionScopeInput` returns `false` while `state.dropdown.visible`), so the fix changes nothing there: the list's `onKeyDown` (`src/parts/suggestions.js`, case `ArrowRight`) completes the text when no tag follows the input and no text follows the caret, and returns while a tag follows (open question 4 of the list change). Measured in the three engines, `whitelist: ['apple']`, the input moved between `a` and `b`, `ap` typed, the list open, ArrowRight, `Z`: the input reads `apZ` and stays between the tags, before and after the fix. The branch `autoComplete.rightKey` of `onKeydown`, which the fix now lets text reach while a tag follows, adds `state.inputSuggestion || state.ddItemData`; read from the code, both are set by the list, while it is open, where the input could not move before either, so nothing new should be reachable there (not measured with `rightKey: true`; see "Not verified").

*Alternative rejected: the check inside `repositionScopeInput`.* As for ArrowLeft (the keys change, cause 2): it is a documented method, and its `reset` on blur must move the input whatever it holds.

### 3. Shift+Tab in the open list (open question 10 of the list change)

`src/parts/suggestions.js`, the list's `onKeyDown`: `e.shiftKey` is read nowhere, so Shift+Tab took the paths of Tab. The early `preventDefault()` (the condition of the `Tab` case, repeated) kept the focus, and the `Tab` case completed the typed text (`tabKey: true`, the default) or fell through into the `Enter` case and chose the suggestion (`tabKey: false`). The fix: `!e.shiftKey` in the early condition, and at the top of the `Tab` case `if( e.key == 'Tab' && e.shiftKey ) return true`, which gives the key back as the case already does with nothing highlighted. The `e.key == 'Tab'` keeps Shift+ArrowRight, which falls into the case, as it is. 5 lines (1 changed, 4 added). Tests: `tests/dropdown.spec.js`, "by default (with `autoComplete.tabKey: false`), Shift+Tab on a highlighted suggestion leaves the field backwards, and completes and chooses nothing" (a loop of two) and "with `a11y.focusableTags`, Shift+Tab on a highlighted suggestion moves the focus back to the × button of the tag before the input". The README row of `autoComplete.tabKey` gets one sentence.

**What then happens to the typed text.** The input's own handler (`onKeydown`, case `Tab` into `Enter`) leaves Tab to the open list (`if( this.state.dropdown.visible && !isManualDropdown ) return`), and its early `preventDefault()` does not cover a list that handles the key; `onWindowKeyDown` returns for the input. So the browser moves the focus, and the blur adds the typed text `ap` as a tag (`addTagOnBlur`, the default), as Tab does on typed text with no suggestion highlighted (decision 4). Measured in the three engines; the tests assert it. See "Open Questions", 1.

**With `a11y.focusableTags` (made reachable by the fix).** Shift+Tab from the input then goes to the × of the tag before it, inside the field. Measured in the three engines: the × of `b` has the focus, the tags are `a`, `b`, `ap`, and no `dropdown:select` fires; before the fix the input read `apple` and kept the focus. The blur of the input adds `ap` although the focus stays inside `<tags>`. The test pins it.

**Not changed: Shift+Tab with typed text and no list open.** The input's own handler treats it as Tab too (`onKeydown`, case `Tab`; and its early `preventDefault()`): measured, the text becomes a tag and the focus stays in the input, in the three engines, before and after the fix (#1475 decides that for Tab). Out of the scope that was decided ("in the open list"); see "Open Questions", 2.

*Alternative rejected: `!e.shiftKey` in `hasHighlighted`.* Shorter, but `hasHighlighted` also decides the completion of ArrowRight, so Shift+ArrowRight at the end of the text would stop completing.

### 4. The twin of #910 in the open list (open question 4 of the keys change)

`src/parts/suggestions.js`, the list's `onKeyDown`, case `Backspace`, read `this.input.raw.call(this)` inside the `beforeKeyDown` promise callback to decide that the input is empty. Firefox runs that callback after the key's own action, so the Backspace that deleted the last character found `""` and called `removeTags()`. Measured with `whitelist: ['xyz']`, `dropdown: { enabled: 1 }`, tags `a` and `b`, `x` typed and the list open: Firefox removes `b` with the `x` (before the fix), Chromium and WebKit keep both. The fix reads the text when the key is pressed, before the hook is called, next to `textAfterCaret` (`const text = this.input.raw.call(this)`), as patch 05 of the keys change did in `onKeydown`; the case reads `text`. Named `text`, not `value`: the `Tab` case of the same callback declares a `var value`. 4 lines added, 3 removed. Test: `tests/remove-tags.spec.js`, "#910 with the suggestions open, the Backspace that deletes the last typed character removes no tag".

Measured after the fix, the same setup: the first Backspace removes no tag in the three engines and closes the list (`enabled: 1`, nothing typed), and the next Backspace, handled by the input's own handler, removes `b`. Before the fix, Firefox removed `b` already at the first.

*Alternative rejected: read the text inside the callback and add back what the key deleted.* It guesses the browser's action; reading it before the action is what `onKeydown` already does.

## What changes

For a program or a page that uses Tagify, in normal mode:

- With `a11y.focusableTags`, Enter or Space on a focused × removes its tag and focuses the next tag, or the input after the last one.
- ArrowRight in an input that holds text moves the caret inside the text; only an empty input moves between the tags.
- Shift+Tab in an open list with typed text leaves the field backwards: it completes and chooses nothing; the typed text is added by the blur.
- In Firefox, Backspace in an open list deletes the last typed character without removing a tag.

## Goals / Non-Goals

**Goals:**

- The behaviour of the two spec deltas, each pinned by a test red before its fix.
- No existing assertion changes, except the focus column of two rows of the table of group 1 (it said "not checked here").

**Non-Goals:**

- Shift+Tab with no list open ("Open Questions", 2).
- Mix mode and select mode. Measured, unchanged by the fix: in mix mode, Enter on the focused × of the last tag leaves the focus on the × (Chromium, WebKit) or on `<body>` (Firefox), before and after; the next element sibling of a mix-mode tag is a `<br>` or another tag. See "Not verified".
- Rebuilding or committing `dist/`.

## Decisions

### 1. One change, one pull request, one commit per cause

As in the two changes it follows. The patches are stacked (each made on top of the one before) and are applied in order: 01 and 02 touch `onWindowKeyDown` and `onKeydown` of `src/parts/events.js` and the same spec file; 03 and 04 touch the list's `onKeyDown`. The commit subjects are in `tasks.md`.

### 2. Each fix at the place that produces the wrong state, reusing the code beside it

Cause 1 repeats the two lines of the Backspace case beside it; cause 2 the guard of ArrowLeft; cause 3 the `return true` the `Tab` case already has; cause 4 the read-it-now of patch 05 of the keys change. None renames, moves or tidies.

### 3. The tests

Each group adds tests in the area's spec file, next to the tests of the same keys, red before its fix in the engines named under "Context". One table changes: the two rows that did not check the focus now do, and all its rows check that no edit started. No title quoted by `written/` changes, so `check-scenarios.mjs` is untouched.

### 4. Release notes

Proposed, in the plain style of the releases of the two changes it follows; the maintainer confirms them (task 6.2):

> **Fixes**
> - With `a11y.focusableTags`, Enter or Space on a focused × moves the focus to the next tag, or to the input, as Backspace does; it used to be lost.
> - → in text you are typing between two tags moves the caret inside the text; it moves between the tags only when nothing is typed.
> - Shift+Tab while the suggestions are open moves to the previous field instead of completing or adding the highlighted suggestion.
> - Firefox: Backspace while the suggestions are open no longer removes a tag together with the last typed character (#910).

None is listed under "Changes that may affect you".

## Not verified

- **Desktop browsers.** Everything ran in Playwright's builds. Enter and Space on a focused ×, and Shift+Tab with the list open, are worth one look in a desktop browser (task 6.1).
- **A screen reader** with `a11y.focusableTags`, after Enter on a ×.
- **Mix mode and select mode** for causes 1 and 3. Cause 3 keeps the list's mix- and select-mode paths as they were (they already gave Tab back); cause 1 runs in mix mode too, where the measured result is unchanged (Non-Goals). Select mode was not measured.
- **A `beforeKeyDown` hook that resolves late** for cause 4: the text is now read before the hook is called, so the result cannot depend on it; not measured with a slow hook.
- **`autoComplete.rightKey: true` with text typed between two tags and no list open**, which cause 2 lets reach the `rightKey` branch of `onKeydown`: expected to add nothing, as neither `inputSuggestion` nor `ddItemData` is set without a list.
- **Key repeat**: Enter held on a ×: the repeated keydown reaches the next tag, which then enters edit mode, as Enter on a focused tag does. Follows from the code; not measured.

## Risks / Trade-offs

- **A page that relied on the focus leaving the field after Enter on a ×** → it now stays on the next tag or the input, as after Backspace.
- **Shift+Tab with typed text now adds that text as a tag on the way out** (by the blur), where it used to complete it and keep the focus → the same as Tab with no suggestion highlighted (decision 4); "Open Questions", 1, asks whether the text should be dropped or kept instead.

## Migration Plan

Four commits in the order of the patches, then one commit with the rows of `decisions.md` and this change's `tasks.md`. Rollback of a cause: `git revert` of its commit.

## Open Questions

Each with options ranked 1 to 5 (5 the best fix) and a recommendation. The patches follow the recommendations.

1. **What Shift+Tab does with the typed text in an open list.** The brief said "leaves the field backwards, untouched"; the patch leaves the text to the blur, which adds it as a tag (`addTagOnBlur`), as Tab does on typed text with no suggestion highlighted (decision 4). (a) 5: as the patch: Shift+Tab is a plain blur, so `addTagOnBlur` decides, the same for Tab and Shift+Tab, and no new code. (b) 2: keep the text in the input and add nothing: needs a guard against the blur's add for this one key, which no setting describes. (c) 1: drop the text. *Recommendation: (a).*
   **Answer (maintainer, 2026-12-11):** (a): the blur decides, as for Tab.
2. **Shift+Tab with typed text and no list open.** The input's own handler treats it as Tab: the text becomes a tag and the focus stays in the input (#1475 for Tab), measured in the three engines. (a) 4: leave it; the scope decided was the open list, and #1475 (adding and staying, so that the next tag can be typed) holds for either direction. (b) 3: a follow-up change in which Shift+Tab always leaves the field backwards (adding the text by the blur): `!e.shiftKey` in the early `preventDefault()` of `onKeydown` and in its `Tab` case, with a test; it changes what #1475 users see with Shift. (c) 1: leave it unrecorded. *Recommendation: (a)*, recorded here; (b) only if users ask.
   **Answer (maintainer, 2026-12-11):** (a): left as it is; the open list is this change's scope.
3. **Mix mode after Enter or Space on a focused ×.** The focus stays on the × that fades out or falls to `<body>`, before and after this change (Non-Goals): the next element sibling of a mix-mode tag is not always a tag. (a) 3: a follow-up with mix-mode tests, putting the caret after the removed tag. (b) 3: leave it; the Backspace case beside it relies on the same `nextElementSibling` in mix mode (not measured). (c) 1: extend cause 1 here, unmeasured. *Recommendation: (b)*; mix mode with `a11y.focusableTags` has no test and no report.
   **Answer (maintainer, 2026-12-11):** (b): left as it is.
