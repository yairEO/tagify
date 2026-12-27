# Proposal

## Why

With `tagTextProp: 'name'`, a tag such as `{ value: 'Ann', id: 7 }`, which has no `name`, shows its `value`. When the user edited that text, the old text came back and nothing was saved (#1700).

## What Changes

- The edit is saved in the `tagTextProp` property, as for a tag that has it: `{ value: 'Ann', id: 7, name: 'Annx' }`. In normal, select and mix mode.
- With `tagTextProp`, the text typed in the tag of `addEmptyTag()` is saved. Its `value` is that of the whitelist item with this text, or else the text. Before, a tag without text stayed in the field.
- While an edit is open, the entry of such a tag in `tagify.value` no longer has the `tagTextProp` property with the value `undefined`, with which `addTags(tagify.value)` skipped the tag.

It worked when the tests "#1700 …" pass in the three engines. No mark is removed: none recorded this.

## Release notes

With `tagTextProp`, editing a tag that lacks that property now saves the new text in it, fires the `edit:*` and `change` events, and is validated. Before, the edit was dropped without an event.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `validation`: what an edit saves for a tag that lacks the `tagTextProp` property.

## Impact

- **Source**: `editTagChangeDetected()`, `editTag()`, `onEditTagDone()` and `getSavedTagData()` in `src/tagify.js`, `onEditTagBlur()` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing.
- **Issues**: resolves #1700.
