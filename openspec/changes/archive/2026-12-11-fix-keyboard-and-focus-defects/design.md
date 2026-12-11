# Design

## Context

See `proposal.md` for the motivation. Everything below was run on 2026-12-07, on Windows 11, in a worktree of `origin/next` at `01177eb`, with `@playwright/test` and its builds of Chromium, Firefox and WebKit. The six causes were built there as six stacked commits; `reference/01-…patch` to `reference/06-…patch` are their diffs, in order. Each patch holds the source of its cause and the removal of its marks; patch 02 also holds its README sentence, and patch 06 the two passing tests it changes and one sentence of the skill `tagify-internals`.

Row names such as "deferred 3.5" (row 5 of "deferred, batch 3") are rows of `openspec/changes/archive/2026-12-05-overhaul-test-suite/scenarios.md`; decision numbers are those of `decisions.md` in the same folder.

**Seen red first.** With the nine marks of the requested scope removed and no fix, the ten tests ran in the three engines: 26 failed, 4 passed (the two tests whose mark names one engine, in the other engines). Each failure was the one its mark describes: `uncaught errors in the page` for the hook (Chromium, Firefox and WebKit); the input text `X` (Chromium) or `Xabcd` (Firefox, WebKit) for ArrowLeft; `a`, `c`, `b` in the value and the field for the tag between two tags; `after Tab number 2` and `after Shift+Tab number 1` the × not focused, and no `remove` for Enter on the ×; the input not focused after the click on the padding; `b` removed by the second Backspace in Firefox; and in WebKit the focus in Tagify's input after the click below the field.

**The prototype, all six patches applied:**

- the red step of each group, run on its spec files in the three engines with the source part applied and the marks kept: exactly the counts that `tasks.md` announces (6, 3, 3, 9, 1 and 9 failed), each a marked test that passed unexpectedly, or for group 6 also the two passing tests it changes;
- the whole suite in the three engines, in one run: 3,023 passed, 64 skipped, exit 0, none retried (each engine runs 1,029 tests);
- before the two tests of cause 6 were changed, the whole suite failed exactly those two in each engine and the #1064 test in WebKit, whose mark had been removed to look at it;
- `pnpm run test:dist`: 1,012 passed, 17 skipped, exit 0;
- `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs`, with and without `deferred`: both exit 0;
- the marks in `tests/*.spec.js`: 75 before, 67 after;
- on a clean `origin/next`, the six patches applied in order with `git apply --check` and `git apply` give exactly the tested tree (`git diff` against it prints nothing);
- known noise: "Backspace while the frame of the field has the focus never reaches the original field, in select mode, …" failed 2 of 20 runs in WebKit with the patches and 4 of 20 on `origin/next` (listed in `tagify-ci-and-prs`).

## The causes

### 1. A hook that rejects a key in the open list (row keyboard 2.14)

`src/parts/suggestions.js`, `onKeyDown` of the list, called `hooks.beforeKeyDown(e).then(…)` with no `catch`. A hook that rejects, which cancels the key (decision 2 of `fix-browser-differences`), left an unhandled rejection in the page, which the `page` fixture reports. `onKeydown` of the input ends the same chain with `.catch(err => err)`; the list's handler now ends it the same way. One line. Tests: `tests/keyboard.spec.js`, "the `beforeKeyDown` hook › when it rejects ArrowDown in an open list, …" and "… rejects Enter in an open list, …".

*Alternative rejected: `.catch(err => logger.warn(err))`, as the `suggestionClick` hook has.* A rejected `beforeKeyDown` is the documented way to cancel a key, not an error; the input's handler does not log it either.

### 2. ArrowLeft in typed text (row deferred 3.5)

`src/parts/events.js`, `onKeydown`, case `ArrowLeft`: `repositionScopeInput('left')` moved the input in front of the tag before it whenever there was one, also when the input held text. Moving a focused element blurs it in Chromium, so the blur turned the text into a tag; Firefox and WebKit kept the text and put the caret at its start. The fix moves the input only while its text is empty (`s`, the trimmed text read when the key is pressed); with text, the key does what it does in any text field. Test: `tests/keyboard.spec.js`, "ArrowLeft in text typed after the tags moves the caret inside the text, and the input stays after the last tag". The README row of `allowCaretBetweenTags` gets one sentence (patch 02).

