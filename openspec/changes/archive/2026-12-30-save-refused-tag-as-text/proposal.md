# Proposal

## Why

In mix mode a refused tag was written to the original field as a normal tag. With `blacklist: ['bad']` and `keepInvalidTags: true`, "Ask `@bad`" was saved as `Ask [[{"value":"bad","prefix":"@"}]]`, and after a reload `bad` was an allowed tag. A kept duplicate showed its raw code after a reload, `[[{"value":"ann","prefix":"@"}]]` (#1682).

## What Changes

- In mix mode a refused tag is written to the field as plain text: its `prefix` and its text, `Ask @bad`. Once it becomes valid, it is written as a tag again.
- After a reload it is text: its red mark and the other data of the tag, such as an `id`, are gone.

It works when the tests "#1682 ..." in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

Line for the release notes: "In mixed-content mode, a refused tag is saved in the original field as plain text (`@bad`), no longer as a tag."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: a new requirement, for what the field holds for a refused tag.

## Impact

- **Source**: `getMixedTagsAsString()`, `editTagToggleValidity()` and `parseMixTags()` in `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the row of `keepInvalidTags`.
- **Issues**: resolves #1682.
