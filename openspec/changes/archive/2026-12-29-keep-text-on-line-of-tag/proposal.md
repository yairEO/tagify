# Proposal

## Why

In mix mode, a letter typed right before a tag that starts a line landed on the line above, or was lost (#1809). It happened after Enter before a tag, and in a loaded value such as `one\n[[a]] two`. In Firefox the line break went too, and Backspace after Enter deleted the tag.

## What Changes

- Text typed before a tag that starts a line goes on that line: after Enter, in a loaded value, after a pasted line break, and before a tag chosen from the list there.
- A value loaded while the field has the focus leaves the caret at the start of the text, also when the value starts with a tag. Before, the caret went after the zero-width space of the last tag that got one.

It works when the tests "#1809 ..." in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None in the API. For the release notes: once the text has changed after the load, by the user or by a method such as `addTags()`, the saved value has a zero-width space (`\u200B`) before each tag that starts a line. Until now only a first tag, a tag after another tag, and a tag added on a new line had one. The space stays in the text, and in the saved value, when that tag or its line break is deleted later, as already with a first tag.
