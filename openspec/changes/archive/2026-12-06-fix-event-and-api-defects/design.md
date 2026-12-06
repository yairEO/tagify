# Design

## Context

See `proposal.md` for the motivation. Everything below was run on 2026-12-05 in a scratch worktree of `origin/next` at `295efb6`, with `@playwright/test` and its builds of Chromium, Firefox and WebKit. The ten causes were built there as ten stacked commits; `reference/01-…patch` to `reference/10-…patch` are their diffs, in order. Each patch holds the source of its cause, the removal of its marks and, where it applies, the changed assertions and the renamed titles in `written/`.

Row names such as "deferred 1.2" are rows of `openspec/changes/archive/2026-12-05-overhaul-test-suite/scenarios.md`; decision numbers are those of `decisions.md` in the same folder.

**Seen red first.** With the 13 marks of the requested scope removed and no fix, the 14 tests failed in Chromium, each with the error its mark describes (`tagsItems.forEach is not a function`; `aXbc`; `previousData` `second`; two extra edit events; `message` `false`; no `change`; the callback count 0; the getter called 3 times; 10 tags of 12; the string `'aaa'`; and the `onChangeAfterBlur` case). The two footer marks were found when their tests passed unexpectedly with fix 9.

**The prototype, all ten patches applied:**

- the suite in each engine, run one engine at a time: Chromium 984 passed, 18 skipped; Firefox 983 passed, 19 skipped; WebKit 975 passed, 27 skipped; each exit 0 and none flaky (2,942 passed and 64 skipped in all);
- `pnpm run test:dist`: 985 passed, 17 skipped, exit 0;
- `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs`, with and without `deferred`: both exit 0;
- the marks in `tests/*.spec.js`: 104 before, 90 after;
- on a clean `origin/next`, each patch applied in order, first with `--include='src/*'` and then with `--exclude='src/*'`, gives exactly the tree that was tested (`git diff` against it prints nothing). `git apply` warns `1 line adds whitespace errors` for patch 10: the title it writes into `written/events.md` ends with a space, as the line it replaces did (the checker matches a literal part of the title);
- `origin/next` moved to `e118717` ("fix: Let addTags() add a tag with a prefix in mix mode", `src/tagify.js` and `tests/mix-mode.spec.js`) while the plan was written. The ten patches apply on it in order, `git apply --cached` patch by patch gives the same ten commits (the procedure of "Workflow follow-up" in `tasks.md`), and the files the patches touch, with `tests/mix-mode.spec.js`, pass in Chromium on it: 573 passed. The full runs above are of `295efb6`.

## The causes

### 1. `addTags()` with one object (decision 9)

`src/tagify.js`, `normalizeTags`. A string, a number and an array are handled; an object that is not in an array reaches `tagsItems.forEach` at the end of `normalizeTags` (or of `addTags`) and throws. The fix wraps it in an array before anything else, so it takes the path of an array of one object. Tests: `tests/api.spec.js`, "addTags() › accepts one object that is not in an array" and "… adds one object that is not in an array to an empty field".

### 2. `setRangeAtStartEnd(true)` (row deferred 4.2)

`src/tagify.js`, `setRangeAtStartEnd`. `start` is a number or a boolean, and is passed on as the offset when truthy: `true` becomes the offset 1. The fix maps `true` to 0 and keeps every other value as it was (a number is still an offset, `false` the end). No caller in `src/` passes `true`. Test: `tests/api.spec.js`, "setRangeAtStartEnd() with `true` puts the caret at the start of the input".

### 3. `previousData` (decision 37, row deferred 1.2)

`src/tagify.js`, `onEditTagDone`, which builds the data of both edit events, read `previousData` from the tag's own data. `onEditTagInput` and `onEditTagBlur` write the edited text into that object (`extend(tagData, dataForChangedProp)`) before the edit ends, so it already held the new text. `editTag()` saved a copy as `__originalData` when the edit began; `previousData` is now that copy, or the tag's data where no edit began (`onEditTagDone` called by a suggestion chosen while editing in select mode, whose edit events are decision 18, another change). Test: `tests/edit-tags.spec.js`, "an edit confirmed with Enter gives both update events the data from before the edit as `previousData`".

