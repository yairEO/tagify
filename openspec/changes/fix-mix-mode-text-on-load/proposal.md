# Proposal

## Why

In mix mode, loading a value changes text that is no tag, and the next update saves the change:

- `see array[0]] here` becomes a tag `see array[0` and the text ` here` (#1654).
- `array[[` becomes `array`: a `[[` with nothing after it, at the end or right before another `[[`, is lost (#1647). A paste with `pasteAsTags` loses it too.

## What Changes

- The text before the first tag is always text.
- A `[[` that starts no tag always stays.

It worked when the tests titled `#1654` and `#1647` pass. No mark is removed: none recorded this.

## Breaking changes

None for a correct program. Proposed line for the release notes:

- In mix mode, a `]]` before the first tag no longer turns the text before it into a tag when the value is loaded, and a `[[` with nothing after it is no longer lost
