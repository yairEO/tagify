# Proposal

## Why

The README says that the `showDropdown` prop of the React component shows the suggestions list when it is `true`. Changing it to `true` showed no list, unless a suggestion contained the text "true" (#1816).

## What Changes

- When `showDropdown` changes to `true`, the list opens for the typed text, and with all suggestions when nothing is typed. In mix mode it always opens with all suggestions.
- A string still filters the list by that string, and `false` still hides it.
- The README says that the prop acts when it changes.

It works when the "#1816 ..." test in `tests/react.spec.js` passes in the three engines. No mark is removed: none recorded this. Not a breaking change.
