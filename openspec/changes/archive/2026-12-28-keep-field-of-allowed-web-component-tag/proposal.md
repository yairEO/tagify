# Proposal

## Why

A custom template can make the tag element itself a web component, which keeps something on its own tag, such as the text of its field in an attribute. When such a tag was refused and then became allowed, for example because the tag it duplicated was removed, all of that was lost: the field was empty (#1785).

## What Changes

- A refused tag that is a web component keeps what the component changed on its own tag when it becomes allowed. Only the marks of the refusal go.
- Ordinary tags are updated as before.

It worked when the tests "#1785 …" in `tests/edit-tags.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `validation`: one sentence and one scenario in "A refused tag that becomes valid keeps its data".

## Impact

- **Source**: `reCheckInvalidTags` in `src/tagify.js`; `isWebComponent` in `src/parts/helpers.js`, taken out of `swapTagElm`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing.
- **Issues**: resolves #1785.
