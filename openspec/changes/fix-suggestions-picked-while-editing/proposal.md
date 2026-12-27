# Proposal

## Why

Three faults of an item chosen from the list while a tag is being edited, all in the same few lines:

- The item of `dropdownItemNoMatch` deletes the tag, and the typed text is lost (#1726). In select mode it clears the field.
- `New York, NY`, chosen after the tag was emptied, is saved as `New York` (#1727).
- A suggestion is saved without any check: one that `validate` refuses, or a duplicate made by `transformTag` (#1728).

## What Changes

- The "no match" item saves the typed text, as Enter does when no list is shown.
- A suggestion with a delimiter in it is saved whole.
- A suggestion is checked as when it is chosen for a new tag. A refused one fires `invalid`, and what follows is what the settings say for refused text: by default the edit stays open, with the suggestion's text shown as refused and the focus in it. With `editTags.keepInvalid: false` the old tag comes back, or with `keepInvalidTags` the refused one stays.

It worked when the tests "#1726 …", "#1727 …" and "#1728 …" pass in the three engines. No mark is removed: none recorded these.

## Release notes

A suggestion that the user picks while editing a tag is now validated. One that is refused (by `validate`, `pattern`, the blacklist or as a duplicate) is no longer saved: `invalid` fires, and the edit stays open. With `enforceWhitelist`, a `transformTag` that changes the `value` into one that is not in the whitelist gets it refused, as it does for a new tag.

In normal mode a number in the whitelist, picked while editing a tag, is now always saved as text (`"2"`, not `2`), as it is for a new tag.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suggestions-list`: what an item chosen during an edit saves.

## Impact

- **Source**: `selectOption()` in `src/parts/suggestions.js`; `onEditTagBlur()` in `src/parts/events.js`, whose second half is now `saveEditedTag()`; `editTag()` in `src/tagify.js`, which notes whether the tag counts for `maxTags`. `dist/` is rebuilt at the next release as usual.
- **README**: the row of `editTags.keepInvalid`.
- **Issues**: resolves #1726, #1727 and #1728.
