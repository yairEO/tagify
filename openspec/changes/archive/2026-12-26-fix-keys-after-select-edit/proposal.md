# Proposal

## Why

In select mode, after the text of the value was clicked and Tab moved the focus to the next field, Tagify still counts itself as focused (#1649). ArrowDown and Enter pressed in the next field then open its list and change its value, and the class `tagify--focus` stays.

## What Changes

- When the focus moves from the text of an edited tag to another element, the field loses the focus state and closes its list, however the edit ends. #1637 did this for a refused edit in select mode only.
- In every mode, a key pressed while another form field, button or editable element has the focus is not for Tagify. This covers a listener of `change` that focuses the next field after Enter, and Tab out of the page and back to its first field.
- After Enter refused an edit in select mode, Tab goes on from the field again, as after an accepted edit. Since #1637 it went back to the value, or in WebKit to the first field of the page.

No mark is removed: none recorded this.

## Breaking changes

None.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `select-mode`: the focus state after an edit.
- `keyboard-and-focus`: keys pressed outside the field.

## Impact

- **Source**: `onEditTagBlur` and `onWindowKeyDown` in `src/parts/events.js`. `dist/` is rebuilt at the next release.
