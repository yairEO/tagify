# Proposal

## Why

In mix mode, in a shadow root, deleting a selection also deleted the readonly tags in it, from the field and from `tagify.value`, in Chromium and WebKit (#1753). In Chromium the caret was lost too: the next typed character replaced the text left before it.

## What Changes

- A readonly tag in deleted, cut or typed-over text stays, as it does outside a shadow root and in Firefox.

It works when the tests "#1753 ..." in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None. Line for the release notes: "In mix mode, in a shadow root, readonly tags stay when the text around them is deleted."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: readonly tags in deleted text.

## Impact

- **Source**: `onMixTagsInput()` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: no change, it does not describe this.
- **Issues**: resolves #1753.