*Alternative rejected: move the input only when the caret is at the start of the text.* The input would still move with its text, which Chromium turns into a tag on the blur the move causes; keeping the text and the caret across the move is new code, for a behaviour nobody decided.

*Alternative rejected: the check inside `repositionScopeInput`.* It is a documented method (README, "Methods"), and its `reset` on blur must move the input whatever it holds.

ArrowRight is left as it is: the input stands after the last tag while the user types, so ArrowRight has no tag to move past, except when the user first moved the empty input between two tags and then typed. Decision 3 (ArrowRight completes the text) is a mark of the suggestions list, in the sibling change. See "Open Questions", 1.

### 3. A tag added between two tags (row deferred 3.6)

`src/tagify.js`, `addTags`. `appendTag` inserts the new elements before the input, wherever it stands, but `postProcessNewTagNode` pushes each new tag at the end of `tagify.value`, and `update()` writes that order to the original field. The fix calls `updateValueByDOMTags()` after `appendTag` when a tag element follows the input: it rebuilds `value` from the elements in their order (skipping refused and hiding ones, as `value` does) and calls `update()`. It runs before the `add` events, so their `index` is the place of the tag on screen. Only adds with at least one new element run it, so select mode (where `selectTag` replaces the value and `addedTags` stays empty) and mix mode (which returns earlier) are untouched. Test: `tests/keyboard.spec.js`, "a tag typed with the input between two tags is added there, in the DOM, in the value and in the field". The row notes that a suggestion chosen while the input stands between tags goes the same way; it takes the same path.

*Alternative rejected: insert into `value` at the element's index in `postProcessNewTagNode`.* At that point the new element is still in a fragment, not in the field.

*Alternative rejected: call `updateValueByDOMTags()` on every add.* After it the entries of `value` are the elements' own data objects, as after `replaceTag`; doing that on every add changes more than this defect needs.

### 4. A focused × hands the focus to the input (rows deferred 3.8 to 3.10)

`src/parts/events.js`, `onFocusBlur`: whenever a × got the focus (`focusin` with a × as target), and `focusInputOnRemove` is on (the default), the input was focused at once. It was written for a click on the × (commit `9743bab`, 2024: keep the field focused when the last tag is removed while the list is open) and made optional for #1444. With `a11y.focusableTags` the × buttons have `tabIndex="0"`, so Tab and Shift+Tab land on them too, and were sent back to the input: Tab from the tag `a` ended in the input, Shift+Tab from the input came back to it, and Enter on a focused × went to the input. The fix moves the three lines to the place the removal by click happens, the × branch of `onClickScope`: the input is focused right after `removeTags`, under the same conditions (not mix mode, `focusInputOnRemove`). Tests: `tests/keyboard.spec.js`, "with `a11y.focusableTags`, Tab walks over each tag and its × button, …", "…, Shift+Tab from the input walks back …" and "…, Enter on the focused × button of a tag removes the tag".

