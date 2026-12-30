# Proposal

## Why

With `whitelist: [10, 200]`, `1` typed and `10` highlighted, Tab or the right arrow key completed the text to `10`, but the list stayed open, and a second Tab added no tag (#1826). It threw `this.state.inputText.toLowerCase is not a function`.

## What Changes

- A number of the whitelist is completed and added as the same item written as text, `['10', '200']`, is.

It works when the test "#1826 completes and then adds a number of the whitelist" in `tests/keyboard.spec.js` passes in the three engines. No mark is removed: none recorded this. A correct program sees no difference.

The fix came from a contributor, `XIOQIGE`, in #1829, which had no plan. This plan was written after its merge.
