# Proposal

## Why

With `addTagOn: ['tab']`, Tab in the open suggestions list with nothing highlighted left the field: no tag was made, and the typed text stayed behind in the input (#1814). With the list closed, Tab adds the text and keeps the focus.

## What Changes

- In normal mode, Tab in the open list with no suggestion highlighted adds the typed text, closes the list and keeps the focus in the field, when `addTagOn` includes `'tab'`.
- The same for Tab within 100 ms after the list closed, and on the "no match" item (`dropdownItemNoMatch`), which stands for the typed text.
- Enter and Tab add the typed text once when a listener of `add` or `dropdown:hide` moves the focus, also with a closed list (#1853).
- Tab on a highlighted suggestion, Shift+Tab, select mode, mix mode and a list with `position: 'manual'` stay as they were.

Decision 4 had the focus move on while the list is open. The maintainer changed it on 2027-01-01: the focus stays in both cases. No mark is removed: none recorded this.

## Breaking changes

For the release notes: with the list open and nothing highlighted (as with `dropdown.highlightFirst: false`), Tab still makes a tag of the typed text, but the focus now stays in the field. A second Tab leaves it.
