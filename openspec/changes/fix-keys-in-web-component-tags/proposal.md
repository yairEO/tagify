# Proposal

## Why

A custom tag template may make the tag element itself a web component, with a field in its shadow root, for example a quantity. Tagify takes the focus in that field for the focus on the tag: Backspace or Delete in the field removes the whole tag, and with `a11y.focusableTags` Enter starts an edit of the tag (#1758). In mix mode a paste in the field goes to the text of the input, and in select mode a click on the field moves the focus to the text of the value, so nothing can be typed in it.

A web component *inside* a tag had only the last fault: the others were fixed by #1686 and #1679.

## What Changes

- In such a field the keys, paste and undo work on the field, as in any other field inside a tag.
- In select mode, and with `editTags: 1`, a click on a field in a web component starts no edit, whether the component is the tag or is inside it.

It worked when the tests "#1758 …" in `tests/keyboard.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None in the API. Line for the release notes: "A custom tag template can make the tag itself a web component: keys, paste and undo in a field in its open shadow root no longer act on the tag."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-and-focus`: the keys of a field inside a tag.
- `select-mode`: a click on a field inside a tag.
- `mix-mode`: paste and undo in a form field inside a tag.

## Impact

- **Source**: `isFieldInTag` in `src/parts/helpers.js`; `isForFieldInTag`, `onWindowKeyDown` and `onDoubleClickScope` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the paragraph on the keys of the suggestions list.
- **Issues**: resolves #1758.