What a click on a × does is the same in the end: the tag is removed and the input has the focus. In between, from the press to the release of the button, the focus is on the ×, where it used to go to the input at the press. The `blur` and `focus` events fire as before, `blur` at the press (the input loses the focus to the ×) and `focus` at the click. The tests of `focusInputOnRemove` (#1444, both values) and every other test that clicks a × pass.

*Alternative rejected: keep the focus handover, and skip it when `a11y.focusableTags` is on.* A click on a × would then leave the focus on the ×, which goes away with its tag: the focus would end on `<body>`, unless the click path refocuses too, which is this fix plus a condition.

*Alternative rejected: tell a click from a key with `:focus-visible`.* Each engine decides `:focus-visible` by its own rules.

### 5. Firefox: the Backspace that deletes the last character removes a tag (#910; row remove-tags 1.3)

`src/parts/events.js`, `onKeydown`, case `Backspace`, read `e.target.textContent` inside the hook's promise callback to decide that the input is empty. Firefox runs that callback after the key's own action: measured with a listener of the input, the `input` event of the deletion came before the callback, which then read `""` and removed the tag before the input. Chromium and WebKit run it before. The fix reads the text once, when the key is pressed, next to `s` (`var text = e.target.textContent, s = this.trim(text)`), and the Backspace case reads that. Test: `tests/remove-tags.spec.js`, "#910 Backspace deletes typed spaces first, and removes a tag only in an empty input". The same defect hit one typed character: row remove-tags 1.4 keeps two typed characters in its test for that reason ("with one, the Backspace that empties the input also removes `b` in Firefox"); it now behaves as in the other engines.

*Alternative rejected: decide on `s`, the trimmed text.* A Backspace on a single typed space would then remove the tag as well, which is what row 1.3 says must not happen.

### 6. A click on the padding of an unfocused field (decision 34, #1166; row deferred 3.12)

`<tags>` has `tabIndex="-1"`, so a click on its padding or its edge focuses `<tags>` itself. For a field that already has the focus, `onFocusBlur` sees the input lose the focus to `<tags>` and focuses the input again (#1166, a passing test). For a field without the focus nothing did: `<tags>` kept the focus, got `tagify--focus`, and the typed text went nowhere. The fix (`src/parts/events.js`, `onFocusBlur`, 5 lines at its top): an event whose target is `<tags>` itself is not handled as a focus or a blur of the field; a `focusin` on it focuses the input, outside select and mix mode. The input's own `focusin` then does what a click on the input does. Measured with `dropdown.enabled: 0`, in the three engines: the events are `focus`, then `dropdown:show`, once each, and the input has the focus; the `focusout` of `<tags>` that follows is ignored too, so no `blur` fires in between. Test: `tests/focus.spec.js`, "a click on the padding of a field that does not have the focus focuses the input, and the typed text lands in it".

**Two passing tests pin the old behaviour, and change with this patch.** The full suite with the fix failed exactly these two, in the three engines, and nothing else:

- `tests/add-tags.spec.js`, "#1309 focusing the border of the field and leaving it adds nothing" (row add-tags 1.8) checked, as its first step, that the click on the border leaves the focus on `<tags>`. Its subject, that leaving adds nothing, holds with the fix; the step now checks that the input has the focus (decision 34). The row's note asks for that first step on purpose ("After the first click `document.activeElement` is the `<tags>` element in all three engines: assert it, otherwise the test proves nothing"): the fix of #1309, `00a96ba`, is in the blur handling of `<tags>` (the text read from the input, not from `e.target`), and with patch 06 a `focusout` of `<tags>` itself returns before that code in normal mode, so the blur that #1309 was about (a `focusout` whose target is `<tags>`) no longer happens in the changed test, which would not catch a return of that defect.
- `tests/select-mode.spec.js`, "Backspace while the frame of the field has the focus never reaches the original field, in normal mode, where it changes nothing" (row deferred 1.12, "Fixed since" of 2026-12-04). It focuses `<tags>` with `locator.focus()` and presses Backspace. With the fix the focus goes on to the empty input, where Backspace removes the last tag, as it does after a click on the input. The row becomes "…, in normal mode, where the input gets the focus and the key removes the last tag": the tag `apple` stays, one `remove`, the input focused; the original field is still never focused, which is what the test is for. The select-mode row does not change. The prefix of the title, which `written/deferred.md` quotes, stays.

Decision 34 says "a click anywhere in the field focuses the input", so the two tests contradict it; but a passing test changes only by the maintainer's decision, so this group waits for the answer to "Open Questions", 2, and can be dropped alone (it is the last patch). The skill `tagify-internals` says that `<tags>` keeps the focus after such a click; patch 06 updates that sentence.

History, so that this is not undone or redone: `3a391dc` (2023, #1166) focused the input on every click on `<tags>`; `f060eae` (2025, #1383: the list opened and closed at once on such a click) moved that to every `focusin` outside select mode; `704b3b7` (2025) commented it out, because a `focusin` on a focusable tag, or on a readonly field, then sent the focus to the input. This fix reacts to `<tags>` itself only, not to its tags.

*Alternative rejected: focus the input from the `click` on `<tags>`, as `3a391dc` did.* The click comes after the press already focused `<tags>`, so `focus` fires for `<tags>` and again for the input, with the list shown in between: the family of #1383.

*Alternative rejected: take `tabIndex` off `<tags>`.* A click on the padding of a focused field would then blur it, which is what #1166's own guard (`relatedTarget === this.DOM.scope`) relies on not happening.

*Alternative rejected: react only to a pointer, so that `locator.focus()` on `<tags>` keeps the focus there.* It would spare the frame test, not the #1309 test, and needs a `mousedown` listener that Tagify does not have.

Select mode is left out because there a focused frame opens the list, and Backspace on it removes the value ("Fixed since", 2026-12-04). Mix mode is left out because it is out of the scope of this change and was not measured. A readonly field: the tests of `tests/readonly.spec.js` pass with the fix; a click on the padding of a readonly field still leaves the focus on `<tags>` (measured with all six patches in the three engines, for the `readonly` attribute and for `setReadonly(true)`; a field created readonly does not bind `onFocusBlur` at all). Nothing asserts either.

## The mark left out

`tests/focus.spec.js`, "#1064 #949 a click beside or below the field does not focus it", marked for WebKit on Windows only. Measured with listeners on the document: the click 20 px below the field has the page's `<div>` as its target for `mousedown`, `mouseup` and `click`; between `mousedown` and `mouseup` WebKit focuses Tagify's input and puts the caret in it (offset 0), with no Tagify code involved: WebKit places the caret at the editable position closest to the click. Chromium puts it in the text node after the input (the zero-width character of `f74c157`, the fix of #949; #1064 was fixed by `4060b04`, in the stylesheet) and focuses nothing. The Linux build of WebKit, which CI runs, passes, so the position depends on the layout of the fonts. Tagify could only prevent the browser's own `mousedown` action on the whole page, which would reach far beyond the field; and the build that shows it is not one any user runs (Safari is macOS only). It stays marked. See "Open Questions", 3.

## What changes

For a program or a page that uses Tagify:

- A `beforeKeyDown` hook that rejects a key while the list is open cancels the key without an unhandled rejection.
- ArrowLeft in an input that holds text moves the caret inside the text; only an empty input moves between the tags.
- A tag added while the input stands between two tags is at that place in `tagify.value`, in the original field and in the `index` of its `add` event (measured: `index` 1 for `b` between `a` and `c`).
- With `a11y.focusableTags`, Tab and Shift+Tab walk over each tag and its × button, and Enter on a focused × removes the tag. A click on a × still removes the tag and puts the focus in the input, on the click rather than on the press.
- In Firefox, Backspace deletes the typed characters, the last one included, before it removes a tag.
- Group 6, if the maintainer keeps it: a click on the padding or the edge of a field that does not have the focus puts the focus in its input (normal mode), and so does focusing `<tags>` from code.

## Goals / Non-Goals

**Goals:**

- The 8 marks disappear, each in the commit of its cause; no other test changes, except the two of cause 6 if the maintainer agrees.
- The behaviour of `specs/keyboard-and-focus/spec.md`.

**Non-Goals:**

- The mark of #1064 #949 (above), the WebKit `autofocus` mark (#77) and the select-mode Tab mark of `tests/focus.spec.js`.
- The suggestions list and its marks (`tests/dropdown.spec.js`, `tests/recipes.spec.js`, the marks of `tests/add-tags.spec.js`): the sibling change.
- Mix mode and select mode.
- Rebuilding or committing `dist/`.

## Decisions

### 1. One change, one pull request, one commit per cause

As in `fix-event-and-api-defects`. The patches are stacked (each made on top of the one before) and are applied in order: 02 and 05 touch `onKeydown`, 04 and 06 the top of `onFocusBlur`. Each also applies alone on `origin/next` (`git apply --check`, with line offsets). The one that waits for the maintainer, 06, is last, so that it can be dropped alone. The commit subjects are in `tasks.md`.

### 2. Each fix at the place that produces the wrong state

As listed under "The causes"; every fix is one to five lines of `src/`, and none renames, moves code other than the three lines of cause 4, or tidies.

### 3. The tests are the specification

The marked tests are not changed beyond the removal of their marks, and no test is added. Two passing tests change in patch 06, because they pin what decision 34 calls a defect (cause 6); they change only if the maintainer agrees ("Open Questions", 2).

### 4. The README and the skills

Patch 02 adds one sentence to the row of `allowCaretBetweenTags`, because what ArrowLeft does there changes. The other causes make the README true without a change: the same row already promises that "new tags can be added between existing ones", `focusInputOnRemove` still "Refocus[es] the input when a tag is removed", and `a11y.focusableTags` "allows tags to get focus". Patch 06 corrects the sentence of `.agents/skills/tagify-internals/SKILL.md` that says `<tags>` keeps the focus after a click on its padding.

### 5. Release notes

Proposed, in the plain style of the release of `fix-event-and-api-defects`; the maintainer confirms them (task 8.2):

> **Fixes**
> - A tag typed or chosen while the caret is between two tags is saved at that place: `tagify.value`, the original field and the `index` of the `add` event follow the order on screen.
> - ← in text you are typing moves the caret inside the text; it moves between the tags only when nothing is typed.
> - With `a11y.focusableTags`, Tab and Shift+Tab reach every tag and its × button, and Enter on a focused × removes its tag.
> - With `a11y.focusableTags`, Delete removes a focused tag as Backspace does, Backspace or Delete on a focused × removes its tag, and Space on a focused × removes its tag as Enter does.
> - Firefox: Backspace no longer removes a tag together with the last typed character (#910).
> - A `beforeKeyDown` hook that rejects a key while the suggestions are open no longer leaves an unhandled promise rejection.
> - (group 6) A click on the padding of the field puts the focus in its input, also when the field did not have the focus (#1166).

None is listed under "Changes that may affect you": each makes Tagify do what its README, its decisions or its tests already said.

## Overlap with the change of the suggestions list

Only patch 01 touches `src/parts/suggestions.js`: in `callbacks.onKeyDown` (lines 42 to 185 of `origin/next` at `01177eb`), one line `.catch(err => err)` inserted after line 184, the `})` that closes the `.then(…)` of `hooks.beforeKeyDown`, before line 185 that closes `onKeyDown`. If the sibling change edits the end of that function, patch 01 is regenerated on top of it; the line is the same.

**Seen on the way, not changed:** the list's case `Backspace` (same function, lines 171 to 182) reads `this.input.raw.call(this)` inside the same promise callback, so cause 5 has a twin there. Measured with `whitelist: ['xyz']`, `dropdown: { enabled: 1 }`, tags `a` and `b`: `x` typed, the list shown, Backspace: Firefox removes the tag `b` together with the `x` (3 of 3 runs); Chromium and WebKit keep both tags. No test or mark covers it. The fix would be the same as patch 05 (read the text before the hook is called), in the sibling's file; see "Open Questions", 4.

## Not verified

- **An input that holds only U+200B in normal mode** (review finding 6): ArrowLeft would then not move between the tags, as `!s` reads the trimmed text. Not seen; the Backspace branch beside it checks for U+200B.

- **Desktop browsers.** Everything ran in Playwright's builds. Tab and Shift+Tab over focusable tags, the click on the padding and Backspace in Firefox are worth one look in a desktop browser (task 8.1).
- **Real Safari** for the click below the field (the mark left out).
- **Mix mode and select mode** for causes 4 and 6 beyond the suite: cause 6 leaves them out by its condition; cause 4 changes the moment of the refocus in select mode too (its × tests pass).
- **A screen reader** with `a11y.focusableTags`.
- **The red step of groups 4 and 6 apart from their files**: each group's source part was run against its own spec files with the marks kept (the counts of `tasks.md`), and the whole suite once with all six; not the whole suite group by group.

## Risks / Trade-offs

- **A page that read `tagify.value` in its order of adding, while the user typed between tags** → it now gets the order on screen, which is what the field shows and what the README describes.
- **A page that relied on the input having the focus during the press on a ×** (between `mousedown` and `click`) → the input gets it on the click; the end state is the same.
- **Six commits in one pull request** → each commit is one cause with its marks; any one can be reverted alone: no two patches touch the same or adjacent lines of `src/` (measured: with all six committed, `git revert` of 02, then of 04, applies cleanly).

## Migration Plan

Six commits in the order of the patches (five if the maintainer drops group 6), then one commit with the rows of `decisions.md` and this change's `tasks.md`. Rollback of a cause: `git revert` of its commit.

## Review of #1544 (2026-12-11)

A code review of the pull request (`/code-review`) reported eight findings, each checked against the code. Options were ranked 1 to 5 (5 the best fix); the maintainer accepted every recommendation on 2026-12-11.

1. **Enter on a focused × leaves the focus on `<body>`.** Real; open question 5 of this change, decided as a follow-up. Unchanged here.
2. **Backspace on a focused × does nothing.** Real and new: before cause 4 a × never kept the focus. `onWindowKeyDown` removed `focusedElm`, the × itself, and focused its next sibling, the tag's text. Fixed: a focused × stands for its tag, for the removal and for the next focus. Test: `tests/keyboard.spec.js`, "with `a11y.focusableTags`, Backspace on the focused × button of a tag removes the tag and focuses the next one".
3. **ArrowRight with typed text still moves the input.** Real; open question 1, decided as a follow-up. Unchanged here.
4. **A click on the padding focuses the input with `focusable: false`.** Real and new: cause 6's early return came before `if( !_s.focusable ) return`. Fixed: the early return applies only with `focusable`. Test: `tests/focus.spec.js`, "with `focusable: false`, a click on the padding does not focus the input".
5. **A press on a × dragged off before the release leaves the focus on the ×.** Real and new: cause 4 moved the redirect to the click. Fixed: without `a11y.focusableTags`, where no key reaches a ×, its focus goes on to the input as before. Test: `tests/focus.spec.js`, "a press on a × that is dragged off before the release leaves the focus in the input".
6. **An input holding only U+200B blocks ArrowLeft.** Not seen in normal mode; left, see "Not verified".
7. **`.catch(err => err)` also hides errors of the callback.** True; the input's own handler does the same. Left as it is.
8. **The README row of `focusInputOnRemove`.** Fixed: "Refocus the input when a tag is removed with a click on its ×".

Each of the three tests failed before its fix in Chromium, Firefox and WebKit.

## Open Questions

Each with a recommendation. Answered by the maintainer on 2026-12-08 (task 0.1 of `tasks.md`): every recommendation accepted, so no patch changes; the answer to 2 is "yes", so group 6 is applied (task 6.0).

1. **ArrowRight with typed text.** The same defect as cause 2 exists for ArrowRight, when the user moved the empty input between two tags, typed, and pressed ArrowRight: measured, Chromium turns the text into a tag after the next tag (tags `a`, `b`, `xy`), Firefox and WebKit move the input past it with the caret at the start of the text (`Zxy`). No test covers it, and decision 3 (ArrowRight completes an inline suggestion) is the sibling change's. *Recommendation:* the same guard, `!s &&`, on `repositionScopeInput('right')`, with a test, in a follow-up after the sibling change is merged, so that the two ArrowRight changes are read together.
   **Answer (maintainer, 2026-12-08):** the recommendation: a follow-up after the sibling change is merged.
2. **The two passing tests of cause 6.** Fixing decision 34 changes `#1309 focusing the border of the field and leaving it adds nothing` (its first step expects the focus on `<tags>`) and the normal-mode row of `Backspace while the frame of the field has the focus never reaches the original field` (Backspace then removes the last tag instead of nothing). *Recommendation:* accept both changes as in patch 06: decision 34 says a click anywhere in the field focuses the input, and both tests keep their subject (nothing is added on leaving; the original field never gets the focus), though the #1309 test would then no longer catch a return of its defect (cause 6). If not accepted, drop group 6 and keep the mark.
   **Answer (maintainer, 2026-12-08):** yes, accept both changes: group 6 is applied.
3. **The #1064 #949 mark (WebKit on Windows).** *Recommendation:* keep it as it is. WebKit itself puts the caret in the input; the only fix would cancel the browser's `mousedown` action outside the field, and the build is not one users run. Optionally reclassify it later as a trait (`test.skip` with the reason) if the maintainer prefers that a known engine trait not count as a Tagify defect.
   **Answer (maintainer, 2026-12-08):** the recommendation: keep the mark as it is.
4. **The twin of #910 in the open list** (see "Overlap"). *Recommendation:* fix it in the sibling change, with a test like row remove-tags 1.3 but with the list open, since the line is in its file; or in a follow-up of this one after both are merged.
   **Answer (maintainer, 2026-12-08):** a follow-up after both changes are merged: fix-dropdown-defects is final without it.
5. **Where the focus goes after Enter on a focused ×.** Measured: on `<body>` in the three engines once the tag is gone (Backspace on a focused tag moves it to the next tag or the input, #803). No test or decision covers it. *Recommendation:* do the same as Backspace on a focused tag, in a follow-up with its own test; not here, where the decided behaviour is only that the tag is removed.
   **Answer (maintainer, 2026-12-08):** the recommendation: a follow-up with its own test.
