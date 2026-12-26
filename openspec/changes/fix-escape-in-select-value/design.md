# Design

## Cause

Escape in `onEditTagkeydown` replaces the tag with its saved copy, and Chromium fires `focusout` inside `replaceChild`, while the old tag is still in the field. `onFocusBlur` finds a text that differs from the selected value and adds it with `addTags()`, which replaces the tag itself. The outer `replaceChild` then fails, since its node is gone. `replaceTag()` has the same order of steps.

## Decision

Both write `__tagifyReplacedBy` (#1627) on the old tag before they replace it, and `onFocusBlur` adds no text of a tag that has it: that text is on its way out.

Rejected: putting the old text back into the tag before it is replaced. A custom template that shows more than the text would still differ from the value, and be added.

## The situations

Tried in the three browsers, on the code before and after. Escape: with nothing typed and a custom template, with an allowed and a refused text, with `tagTextProp`, `a11y.focusableTags` and `addTagOnBlur: false`, twice in a row, right after a choice, and in normal mode. And `replaceTag()` during the typing.

Known, not changed, in every browser: text typed right after a choice, without a new click, is not in edit mode, and Escape leaves it on screen. The blur then saves it as a typed value. An app that calls `replaceTag()` in that moment now drops it in Chromium, as in the other browsers.

## Review (2026-12-26)

Of 519d25b: `/code-review` found nothing. An agent that did not write the change, with `tagify-review` and the ponytail instructions, ran about 115 situations in Chromium on the code before and after, and found nothing to fix in it. Left as it is, rated 2 of 5: the end of an edit that changed nothing still marks the old tag after the swap. Only an event made by a script reaches a fault there, before this change too.

## Not verified

Desktop browsers: everything ran in the builds Playwright ships.

## Open Questions

None.
