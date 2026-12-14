# Proposal

## Why

In mix mode, tags removed with the keyboard leave no trace in the events, and a tag Tagify refuses leaves a trace in the field:

- Backspace after a tag, Delete before it, or Backspace on a selection that holds tags removes them, and the field is updated, but no `remove` event fires (#422, #335). A `remove` listener that puts the tag's text in its place therefore never runs (#1366). The maintainer decided on 2026-11-29 that every removed tag fires one `remove` (decision 13 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`).
- In Chromium and WebKit, a tag that starts a line cannot be removed with Backspace (#1482): after the line break below it and the no-break space after it are gone, the caret sits in the input itself, right after the tag, and the browser deletes nothing there. Firefox removes it.
- A tag refused as a duplicate, or as a value outside the whitelist with `enforceWhitelist`, is shown for a second and removed, but the original field keeps it (rows 2.12 and 2.13 of "Deferred: open questions" in `scenarios.md`; decision 55 settles only their events).

This is the first of three changes that fix the known defects of mix mode. The other two are proposed in `design.md` ("The other two changes"); each will be planned and proven on its own.

## What Changes

Three patches in `reference/`, one commit each:

1. **`01-remove-event.patch`**, `src/parts/events.js`, `onMixTagsInput`: where it notices that the browser removed tag elements (their count differs from `tagify.value`) and rebuilds the value from the DOM, it now fires `remove` for each entry of the old value that is gone, with its `index` and `data`, after saving the caret with `setStateSelection()` so that a listener can call `injectAtCaret()`. The count and the rebuilt value leave out a refused tag and a hiding one, as `updateValueByDOMTags()` does, so that neither gets a `remove` of its own. A tag kept by `keepInvalidTags` is not in the value either: a new `beforeinput` listener notes those tags before the browser edits the input, and `onMixTagsInput` fires `remove` for each one the edit removed, with the `tag` and `index` its × gives. Four marks go; three tests are added.
2. **`02-backspace-tag-at-line-start.patch`**, `src/parts/events.js`, the Backspace case of the mix-mode branch of `onKeydown`: when the node before the caret is a tag, Tagify removes that tag with `removeTags()` and prevents the browser's own action; a tag that is already hiding is left to its removal. That node is read when the key is pressed, before the `beforeKeyDown` hook answers, and the readonly check above uses it too (it picked a tag by using the caret's offset among all children as an index among the tags, so with a readonly tag last in the field it checked that one); Delete, which acts on what follows the caret, keeps the old check. One mark goes; four tests are added. The #1482 test presses Backspace 3 times instead of 6, and reads the highlighted suggestion through `t.run()` instead of a locator assertion (the Firefox page crash, below).
3. **`03-refused-tag-leaves-field.patch`**, `src/tagify.js`, `removeTags`: in mix mode a silent removal calls `update()`, which writes the field from the DOM. A silent removal is that of a refused tag, 1000 ms after it was shown, and with `keepInvalidTags` that of a kept invalid tag removed with its ×. Two marks go; one test is added.

The 7 marks removed, all in `tests/mix-mode.spec.js`:

| Patch | Test |
|---|---|
| 01 | `#422 #335 Backspace directly after a tag removes it and fires "remove" once` |
| 01 | `removing tags › Delete directly before a tag removes it and fires "remove" once` |
| 01 | `removing tags › #1366 a "remove" listener can put the value of a tag removed with Backspace in its place` |
| 01 | `removing tags › Backspace on a selection across two tags fires "remove" for each of them` |
| 02 | `removing tags › #1482 Backspace on a new line after a tag on its own line removes the line break and then the tag` (marked for Chromium and WebKit) |
| 03 | `a refused tag › with \`duplicates: false\`, a second tag with the same value is refused and stays out of the field` |
| 03 | `a refused tag › with \`enforceWhitelist\`, addTags() with a value outside the whitelist adds nothing, and leaves the field without it` |

The `test.fail(` lines in `tests/*.spec.js` go from 39 to 32.

The eight tests added, all in `tests/mix-mode.spec.js`, come from two reviews of the plan (`design.md`, "The review of the plan"); each failed in the three engines with an earlier version of the patches:

| Patch | Test |
|---|---|
| 01 | `removing tags › typing while a removed tag is still hiding fires "remove" once` |
| 01 | `a refused tag › typing while the refused tag is shown fires no "remove" for it` |
| 01 | `a refused tag › with \`keepInvalidTags\`, Backspace directly after the kept tag removes it and fires "remove" once` |
| 02 | `removing tags › #1482 Backspace right after a tag removes it when the last tag is readonly` |
| 02 | `removing tags › Delete right after a readonly tag deletes what follows the caret` |
| 02 | `removing tags › Backspace right after a tag that is still hiding does not remove it a second time` |
| 02 | `removing tags › with a \`beforeKeyDown\` hook that answers later, Backspace after the space that follows a tag removes only the space` |
| 03 | `a refused tag › with \`keepInvalidTags\`, the remove button of the kept tag takes it out of the field, and fires "change"` |

**The Firefox page crash of the #1482 test.** On GitHub's runner the first attempt of this test crashed Firefox's page in 6 jobs that started between 2026-12-04 14:24 and 2026-12-05 13:22 (UTC), each time at the same line: the second `expect(t.suggestion('stan')).toHaveClass(active)`, a locator assertion on the open list, which `tagify-browser-differences` names as a known crash of Playwright's Firefox. None of the 50 Firefox jobs that ran the whole suite since then (to 2026-12-14) crashed. Patch 02 reads the highlighted suggestion in the page with `t.run()`, the route that skill gives. Since the crash no longer happens, this cannot be proven by its absence; the skill entry in `tagify-ci-and-prs` is updated to say so (task 5.3).

**Can a correct program observe the difference?** Yes:

- `remove` now fires when the keyboard removes a tag in mix mode. Its `detail` has `index` and `data`, but no `tag`: the browser removed the element before Tagify saw it (open question 1).
- In Chromium and WebKit, Backspace after a tag that starts a line removes it, and `remove` fires with `tag`, `index` and `data`, as for the × button. With a readonly tag last in the field, the caret no longer jumps to just before that tag instead.
- The original field drops a refused tag when the tag disappears, and a `change` event fires for that.
- With `keepInvalidTags`, an invalid tag removed with its × leaves the original field, and a `change` event fires for that. Removed by the browser (Backspace, Delete, a deleted selection), it fires `remove` as its × does, with `tag` and `index`.

None of these takes away something a correct program relied on: each is what the README and decision 13 promise. The maintainer chose a fix, not a breaking change (open question 3); the line of `design.md` ("Release notes") grew after the review, and the maintainer confirmed it.

## Capabilities

### New Capabilities

- `mix-mode`: removing tags in mix mode: one `remove` per removed tag, Backspace removes a tag that starts a line, and a refused tag leaves the original field when it disappears.

### Modified Capabilities

None.

## Impact

- **Source**: `src/parts/events.js` (patches 01 and 02) and `src/tagify.js` (patch 03). 50 lines added and 4 removed (`git diff --stat`). `dist/` is rebuilt at the next release as usual.
- **Tests**: `tests/mix-mode.spec.js` only: 7 marks removed; in the #1482 test, the number of Backspace presses and the way the highlighted suggestion is read change (open question 2). Its final assertions are unchanged, and the two waits on the highlighted suggestion are replaced. Eight tests are added (above).
- **README**: unchanged. It says that `remove` fires when "A tag has been removed", which is now true in mix mode too, and it does not list the properties of `detail`.
- **Records**: rows in "Fixed since" of `decisions.md`; `.agents/skills/tagify-internals/MIX-MODE.md` (two sentences that describe the defects as present, and the Backspace case in "Keys"), `.agents/skills/tagify-internals/SKILL.md` (one sentence: what a key acts on is read when the key is pressed), `.agents/skills/tagify-ci-and-prs/SKILL.md` (the flaky-test entry).
- **Depends on** nothing open. The open changes `fix-keyboard-follow-ups`, `fix-select-mode-defects` and `fix-select-mode-delimited-option` are merged and wait only for their archive; none touches the mix-mode paths of these patches, and the three patches apply on `origin/next`.