*Alternative rejected: stop `onEditTagInput` and `onEditTagBlur` from writing into the tag's data.* Their comparison with `__originalData` and the validation of the edited tag read that object; changing who writes it reaches further than the event.

### 4. An edit confirmed without a change (decision 17)

`src/parts/events.js`, `onEditTagBlur`. When nothing changed, it called `onEditTagDone(tagElm, originalData)`, which fires both edit events and replaces the tag. Decision 17: neither event fires, as with Escape. The fix does what the Escape branch of `onEditTagkeydown` does, sets `state.editing = false` and puts back the clone saved when the edit began, and then focuses it when `a11y.focusableTags` is on, as `onEditTagDone` did.

Measured before and after the fix, in Chromium, Firefox and WebKit before and in Chromium after (a scratch test, not kept), for Enter, Enter after typing and deleting a character, and a click outside, each with `focusableTags` off and on: the tags, the input and where the focus ends up are the same. Without `focusableTags` the focus is on `<body>` after Enter, as before; with it, on the tag, as before. A `change` did not fire before and does not fire now. Tests: `tests/edit-tags.spec.js`, "an edit confirmed without a change fires neither "edit:beforeUpdate" nor "edit:updated", with Enter" and "…, with a click outside".

What no longer runs on that path, and was a no-op there: `editTagToggleValidity` on unchanged data, `dropdown.hide()` (the list is shown during an edit only after typing; the blur that ends the edit closes it), and `reCheckInvalidTags()` with `keepInvalidTags` (nothing changed that could make another tag valid or invalid).

