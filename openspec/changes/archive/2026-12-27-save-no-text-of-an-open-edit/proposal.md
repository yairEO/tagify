# Proposal

## Why

An edit that was refused stays open. What the user typed after the refusal stayed in `tagify.value` although Escape dropped it, and was written into the original field when any other tag changed. The field then submitted a text that was refused, or that the user had dropped. In WebKit, with `a11y.focusableTags`, Enter on such a tag also put line breaks in its text (#1675).

#1675 reports the second edit that Enter started, and the wrong text after Escape. The second edit is gone since #1670: `editTag()` goes on with an open edit. This change fixes the rest.

## What Changes

- While a tag is edited, `tagify.value` and the original field hold its text from before the edit, until the edit is confirmed.
- With `a11y.focusableTags`, Enter on a focused tag does nothing but start the edit, or go on with it.

It worked when the tests "#1675 …" pass in the three engines. No mark is removed: none recorded this.

## Release notes

While a tag is edited, a change of another tag no longer writes the text typed so far into `tagify.value` and the original field.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `validation`: what is saved of a tag whose edit is open.

## Impact

- **Source**: the new `getSavedTagData()`, `updateValueByDOMTags()`, `getTagIndexByValue()` and `getMixedTagsAsString()` in `src/tagify.js`; `onMixTagsInput()` and `onWindowKeyDown()` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing.
- **Issues**: resolves #1675.
