# Proposal

## Why

In mix mode, with the field in a shadow root, Enter put its line break in the `<body>` of the page in Chromium and WebKit, and none in the field. In Chromium the next typed letter was lost too (#1795). Firefox works.

## What Changes

- In a shadow root, Enter breaks the line at the caret, as in a page.
- Also in a page, with a `beforeKeyDown` hook that answers late: when the user has clicked elsewhere by then, Enter no longer adds a `<br>` to that place, or, in Firefox, takes the focus back from another field.
- In WebKit, also in a page: after Enter with text selected, the caret is at the end of that text, as in Chromium and Firefox. It was before the line break.

It works when the two tests "#1795 Enter ..." and the two tests "with a `beforeKeyDown` hook that answers once the user clicked ..." in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None.
