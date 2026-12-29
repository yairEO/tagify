# Proposal

## Why

With `addTagOn: []` and `dropdown.highlightFirst: false`, Enter in the open suggestions list still made a tag of the typed text (#1801). With the list closed it did not, except within 100 ms after it closed.

## What Changes

- Enter in the open list, with no suggestion highlighted, adds the typed text only when `addTagOn` includes `'enter'`. Otherwise it closes the list and leaves the text in the input.
- Enter on a highlighted suggestion chooses it, as before, whatever `addTagOn` holds.

No mark is removed: none recorded this.

## Breaking changes

For the release notes: an app that leaves `'enter'` out of `addTagOn` no longer gets a tag of the typed text from Enter while the list is open: the text stays in the input. The hook `suggestionClick` is not called for that Enter.