**Follow-up (2026-12-06, from the review of #1537, group 13 of `tasks.md`).** Two findings of that review:

- **Spaces around the text counted as a change.** `onEditTagBlur` compared the text as typed with the data from before the edit, while it saves the text trimmed. In a mix field, Enter leaves a space after the text of the edited tag before the edit ends, so Enter on an unchanged tag still fired both edit events (measured: `editTagChangeDetected` received `"a "` for the tag `a`; with Tab it received `"a"`). A space typed after the text of a tag in a normal field did the same, and the saved value stayed as it was. The fix compares the text as it would be saved, `this.trim(textValue)`, in the call to `editTagChangeDetected` only. Rejected: trimming `dataForChangedProp` itself, which would also change the text that the first `validateTag` of the function checks, a change of validation that is not asked for. The maintainer decided on 2026-12-06 that spaces around the text are no change, because the saved value is the same. Tests: the row "a space typed after the text, and Enter" of "an edit confirmed without a change fires neither …", and "an edit of a tag in a mix field confirmed without a change fires neither …", with Enter and with a click outside (`tests/edit-tags.spec.js`).
- **Where the focus goes.** The measurement above did not cover mix mode. There, after an unchanged edit ended by a click outside, `onEditTagDone` used to put the caret back after the tag, inside the field, so text typed afterwards went into it; now the focus stays where the click went, as after Escape. An edit with a change still puts the caret back. The maintainer accepted this on 2026-12-06 as intended; it is recorded in `decisions.md`, under "Fixed since". The other things that the restoring path skips have no visible effect: `this.value` keeps its own objects for the tags, as after Escape, and `getTagIdx` finds them by `__tagId`.

### 5. The reason of "invalid" for a tag over `maxTags` (row deferred 1.1)

`src/parts/events.js`, `onEditTagBlur`: `(!hasMaxTags || originalData.__isValid === true) && this.validateTag(newTagData)` gives `false` when the limit is the reason. `hasMaxTags()` returns the text "number of tags exceeded" or `false`; the fix uses it as the result in that case and keeps the rest of the logic. Test: `tests/validation.spec.js`, "an edited tag, with `editTags.keepInvalid: false` › that was kept for `maxTags` fires "invalid" with the reason "number of tags exceeded"".

### 6. A change in the same burst as a load (decision 21)

`src/tagify.js`, `loadOriginalValues`. It sets `state.blockChangeEvent`, which only the delayed `postUpdate()` cleared, so a change made before that delay ran (100 ms) was silenced with the load. The fix is the one line decision 21 records: clear the flag at the end of `loadOriginalValues`, after `lastOriginalValueReported` is set. The load itself stays silent because `triggerChangeEvent` finds the field's value already reported. Tests: `tests/events.spec.js`, "addTags() in the same tick as the creation on a field with a value fires it once" and "addTags() directly after loadOriginalValues() fires it once"; the constant `reason` of their `describe` goes with their marks.

### 7. `dblclick` in `callbacks` (decision 19)

`customBinding()` binds `settings.callbacks` for the names in `customEventsList` (`src/tagify.js`), and `dblclick` was missing, although `onDoubleClickScope` fires it and the README lists it. It joins the list after `click`. The test "every event name works as a `callbacks` function, …" asserts the length of that list, which becomes 22. Test: `tests/events.spec.js`, "a "dblclick" function in the `callbacks` setting is called".

### 8. #1513

`src/parts/EventDispatcher.js`, `trigger`, put the element-valued properties of the payload back after `extend` with `for…in`, which on an element (the payload of `dropdown:show` and `dropdown:hide`) calls every inherited getter, Firefox's deprecated `onmozfullscreenchange` among them. Commit `39533fa` ("fix: Avoid reading inherited props of event payloads (#1513)", the maintainer, 2026-11-27) is on `origin/master` and not on `next`; patch 08 is its diff with the mark removed. Test: `tests/events.spec.js`, "#1513 "dropdown:show" and "dropdown:hide" read no property of the list element".

### 9. The whole list of suggestions (decisions 39 and 28)

`src/parts/suggestions.js`, `filterListItems`. Commit `4acd7ae` (2024-11-23, "`this.state.dropdown.suggestions` should point to the sorted list and not pre-sorted one") made `state.dropdown.suggestions` the list after it was cut to `maxItems`. Two readers needed the whole list: `selectAll()`, which adds `state.dropdown.suggestions`, and the default `dropdownFooter` template, which shows `suggestions.length - maxItems` "more items" and so never showed. The fix keeps the sorted list whole in the state and returns it cut, as the commit of 2024 intended. Tests: `tests/dropdown.spec.js`, "`dropdown.selectAll()` adds every item of the whitelist, beyond `maxItems`" and "the default footer says how many items `maxItems` hides"; `tests/recipes.spec.js`, "README: Example of overriding the `tag` template, the `dropdownFooter` template tells how many more items there are". Changed: the test of the custom header and footer, which pinned the cut list.

*Alternative rejected: let only `selectAll()` ask for the whole list.* It leaves the default footer broken and keeps the custom templates on the cut list, against the README's own `dropdownFooter` example. Decided by the maintainer on 2026-12-05.

### 10. The data of `dropdown:select` for a string item (row deferred 1.8)

`src/parts/suggestions.js`, `selectOption`. Listed without typed text, a whitelist of strings stays strings (`filterListItems` returns the whitelist itself); after typing, its items are `{ value }` objects, and `hooks.suggestionClick` gets an object in both cases. The event now gets `{ value: item }` for a string item. Only the event changes: the tag is still added from the item as it is, so a string item with a delimiter still becomes two tags (#208, a passing test), and the number `0` is still not selectable (#1363, the marks of the "0" family, another change). Test: `tests/dropdown.spec.js`, "a string item of a list opened without typed text gives "dropdown:select" its data as an object". Changed: `#572` in `tests/events.spec.js` (row events 2.13), which pinned the string. Decided by the maintainer on 2026-12-05.

## What changes

For a program or a page that uses Tagify:

- `addTags({ value })` adds the tag instead of throwing.
- `setRangeAtStartEnd(true, node)` puts the caret at the start of the node.
- `previousData` of `edit:beforeUpdate` and `edit:updated` holds the data from before the edit.
- An edit confirmed without a change fires no `edit:beforeUpdate` and no `edit:updated`. Spaces added or removed around the text are no change (group 13).
- The `invalid` event of an edited tag over `maxTags` has `message: "number of tags exceeded"`.
- A change in the same burst as a load (`addTags()` in the same tick as `new Tagify()` on a field with a value, or right after `loadOriginalValues()`) fires one `change`.
- A `dblclick` function in `callbacks` is called; `customEventsList` has 22 names.
- `dropdown:show` and `dropdown:hide` read no inherited property of the list element: no deprecation warnings in Firefox.
- `dropdown.selectAll()` adds every whitelist item that is not a tag yet.
- **The default list shows its footer, "N more items. Refine your search.", whenever `maxItems` (10 by default) hides items.** This is visible on every field with more matches than `maxItems` that does not replace the `dropdownFooter` template. A custom `dropdownHeader` or `dropdownFooter` template gets the whole list.
- `dropdown:select` gives `{ value: 'aaa' }` for a string item listed without typed text, instead of `'aaa'`.

## Goals / Non-Goals

**Goals:**

- The 14 marks disappear, each in the commit of its cause, with no other test weakened.
- The behaviour of `specs/events-and-methods/spec.md`.

**Non-Goals:**

- `onChangeAfterBlur` (decision 35): a change of its own.
- The edit events of a selection in select mode (decision 18), the number `0` in a whitelist (#1363), and the other marks of `tests/events.spec.js` (`detail.tag` of a typed tag).
- A custom `sortby` with `maxItems`: `filterListItems` does not cut a custom-sorted list, before or after this change, so the default footer then counts items that are shown (see "Not verified").
- Rebuilding or committing `dist/`.

## Decisions

### 1. One change, one pull request, one commit per cause

Decided by the maintainer on 2026-12-05. The causes do not depend on each other, but each patch is made on top of the one before and they must be applied in order (several touch the same files). The commit subjects are in `tasks.md`.

### 2. Each fix at the place that produces the wrong state

As listed under "The causes"; every fix is one to six lines, and none renames, moves or tidies.

### 3. The tests are the specification

The marked tests are not changed beyond the removal of their marks. Three passing tests change, each because the maintainer decided the behaviour they pinned (decision 19, and the two decisions of 2026-12-05 under causes 9 and 10). Two titles change because they would no longer be true; `written/dropdown.md` and `written/events.md` follow them, so `check-scenarios.mjs` still finds both.

### 4. Commit 39533fa is brought over, not rewritten

Patch 08 is its source diff; its commit keeps the subject of `39533fa` and says in its body that it is cherry-picked from it.

### 5. `onChangeAfterBlur` is left out

With the default `onChangeAfterBlur: true`, `update()` fires `change` after every change: its condition `(!onChangeAfterBlur || !withoutChangeEvent)` is true whenever `withoutChangeEvent` is not passed, and only typing in mix mode passes it. Decision 35 asks for one `change` on blur. Making every change made while the field has the focus wait for the blur broke 12 passing tests that pin a `change` at once: removing a tag with its ×, confirming an edit, choosing a suggestion, choosing in select mode (#1142), and the recipes `beforeRemoveTag` and `originalInputValueFormat`. The maintainer decided on 2026-12-05 that it is planned as a change of its own; its mark stays.

### 6. Release notes

Worded in plain English by the maintainer's request of 2026-12-06, and confirmed by the maintainer for the next release on 2026-12-06 (task 12.2):

> **Changes that may affect you**
> - **`dropdown:select`:** when your whitelist is a list of plain strings and someone picks a suggestion before typing anything, `e.detail.data` is now an object like `{ value: "apple" }`. It used to be the bare string `"apple"`. It was already an object when something had been typed.
> - **Editing without a change:** confirming an edited tag without changing it no longer fires `edit:beforeUpdate` or `edit:updated`. Spaces added or removed around the text don't count as a change.
> - **`previousData`:** in `edit:beforeUpdate` and `edit:updated`, it now holds the tag as it was before the edit. It used to hold the new text already.
> - **`change` after a load:** calling `addTags()` right after creating Tagify, or right after `loadOriginalValues()`, now fires `change`. That change used to be lost silently.
> - **The suggestions footer:** when there are more suggestions than `dropdown.maxItems` shows, the list now ends with a footer such as "5 more items. Refine your search." To hide it: `templates: { dropdownFooter: () => '' }`. Custom `dropdownHeader` and `dropdownFooter` templates now get every matching suggestion, not only the ones shown.
>
> **Fixes**
> - `addTags({ value: 'a' })`, one object not in an array, adds the tag instead of throwing an error.
> - `setRangeAtStartEnd(true, node)` puts the caret at the start of the node, not after its first character.
> - An edited tag that goes over `maxTags` gets the reason "number of tags exceeded" in its `invalid` event.
> - A `dblclick` function in the `callbacks` setting is called.
> - `dropdown.selectAll()` adds every suggestion, not only the first `maxItems`.
> - Firefox no longer logs deprecation warnings when the suggestions list opens or closes (#1513).

## Not verified

- **The red step of each group alone.** The failures that `tasks.md` expects after the source part of each patch (marked tests that pass unexpectedly, and the three changed assertions) were derived from the run of all ten together and from the red run before any fix, in Chromium; they were not run group by group in three engines.
- **Desktop browsers.** Everything ran in Playwright's builds. The footer is the one visible change; the maintainer dropped the look at it in a desktop browser on 2026-12-06 (task 12.1).
- **A custom `sortby` with `maxItems`.** The list is not cut then (before and after this change), so the default footer would say "N more items" for items that are shown. Not measured.
- **Code outside `src/` that reads `state.dropdown.suggestions`** (it is not documented) now gets the whole list.
- **The focus after an unchanged edit** was measured in Chromium after the fix and in the three engines before it, not in Firefox and WebKit after it.
- **The space that Enter leaves in an edited mix tag** (group 13): why it is there was not looked into; after group 13 it changes nothing that a program can see. It is left to the mix-mode change, as is the `change` that a double-click on a tag of a mix field fires (older than this change, and not marked).
- **Mix mode and change after a load** (cause 6): covered by the suite only; decision 21 notes one mix-mode scenario in Firefox that was unstable with and without the fix.

## Risks / Trade-offs

- **The footer appears on many existing fields** → it is what decision 28 and the README describe; the release-notes line gives the one line that hides it.
- **Listeners of `dropdown:select` that read the data of a string whitelist as a string** → the release-notes line; the data now has one shape whichever way the list was opened.
- **Listeners that relied on the edit events for an unchanged edit, or on the silent burst after a load** → release-notes lines.
- **Ten commits in one pull request** → each commit is one cause with its tests; a reverted cause leaves the others intact as long as it is reverted with its own test changes.

## Migration Plan

Ten commits in the order of the patches, then one commit with the rows of `decisions.md`. Rollback of a cause: `git revert` of its commit.

## Open Questions

None. Answered by the maintainer on 2026-12-05:

1. The split: one change and one pull request for the ten causes, one commit each; `onChangeAfterBlur` on its own.
2. `onChangeAfterBlur`: a change of its own (decision 5 above).
3. `dropdown:select` for a string item: `{ value }`, and the test `#572` changes (cause 10).
4. `selectAll()`: keep the whole list in the state, which also repairs the default footer and gives custom header and footer templates the whole list (cause 9).

The release-notes lines are proposed in decision 6 and are a task for the maintainer (12.2).
