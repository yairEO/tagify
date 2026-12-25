# Proposal

## Why

With `tagTextProp`, editing a tag to a text that `pattern`, the blacklist or the whitelist refuses drops the tag from `tagify.value` and from the original field, while the refused text stays on screen and no `invalid` fires (#1624). The form submits less than the user sees. In select mode the refused text can also replace the selected value.

## What Changes

- An edited tag is refused when its text or its `value` is: `invalid` fires, and `editTags.keepInvalid` decides whether the edit stays open or the text goes back, as without `tagTextProp`.
- A custom `validate` still gets the whole tag. When it needs the `value`, an edit it allows is saved; the tag used to be dropped.
- With `keepInvalidTags: true` and `editTags.keepInvalid: false`, a refused edit is kept, marked, with its text. It becomes valid with all its data; it used to keep the `value` only.
- While a refused edit stays open, its text is not submitted. With or without `tagTextProp`, an edit of another tag used to write it to the field, and mix mode wrote it at once. Such an edit can also still be corrected after another tag was edited.
- In select mode, text typed over the selected value and refused leaves that value in place, with the default settings too, with or without `tagTextProp`.

No mark is removed: none recorded this.

## Breaking changes

A correct program can observe it. Lines for the release notes:

- With `tagTextProp`, an edit to a text that `pattern`, `blacklist`, `enforceWhitelist` or `duplicates: false` refuses now fires `invalid` and leaves the tag as it was; it used to remove the tag from the value.
- In select mode, text typed over the selected value and refused no longer replaces it, also with `createInvalidTags: true` and `editTags.keepInvalid: true`. It fires no `edit:beforeUpdate` and `edit:updated`, which it did with `editTags.keepInvalid: false`.
- A refused edit that stays open is no longer written to the field when another tag changes, nor in mix mode.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `validation`: how an edited tag is validated with `tagTextProp`.
- `select-mode`: what a refused text typed over the selected value does.

## Impact

- **Source**: `validateTag`, `validateEditedTag` (new), `addTags`, `prepareNewTagNode` and `reCheckInvalidTags` in `src/tagify.js`; `onEditTagBlur` and `onFocusBlur` in `src/parts/events.js`. `dist/` is rebuilt at the next release.
- **README**: the rows of `editTags.keepInvalid` and `createInvalidTags`.
- **Issues**: resolves #1624.
