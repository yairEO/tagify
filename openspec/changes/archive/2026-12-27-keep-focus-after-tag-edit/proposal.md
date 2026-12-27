# Proposal

## Why

A user who edits a tag and then clicks another field of the page can lose what they type there, because the end of the edit takes the focus back (#1677):

- with `a11y.focusableTags`, in every mode, the edited tag takes it, and the typed text is lost;
- in mix mode with the default settings, when the edit changed the tag, Tagify's input takes it, and the text meant for the other field is typed into Tagify.

## What Changes

- When an edit ends because the focus went to another element, that element keeps the focus: another field, Tagify's own input, or another tag.
- In mix mode, a tag or text that a button of the page inserts right after an edit goes after the edited tag, also with `a11y.focusableTags`.
- After Enter nothing changes: the edited tag, or the caret after it, has the focus.

It worked when the tests "#1677 …" in `tests/edit-tags.spec.js` pass in the three engines, and those of the wrong behaviour fail without the fix. No mark is removed: none recorded this.

## Breaking changes

None.

Line for the release notes: "Clicking another field while editing a tag now moves the focus there, in mix mode and with `a11y.focusableTags`. Before, Tagify took it back."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `focus`: where the focus is after an edit.

## Impact

- **Source**: `onEditTagBlur` and `onInputDOMChange` in `src/parts/events.js`, `onEditTagDone` and `replaceTag` in `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
- **Issues**: resolves #1677.
