# Proposal

## Why

In mix mode, a tag whose `value` is the number 0 disappeared when the user opened it for editing and pressed Escape, and the next key saved the field without it (#1708). The same happened to a tag whose data has a name (`tagTextProp`) and no `value`, or an empty one (#1745), and in every mode to a tag that `replaceTag()` gave the value 0.

## What Changes

- Escape removes only a tag that `addEmptyTag()` just made. Any other tag comes back as it was before the edit.

It works when the tests "#1708 ..." and "#1745 ..." in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None. Line for the release notes: "Escape during the edit of a tag whose `value` is 0, empty or missing no longer removes the tag."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-and-focus`: Escape during the edit of a tag.

## Impact

- **Source**: the Escape case of `onEditTagkeydown()` in `src/parts/events.js`, and `addEmptyTag()` in `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
- **README**: no change, it does not describe this.
- **Issues**: resolves #1708 and #1745.
