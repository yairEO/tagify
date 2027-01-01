# Proposal

## Why

An app may lock a field as soon as the user leaves it: `tagify.on('blur', () => tagify.setReadonly(true))`. When that app also calls `setReadonly(true)` itself while the user is in the field, the field could not be typed in after `setReadonly(false)` (#1661). The same with `setDisabled`.

## What Changes

- After the unlock the user can type again, as without the listener.

It works when the two "#1661 ..." tests in `tests/readonly.spec.js` pass in the three engines. No mark is removed: none recorded this. A correct program sees no other difference.
