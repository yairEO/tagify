# Proposal

## Why

In mix mode, a text such as `array[[]]` is loaded as `array` and a tag with an empty value, and the next update saves `array[[{"value":""}]]`. A paste with `pasteAsTags` does the same. An empty tag shows nothing and stands for nothing, and normal mode refuses it. Found in the work on #1647 and #1654; it has no issue of its own.

## What Changes

- `[[]]`, also with only white space in it, stays text.

It worked when the tests with "an empty `[[]]`" in their title pass. No mark is removed: none recorded this.

## Breaking changes

None for a correct program. Proposed line for the release notes:

- In mix mode, an empty `[[]]` in a loaded or pasted text stays text, and no longer becomes a tag with an empty value
