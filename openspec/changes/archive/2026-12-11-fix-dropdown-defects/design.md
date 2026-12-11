# Design

## Context

See `proposal.md` for the motivation. Everything below was run on 2026-12-07 in a scratch worktree of `origin/next` at `01177eb`, with `@playwright/test` and its builds of Chromium, Firefox and WebKit, the same in the three engines unless stated. The five causes were built there one on top of the other; `reference/01-…patch` to `reference/05-…patch` are their diffs, in order. Each patch holds the source of its cause, the removal of its marks and, for 3 and 5, its README row; patch 5 also adds one test.

Row names such as "deferred 1.6" are rows of `openspec/changes/archive/2026-12-05-overhaul-test-suite/scenarios.md` (their titles are in `written/` there); decision numbers are those of `decisions.md` in the same folder.

**Seen red first.** With the 8 marks of the requested scope removed and no fix, exactly those 8 tests failed in Chromium, each with the error its mark describes: no tag after the click on `0` (twice), one tag `F2YXJC2, F46R3L2`, no tag after one Tab with `tabKey: false`, the focus still in the field after Tab, the input still `ap` after the right arrow key, and the list in the document (twice). The last two are left out ("Left out").

**Each group alone.** On `origin/next`, each patch was applied in order, first its source part only, and its spec files run in the three engines: each time exactly the marked tests of that group failed with `Expected to fail, but passed.`, in each engine, and nothing else (the counts are in `tasks.md`, groups 1 to 5).

**The prototype, all five patches applied:**

- the suite in each engine, one engine at a time: Chromium 1012 passed, 18 skipped; Firefox 1011 passed, 19 skipped; WebKit 1003 passed, 27 skipped; each exit 0 and none flaky (on `origin/next` the counts are one lower in each: the added test);
- `pnpm run test:dist`: 1013 passed, 17 skipped, exit 0;
- `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs`, with and without `deferred`: both exit 0;
- the marks in `tests/*.spec.js`: 75 before, 69 after;
- an earlier run of all six patches (with the one left out) had one Firefox failure, "#776 with the keyboard, is called with the "keydown" event, and a promise that resolves adds the tag" (`tests/dropdown.spec.js`), a teardown timeout of the browser context under load; alone it passed 20 runs of 20, and the run above had no failure;

- on a clean `origin/next`, the five patches apply in order with `git apply --check`, and applied with `git apply --cached` they give exactly the tree that was tested.

## The causes

### 1. The item `0` (decision 10, #1363; rows dropdown 4.5, recipes 1.1)

`src/parts/suggestions.js`, `selectOption`. It finds the data of the clicked item in `suggestedListItems` (`tagData`), and then tests it with `if( !tagData && !isNoMatch )` (no data: close the list and return) and adds it with `addTags([tagData || this.input.raw.call(this)])`. A whitelist of numbers listed without typed text holds its items as numbers, so the item `0` is `tagData === 0`: the first test returns, after `dropdown:select` has fired. The strings `'0'` and the objects `{ value: 0 }` were never affected. The fix tests `tagData == null` and adds `tagData ?? this.input.raw.call(this)`: 2 lines changed and one comment. `normalizeTags` already turns the number into the tag `0`. Enter on a highlighted `0` takes the same function.

### 2. A string item with a comma, after typing (#208; row deferred 1.4)

