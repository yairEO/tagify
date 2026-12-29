# Proposal

## Why

In mix mode, with the list open for a typed tag such as `@ke`, `removeTags()` drew the list again without the typed text and without a highlighted suggestion. Enter then closed the list and made no tag (#1800). When nothing else matched, the list closed at once, and stayed closed for the rest of that tag.

## What Changes

- While a tag is being typed, removing another tag leaves the open list as it is. The removed tag is offered again from the next letter on.
- `dropdown:updated` does not fire for that removal, since the list is not drawn again.

It works when the three "#1800 ..." tests in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

A small one, for the release notes: in mix mode, `dropdown:updated` no longer fires when a tag is removed while the list is open for another tag that is being typed.
