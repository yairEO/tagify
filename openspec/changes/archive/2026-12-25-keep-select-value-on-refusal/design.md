# Design

Recorded on 2026-12-25, after the code (`proposal.md`).

## Cause

In select mode `addTags()` called `removeAllTags()` before it validated the new value. That emptied the value and the input, and `clearInput = false` beside it skipped the code at the end of `addTags()` that puts a refused text back.

## Decisions

- **`removeAllTags()` runs in the loop, before the first tag element is used.** A value refused without an element never reaches it.
- **An empty option still clears the field.** It normalizes to no value, so the loop does not run; `addTags()` calls `removeAllTags()` for it.
- **The new value is validated as if none was selected** (`replacesValue` of `prepareNewTagNode()`): it takes the place of the selected one, so it is no duplicate of it and does not count towards `maxTags`.
- **After a refusal the value is rendered again from its own data** with `replaceTag()`, whether or not the user typed in its text.
- **The invalid mark**: `postUpdate()` leaves it alone while a refused text waits in an empty field; it used to clear it a moment later.

Rejected:

- **Restoring in `selectOption()`**, or writing the plain text back into the tag. The first missed text typed without a choice, the second lost the markup of a custom template.
- **Leaving the refused text in the value with `editTags.keepInvalid`** (`true` by default). The field would show a text it does not hold.

## Answers of the maintainer (2026-12-25)

1. When a select refuses a new value, the selected one is kept and the refused text is dropped. The other two options were to keep the old value but show the refused text, and to clear the old value.

## Review (2026-12-25)

An agent that did not write the change applied the checks of `tagify-review`; after the pull request was opened, a code review read it again. Fixed from the first: the shown text could differ from the kept value, and a `validate` that throws lost the value. Fixed from the second, each with a test unless said otherwise:

- an empty option no longer cleared the field;
- a refused choice flattened the markup of a custom template;
- the refused text stayed when the edit was still open at the blur;
- a `validate` that removes tags got them back (that code is gone, below);
- the field lost its invalid mark (assertions added to the tests of the empty field).

Not a fault of this change: with a `suggestionClick` hook that answers after 300 ms, the blur of the edited text saves that text as a normal edit before the hook answers.

A third review, for correctness and needless code, on the same day: a value refused by a `validate` that returns `false` lost the invalid mark after a paste, and gave the field the title "false" after typing. Fixed, with a test.

After the rebase onto `next` at c272ab9 the change was held against the new check "Worth its lines" of `tagify-review`. Removed, since no plausible use needs them:

- the comparison that rendered the value again only when its text was edited, and its helper: rendering it always gives the same result;
- keeping what `validate` itself did to `tagify.value`. In normal mode nothing changes any more, so its test went too. The value is still put back when `validate` throws: without that the field showed the value and submitted nothing (removed at first, run in Chromium, put back with a test);
- the variable that carried the reason of a refusal to the end of `addTags()`: the field is marked where `invalid` fires;
- the test that moved the focus from the text to the tag itself first: it guarded a condition that is gone.

## Overlap with `fix-select-mode-follow-ups`

- Its finding 4 limits the refocus of `removeAllTags()` to a list that is shown. That code is unchanged; `addTags()` only calls it later.
- Its finding 6, an open question: after a choice without `enforceWhitelist` the text of the value has the focus but is not in edit mode. A refused text typed there is reverted now. An allowed one is still saved on the blur, so the question stays open and this change does not answer it.

## Known gaps, not changed

With `tagTextProp`, text typed over the text of a value and refused by the whitelist or blacklist (value `1`, text `Ann` edited to a blacklisted `Annz`) empties the value while the refused text stays shown, and fires no `invalid`. `onEditTagBlur` validates the text first and the `value` after it, and keeps the first result in `__isValid`; `editTagToggleValidity` then drops the tag from the value. The same on `next`, with either setting of `createInvalidTags` (run in Chromium, 2026-12-25).

Text typed over a selected value and refused when the field is left fires `invalid` twice: from `onEditTagBlur` with `tag`, then from `addTags()` without it. It does so on `next` without this change too (run in Chromium, 2026-12-25); the design of `fix-refused-value-event` suspected it. So the requirement of `validation` that a refused value fires `invalid` once keeps naming normal mode only.

## Not verified

- Desktop browsers: everything ran in the builds Playwright ships.
- With the default `createInvalidTags: true` and `enforceWhitelist`, a refused `addTags()` from code still clears the selected value, as before. Not changed here.

## Open Questions

None.
