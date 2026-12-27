## Why

In #1648, pasting a mention can select another person's ID when two names differ only in case. The new test in `tests/paste.spec.js` checks the tag and the value sent by the form. It failed in Chromium, Firefox and WebKit before the fix. No mark covers this case.

## What changes

Use the case setting when matching a pasted mention to a whitelist item.

## Breaking changes

Release note for mix mode with `pasteAsTags` and `dropdown.caseSensitive` enabled together. A pasted mention now needs the exact case of a whitelist entry. If no entry matches, the text stays as pasted.
