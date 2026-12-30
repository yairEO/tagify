# Design

## Cause

`getMixedTagsAsString()` (`src/tagify.js`) wrote every tag element as a tag, refused ones included. `parseMixTags()` checks neither `blacklist` nor `validate`, and puts a duplicate back as its raw text.

## Decision

The maintainer chose plain text (2026-12-30). A tag is written as text only when both its class (`classNames.tagNotAllowed`) and its data (`__isValid`) say that it is refused; while it is edited, the data from before the edit (`__originalData`) counts. In doubt it is written as a tag, with all its data. Each of the two alone saved a wrong value in a case that the reviews found:

- the class alone: an allowed tag that has that class as its own `class`, and an open refused edit when `tagInvalid` has the same classes as `tagNotAllowed`;
- the data alone: with a `tag` template that leaves out `class`, `reCheckInvalidTags()`, which goes by the class, never lifts the refusal of a duplicate.

Two lines around it change:

- `editTagToggleValidity()` calls `update()` after it sets the class, not before: a template may leave the class out, and then only this call puts it there. The call is from the fix of #850 (2f9b41cb), which is about the data of the tag; that data is the same at both places, and the test "#850" passes.
- `parseMixTags()` notes a loaded tag as allowed, as `addTags()` does. A tag without that note kept the reason of a refused edit: `replaceTag(tagElm)`, which the README names to leave the edit, then showed the old, allowed tag as refused. Before this change that was only shown; now the field would have lost its data.

Rejected:

- To leave it out, as normal mode does: the user's sentence loses a word without a sign, "Ask about it".
- To save it as a tag and refuse it again on load: the server still receives it as an allowed tag, and a refusal by the app (`replaceTag()`) is not known on load.
- To remove a line: the field is built from the elements at every `update()`, so no call can go.
- To check the refused tags again in `onMixTagsInput()`, after the browser deleted a tag (see the first item below): it was written and taken out. It ended a refused edit left open in another tag, redrew the list while a tag is typed, and missed a paste over the tag.

A blind outline, by an agent that saw only the issue, the decision and the old code, came to the same branch, by the class alone.

## Recorded, not coded

- When Backspace, a cut or a paste over it takes the first of two equal tags away, the kept duplicate stays refused, until a tag is edited or removed with its ×. This is an older fault (#1842). The tag was shown as refused but saved with its data; now it is saved as it is shown, as text, so its other data is lost. The same for a tag that `maxTags` refused.
- Tag data without a `prefix` gives `bad`, without `@`: from `addTags(['bad'])` with no typed text, or a refused suggestion that was picked while a tag was edited.
- A click on the × of the first of two equal tags saves the second as text for the 0.3 seconds in which the first one hides, and then as a tag. `change` fires for both.
- Without `keepInvalidTags` the text is in the field for the second in which the refused tag is shown, then goes with it. Before, the tag was.
- A field saved by an earlier release still holds the refused tag as a tag, and loads it as an allowed one.
- A refused text that itself holds `[[...]]` is read as a tag on load, as any such typed text is.
- With a template that leaves out `class`, a new refused tag looks allowed, and is saved as a tag, as before.
- A tag made by `replaceTag()` with data without `__isValid`, whose refused edit is then left with another `replaceTag()`, is shown as refused, as before, and so is saved as text.

## Not verified

- Desktop Safari and Firefox, and phones. The tests ran in Playwright's builds.

## Open Questions

None.
