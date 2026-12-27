# Proposal

## Why

In select mode, Tab from a field of its own inside the tag (a custom template) comes back to the same field, so a keyboard user cannot reach the rest of the page (#1674). With `a11y.focusableTags`, and no custom template, Shift+Tab from the value has the same fault: it never gets past the × of the tag.

## What Changes

- In select mode, Tab and Shift+Tab pressed on an element inside the tag, and Shift+Tab on the tag itself, move the focus on from there. Before, they moved it on from the text of the value.
- When the focus goes from the × of a tag to an element outside the field, the field loses the class `tagify--focus` and closes its list.

It worked when the tests "#1674 …" in `tests/select-mode.spec.js` pass in the three engines, and fail without the fix. No mark is removed: none recorded this.

## Breaking changes

None in the API. With `a11y.focusableTags`, Tab from the × of a select value now stops on its text, which it used to skip. Tab on the tag itself still goes past its × and its text.

Line for the release notes: "In select mode, Tab no longer gets stuck on a field inside the tag (a custom template), nor Shift+Tab on the × of the tag with `a11y.focusableTags`."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `select-mode`: Tab inside the tag of the value.
- `keyboard-and-focus`: leaving the field from a ×.

## Impact

- **Source**: the `Tab` case of `onWindowKeyDown`, and `onFocusBlur`, in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **Issues**: resolves #1674.
