# Proposal

## Why

In mix mode, type `Hi @jo`, move the caret to before the `@`, leave the field and call `addMixTags()` from a button. The tag goes into `tagify.value`, but it is never shown, and the original field still holds `Hi @jo`: the form is sent without it. When a script put the caret at the start of the field it throws a `TypeError` instead. The tag is also lost with the caret inside `@jo`.

Found on 2027-01-01 by the review of the README example in pull request 1873. No open issue reports it, and no mark records it.

## What Changes

The maintainer chose the rule (2027-01-01): "at the cursor, but replace `@jo` while the cursor is still in it".

- With the caret in the typed value, or right after it, the tag of `addTags()` and `addMixTags()` replaces the whole value. The caret is that of the focused field, or the one saved when the field lost the focus, so a button clicked right after the typing still replaces the value.
- With the caret anywhere else in the field, the tag goes to the caret, and the typed value stays as text. Typing on in it still gives suggestions, unless the focus left the field while the list was open: then Tagify keeps that list closed, as before.
- A value with a space may be a whole sentence. Once the caret moved back into it, the tag goes to the caret, so that no text is deleted.
- A tag that goes elsewhere ends the typed value: its list closes, and Enter breaks the line.
- A delimiter typed right after the pattern character (`@ joe`) no longer adds a tag that is never shown.
- A suggestion picked from the list replaces its typed value wherever the caret is, as before.

It works when the tests with `addMixTags()` in their title in `tests/mix-mode.spec.js` pass in the three engines.

## Breaking changes

Line for the release notes: "In mixed-content mode, `addTags()` and `addMixTags()` replace a value that is being typed after the `pattern` only while the caret is in it or right after it. Once the user has moved the caret elsewhere, or back into a value with spaces, the tag goes to the caret, and the typed value stays as text. Before, the tag replaced the value while the field had the focus, and was lost when it had not."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: the requirement "addTags replaces the value typed last" now says where the caret must be, and what happens otherwise. "A delimiter typed after a value makes it a tag in its place" now covers a delimiter without a value.

## Impact

- **Source**: `addMixTags()` and `replaceTextWithNode()` in `src/tagify.js`, `onMixTagsInput()` in `src/parts/events.js`, and the helpers of a typed tag in `src/parts/suggestions.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the row of `addMixTags`.
- **Skills**: `tagify-internals/MIX-MODE.md`.
