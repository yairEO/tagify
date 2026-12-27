# Proposal

## Why

In mix mode the list offers the typed text first. When the app gives Tagify an array it keeps, as `tagify.suggestedListItems` in a listener of `dropdown:noMatch` (which the README allows) or as the result of a `dropdown.sortby` function, each typed text was added to that array. The list then offered all the earlier texts too: `xy`, `x`, `default` instead of `xy`, `default` (#1704).

## What Changes

- The typed text goes first in a new array, and the app's array stays as it is.

It worked when the tests titled `#1704` pass. No mark is removed: none recorded this.

## Breaking changes

None. With a `sortby` function in mix mode, the header and footer templates no longer get the typed text among the suggestions, so the default "N more items" is one lower. It counted one too many, unlike without `sortby`.