`src/parts/suggestions.js`, `selectOption`. Listed without typed text, a whitelist of strings stays strings (`filterListItems` returns the items of the whitelist themselves), and `addTags(['F2YXJC2, F46R3L2'])` splits the string by the delimiters: two tags. After typing, `filterListItems` gives every item as an object, `{ value: 'F2YXJC2, F46R3L2' }`, and an object is never split (#661, decided as intended): one tag. Fix 98b0278 of 2019 made `normalizeTags` split every item of an array, strings and objects alike; d6dd974 of 2020 (#661) stopped the splitting of objects, and the filter already gave every item as an object after typing, so #208 came back for a suggestion chosen after typing.

The fix: when the chosen data is an object whose `value` is itself an item of the whitelist, `selectOption` adds that string instead, so a list opened by typing gives the same tags as one opened without typed text. 2 lines and a comment, in the branch that adds tags; the edit branch (a suggestion chosen while a tag is edited) and `dropdown:select` are left as they are. Not in mix mode, where the change of the tag from the typed text is another path (`addMixTags`).

*Alternative rejected: let `filterListItems` keep the string items as strings.* Every reader of `suggestedListItems` and `state.dropdown.suggestions` would get another shape after typing: the templates of the header and the footer, a custom `sortby`, and `show()`, which reads `suggestedListItems[0].value` in mix mode.

### 3. `autoComplete.tabKey` (decision 1; rows dropdown 2.8, keyboard 1.6)

`src/parts/suggestions.js`, the list's `onKeyDown`, its `Tab` case (which the `ArrowRight` case falls into) and the early `preventDefault()` at the top of the function, which repeats its condition (`fix-browser-differences`, part 1). The case completed the text when `!rightKey || !tabKey`. With the default `rightKey: false` that is always true, so `tabKey` changed nothing; and with both set to `true` Tab did not complete at all.

Decision 1: two Tabs (complete, then add) is the default; `tabKey: true` is that behaviour, `tabKey: false` makes one Tab add the tag; the default of `tabKey` therefore becomes `true`. The fix:

- `src/parts/defaults.js`: `tabKey: true`, with a comment that says what both values do.
- The `Tab` case completes when the key is not Tab (the right arrow key) or `tabKey` is `true`. With `tabKey: false` and a highlighted suggestion it does not return: it goes on into the `Enter` case below it, which chooses the suggestion exactly as Enter does (the guard `selectOption`, the hook `suggestionClick`, `selectOption()`, the next item highlighted).
- The early `preventDefault()` for Tab loses the `rightKey`/`tabKey` part of its condition: completing and choosing both keep the focus in the field.

`rightKey` no longer plays a part in what Tab does. 9 lines added and 5 removed in `suggestions.js`, one line in `defaults.js`, and the README row.

*Alternative rejected: keep the default `false` and make `false` mean two Tabs.* Decision 1 says the opposite, and the README has described `true` as the two Tabs since the setting came in.

### 4. Tab with nothing typed (decision 2, #1480, #293; row dropdown 2.9)

The same `Tab` case. With `dropdown.enabled: 0` the list opens on focus and highlights its first item (`highlightFirst`), so a Tab with nothing typed found a highlighted suggestion and completed the empty text to it: the suggestion was copied into the input and the focus stayed. The fix adds "text was typed" (`this.state.inputText`) to the condition of the case and to the early `preventDefault()`: without it the list gives the key back, the input's own handler leaves Tab to the open list (`if( this.state.dropdown.visible && !isManualDropdown ) return`, in `onKeydown` of `src/parts/events.js`) and prevents nothing, and the browser moves the focus. 3 lines.

The condition is shared with the right arrow key, which falls into the case: with nothing typed it completes nothing either. Before cause 5 the right arrow key reached the case only with `allowCaretBetweenTags: false`, and then copied the first suggestion into an empty input in the same way.

### 5. The right arrow key (decision 3; rows dropdown 2.10, keyboard 1.14)

`src/parts/suggestions.js`, the list's `onKeyDown`, its `ArrowRight` case, which falls into the `Tab` case to complete. It gave the key back when `allowCaretBetweenTags` was on, which is the default: "do not proceed if the caret is between tags and the user is trying to move the caret to the right". With the list open the input cannot move at all (`repositionScopeInput` returns `false` while `state.dropdown.visible`), so with the default settings the key did nothing.

Decision 3: with the default settings the key completes the text when the caret is at the end and there is no tag to move past. The fix gives the key back only in those two cases:

- `allowCaretBetweenTags` is on and a tag follows the input (`isNodeTag` of `DOM.input.nextElementSibling`, the test `repositionScopeInput` uses for `'right'`): as today, nothing happens there.
- Text follows the caret: a range from the caret to the end of the input is not empty. The key then moves the caret, as in any text field.

10 lines added and 4 removed. The second condition also holds with `allowCaretBetweenTags: false`, where the key used to complete from anywhere in the text. Without it the fix would have taken the key from every user who moves the caret back through a word while the list is open: with the first condition alone, the added test "with the caret inside the typed text, moves the caret and completes nothing" received `applex` where it expects `axp`, in Chromium.

The README row of `autoComplete.rightKey` already says that with `allowCaretBetweenTags` "accepting a suggestion with → applies when the input does not move", and the row of `dropdown.highlightFirst` that the suggestion "can be accepted with → key"; the patch adds "when the caret is at the end of the typed text" to the first.

## What changes

For a page or a program that uses Tagify, in normal mode:

- A whitelist item that is the number `0` is chosen like any other, with a click or Enter.
- A string item of the whitelist that holds a delimiter becomes one tag per part also when it is chosen after typing.
- **`autoComplete.tabKey` defaults to `true`.** With the default nothing changes: the first Tab completes, the second adds. With `tabKey: false` one Tab adds the highlighted suggestion and the focus stays in the field. With `rightKey: true` and `tabKey: true`, Tab now completes.
- Tab with nothing typed leaves the field, also while the list is open: nothing is copied into the input.
- **The right arrow key completes the suggested text with the default settings**, when the caret is at the end of the typed text and no tag follows the input. With the caret inside the text it moves the caret, also with `allowCaretBetweenTags: false`, where it used to complete.

## Goals / Non-Goals

**Goals:**

- The 6 marks of the five causes disappear, each in the commit of its cause, with no other test changed beyond the tables of those marks.
- The behaviour of `specs/suggestions-list/spec.md`.

**Non-Goals:**

- Mix mode and select mode: causes 3, 4 and 5 keep the `!isMixMode && !isSelectMode` of the `Tab` case, and cause 2 leaves mix mode out.
- The marks of the keys and the focus (`tests/keyboard.spec.js`, `tests/focus.spec.js`, `tests/remove-tags.spec.js`): the change planned beside this one.
- A list closed before it was drawn (rows deferred 1.6 and 1.7): see "Left out".
- Rebuilding or committing `dist/`.

## Left out

- **A list closed before it was drawn** (rows deferred 1.6 and 1.7; `tests/dropdown.spec.js`, "a list closed before it was drawn": "`dropdown.hide()` right after `dropdown.show()` leaves no list" and "a key that ends the match before the list of the previous key was drawn leaves no list"). Their marks stay.

  *Cause.* `src/parts/dropdown.js`, `show()` and `hide()`. `show()` fills the list at once but appends it to the page from a timer (`position()` and `render()`), binds its keys from a second one (only when the list was not visible) and fires `dropdown:show` from a third. `hide()` returns at once when the list is not in the page (`!document.body.contains(dropdown)`), so a `hide()` before the timers changes nothing: the list is appended, listens to keys, and `state.dropdown.visible` stays set. Typed fast, `Homex` against the whitelist `['Homer']` draws the list of `Home`, because `x` makes `show()` call `hide()` for no match before the timers ran.

  *The fix that was built* (11 lines added, 7 changed, not kept): `hide()` also ran when the list was not in the page but `state.dropdown.query` was set (`show()` sets it, `hide()` sets it to `null`), removed the element with `remove()` and fired `dropdown:hide` only for a drawn list; the three timers of `show()` did nothing once the query was `null`. It made both marked tests pass in the three engines, and a scratch test showed no `dropdown:` event after `show(); hide()`, a later `show()` drawing the list, and Enter after `Homex` adding `Homex`.

  *Why it is left out.* It made a passing test fail in WebKit, 40 runs of 40: "#1383 a click on the padding of an unfocused field shows the list" (`tests/dropdown.spec.js`) received no `dropdown:show`. Traced in WebKit: the click focuses the input (`onFocusBlur` calls `show()`), then the focus goes to `<tags>` itself (`focusout` with `relatedTarget` the scope: `onFocusBlur` calls `hide()` and focuses the input again), and the new `focusin` does not call `show()` because `state.dropdown.visible` stays set for 100 ms after a `hide()`. Today that `hide()` returns early, the pending timers draw the list, and the test passes only because of this defect. Chromium fires no such `focusout` and was not affected. Repairing both needs either a change of the focus handling in `onFocusBlur` (where the change for the keys and the focus is working) or a token per `show()` so that the second `focus` may show the list again without a second `dropdown:show`: more than the 20 lines this change allows itself for one cause, and a decision about the focus sequence that is not written down. Open question 6.

- **The dead assignment in `filterListItems`** (`src/parts/suggestions.js`, `this.state.dropdown.suggestions = exactMatchesList.concat(list);`, line 528 of `origin/next`, overwritten by the assignment of `sortedList` six lines later), left for this change by the review of #1537 on condition that it is on the path this change touches. None of the five patches touches `filterListItems`; cause 2 was fixed in `selectOption` (alternative rejected under 2). It stays for a tidying commit or the next change that edits that function.

## Decisions

### 1. One change, one pull request, one commit per cause

As in `fix-event-and-api-defects`. The patches are made one on top of the other and are applied in order: 1 and 2 touch `selectOption`, 3, 4 and 5 the list's `onKeyDown`, and 1, 3, 4 and 5 the same spec file.

### 2. Each fix at the place that produces the wrong state

As listed under "The causes"; every fix is 2 to 10 lines of source, and none renames, moves or tidies. Cause 3 reuses the `Enter` case for the Tab that chooses, rather than a second copy of it.

### 3. The tests are the specification

The marked tests change only by the removal of their marks. Where the last failing row of a table goes, so do the column of the reason, the `test.fail` line and the words of the comment that described the column (patches 1 and 2), as `39f25ef` did. One test is added (cause 5). No title changes, so `written/` and `check-scenarios.mjs` are untouched.

### 4. Release notes

Proposed, for the maintainer to confirm (task 7.1):

> **Changes that may affect you**
> - **`autoComplete.tabKey`** now defaults to `true`, which is what Tab already did: the first Tab on a highlighted suggestion completes the text, the second adds the tag. Set `tabKey: false` to make one Tab add the suggestion. Until now the setting changed nothing, except that with `rightKey: true` a `tabKey: true` stopped Tab from completing.
> - **The right arrow key** completes the suggested text with the default settings, when the caret is at the end of what you typed. Before, it did so only with `allowCaretBetweenTags: false`, and from anywhere in the text.
> - **A whitelist string with a comma** (or another delimiter) becomes one tag per part when it is picked from the suggestions after typing, as it already did when picked without typing (#208).
>
> **Fixes**
> - A whitelist item that is the number `0` can be picked from the suggestions (#1363).
> - Tab with nothing typed moves to the next field, also while the suggestions are open, instead of copying the first suggestion into the input (#1480, #293).

## Not verified

- **Desktop browsers.** Everything ran in Playwright's builds (task 7.2).
- **Select mode for cause 2** (open question 5) and **the right arrow key with a tag after the input** (open question 4): reasoned from the code, not measured.
- **A hook `beforeKeyDown` that resolves late**, with `tabKey: false`: the Tab goes into the `Enter` case inside the promise callback, as Enter does; the early `preventDefault()` covers it. Not measured with a slow hook.
- **The caret test of cause 5 in Firefox**, where the default action of a key can come before the promise callback (`fix-browser-differences`, part 1): the added test passed there 5 runs of 5, with the caret two characters from the end; with the caret one character from the end, Firefox may already have moved it to the end and complete. Not measured.

## Risks / Trade-offs

- **The default of `tabKey` changes** → the default behaviour stays the same; only pages that set `tabKey: false`, or `tabKey: true` with `rightKey: true`, see a difference. Release-notes line.
- **The right arrow key now acts on a key users press to move the caret** → only with the caret at the end of the text and the list open, where the key had nothing else to do; the added test pins the caret inside the text.
- **The change of the keys and the focus edits the same function** → it is planned at the same time from the same `origin/next`. Its fix of the `beforeKeyDown` rejection in the list's `onKeyDown` is expected near the early `preventDefault()` that causes 3 and 4 edit (lines 56 to 57 of `origin/next`), and the `ArrowRight` and `Tab` cases (lines 117 to 136). The patches of whichever change is merged second are regenerated on the other; the conditions of the two early `preventDefault()` calls (in `events.js` and `suggestions.js`) must stay in step.

## Migration Plan

Five commits in the order of the patches, then one commit with the rows of `decisions.md`. Rollback of a cause: `git revert` of its commit; for cause 3 the README row and the default go with it.

## Review of #1543 (2026-12-10)

A code review of the pull request (`/code-review`) reported six findings. Each was checked against the code; findings 1 and 3 were measured in Chromium on this branch and on `origin/next`, typed and untyped.

1. **`enforceWhitelist: true` refuses a whitelist string with a delimiter, after typing** (`selectOption`, cause 2). Measured: `{ whitelist: ['F2YXJC2, F46R3L2'], enforceWhitelist: true }`, typed `F2`, suggestion clicked: `origin/next` adds the one tag `F2YXJC2, F46R3L2`; this branch adds none (the string is split, and neither part is in the whitelist). Without typed text, `origin/next` already adds none: the untyped path had the defect, cause 2 carried it to the typed path. Real, made worse by this change. See open question 7.
2. **The right arrow key with a `beforeKeyDown` hook that resolves late** (`onKeyDown`, case `ArrowRight`, cause 5). The text after the caret is read inside the hook's `.then`; a hook that resolves after the browser moved the caret lets the key complete from inside the text. Not measured; follows from the code, as the early `preventDefault()` of Tab (causes 3 and 4) already does for Tab. Only with an asynchronous hook. See open question 8.
3. **A number of the whitelist becomes a string after typing** (`selectOption`, cause 2). Not confirmed: measured with `{ whitelist: [10, 11] }`, the tag's `value` is the string `"10"` on `origin/next` too, typed and untyped (`normalizeTags` trims every value to a string). No change of behaviour; the review's "before this PR the number was kept" is wrong. Restricting the unwrapping to strings would still state its purpose (only a string has delimiters). See open question 9.
4. **Shift+Tab is handled as Tab in the open list** (`onKeyDown`, early `preventDefault()` and case `Tab`). Real and older than this change: `e.shiftKey` is read nowhere. Not a mark of this change. See open question 10.
5. **`tabKey: false` chooses the suggestion whatever `addTagOn` says.** As decided: open question 2, answered on 2026-12-08. The README row of `tabKey` does not say it. See open question 11.
6. **The README row of `rightKey`** says that → accepts the suggestion "when the input does not move"; with a tag after the input and the list open, the key does nothing (open question 4, decision 3). Real: the README row is short of the decided behaviour. See open question 11.

## Open Questions

Each with the recommendation the patches follow. Answered by the maintainer on 2026-12-08: every recommendation accepted, so no patch changes (task 0.1). The breaking change of cause 3 (`tabKey` default `true`) is accepted too.

1. **Where the focus goes after the one Tab of `tabKey: false`.** Decision 1 says that one Tab adds the tag, not where the focus goes. The patch keeps it in the field, as Enter on a suggestion and the completing Tab do: the early `preventDefault()` covers both. Alternative: let Tab move the focus after adding, as Tab does on a typed text in an open list with no suggestion highlighted (decision 4; with no list open the focus stays). *Recommendation: keep it in the field*, so that the next tag can be typed at once; a second Tab with nothing typed leaves (cause 4).
   **Answer (maintainer, 2026-12-08):** the recommendation: the focus stays in the field.
2. **`tabKey: false` with an `addTagOn` that has no `'tab'`.** The patch chooses the suggestion all the same, as Enter in the list does whatever `addTagOn` says (`addTagOn` is about turning typed text into a tag). *Recommendation: keep it.* The alternative needs another condition in both places that test Tab.
   **Answer (maintainer, 2026-12-08):** the recommendation: Tab chooses the suggestion whatever `addTagOn` says.
3. **Tab with nothing typed on a suggestion highlighted with the arrow keys.** Decision 2 speaks of the list open with nothing typed; the patch reads it literally: Tab leaves the field even after ArrowDown highlighted an item, where it used to copy that item into the input. *Recommendation: keep it*: Enter chooses a highlighted item, and telling the highlight of `highlightFirst` from one made with the keys needs new state.
   **Answer (maintainer, 2026-12-08):** the recommendation: Tab with nothing typed leaves the field, even after ArrowDown.
4. **The right arrow key while a tag follows the input.** With `allowCaretBetweenTags` and the list open, the input cannot move past the tag, and the key does nothing, before and after. The README says "accepting a suggestion with → applies when the input does not move", which would mean completing; decision 3 says "when there is no tag to move past". *Recommendation: keep nothing*, as decision 3 and today; the user closes the list (Escape) to move past the tag.
   **Answer (maintainer, 2026-12-08):** the recommendation: the key does nothing while a tag follows the input.
5. **Cause 2 in select mode.** The patch excludes mix mode only, so in select mode a string option with a delimiter, chosen after typing, now becomes what it becomes without typed text (`addTags` with the string). Not measured: no test covers a select option with a delimiter. *Recommendation: keep it*, for one behaviour per item whichever way the list was opened; the alternative is one more condition (`!isSelectMode`) in patch 2.
   **Answer (maintainer, 2026-12-08):** the recommendation: accept the change in select mode.
6. **The list closed before it was drawn** (left out, see "Left out"). Who plans it, and what should a click on the padding do in WebKit: the scope click that closes an open list (`onFocusBlur`, `relatedTarget` the scope) also closes a list that the same click is opening. *Recommendation:* plan it as a change of its own after the change for the keys and the focus, with the WebKit focus sequence of #1383 as a test that must stay green; the fix built here (above) is its starting point.
   **Answer (maintainer, 2026-12-08):** the recommendation: a change of its own after fix-keyboard-and-focus-defects, with #1383 in WebKit as a test that must stay green.

Second round, from the review of #1543 (2026-12-10), each with options ranked 1 to 5 (5 the best fix):

7. **`enforceWhitelist` and a whitelist string with a delimiter** (finding 1). (a) 5: in `selectOption`, a chosen whitelist item is added whole when `enforceWhitelist` is on (wrapped as `{ value }` in both paths) and split when it is off: the item is allowed by definition, both paths agree, and the untyped defect goes too; a test with `enforceWhitelist` per path. (b) 3: unwrap only when `enforceWhitelist` is off: the typed path goes back to one tag, the untyped path keeps the older defect. (c) 1: revert cause 2. *Recommendation: (a).*
   **Answer (maintainer, 2026-12-11):** (a). Applied: `selectOption` adds a whitelist string whole as `{ value }` when `enforceWhitelist` is on, typed or not, and the string itself otherwise. Tests: `tests/add-tags.spec.js`, "with `enforceWhitelist`, a whitelist item that holds a comma, clicked in the suggestions … becomes one tag" (after typing, without typed text); red before in the three engines.
8. **The right arrow key with a late hook** (finding 2). (a) 4: read the text after the caret before calling the hook, as the early `preventDefault()` does, and use that in the case; 3 lines move. (b) 2: leave it, and say under "Not verified" that an asynchronous `beforeKeyDown` can complete from inside the text. *Recommendation: (a).*
   **Answer (maintainer, 2026-12-11):** (a). Applied: the text after the caret is read before `beforeKeyDown` is called. Test: `tests/dropdown.spec.js`, "with a `beforeKeyDown` hook that resolves later, the caret inside the typed text still completes nothing"; red before in the three engines.
9. **Numbers** (finding 3). (a) 4: unwrap only a `typeof … == 'string'` value: no change of behaviour, the condition says why. (b) 3: leave the code as it is. *Recommendation: (a), one condition.*
   **Answer (maintainer, 2026-12-11):** (a). Applied in the same condition as 7: only a `string` item is unwrapped.
10. **Shift+Tab** (finding 4). (a) 4: a change of its own, with the decision (Shift+Tab leaves the field backwards in an open list) and a test. (b) 3: add `!e.shiftKey` to both Tab conditions here, with a test: small, but a behaviour outside this change's marks. (c) 1: leave it unrecorded. *Recommendation: (a).*
   **Answer (maintainer, 2026-12-11):** (a). A change of its own, later; nothing here.
11. **The README rows** (findings 5 and 6). (a) 5: `tabKey`: "…whatever `addTagOn` says"; `rightKey`: "…when the input does not move and no tag follows it". (b) 1: leave them. *Recommendation: (a).*
   **Answer (maintainer, 2026-12-11):** (a). Applied: both README rows.
