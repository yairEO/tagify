# Proposal

## Why

With a custom `tag` template whose outer element is a `<div>`, a `<span>`, or a custom element that nobody registered, Escape throws and leaves the tag in edit mode, with the typed text shown and the old value saved. Enter without a change does the same (#1640). With `<tag>`, as in the README, both work.

## What Changes

- Escape, and Enter without a change, end the edit whatever the outer element of the template is.
- `isObject()` counts no element as an object, so `extend()` keeps an element as it is.
- The code in `EventDispatcher` that put elements back into the data of an event is gone: the copy now keeps them.

It worked when the 3 tests titled `#1640` and the test of `isObject()` pass. No mark is removed: none recorded this.

## Breaking changes

None for a correct program. For the release notes:

- `tagify.helpers.isObject()` now says `false` for every element. It said so before only for elements the browser does not know, such as `<tag>`.
- An element inside the data of a tag, or nested in the data of an event, reaches the app as the element itself, not as a plain copy of it.
- `addTags()` with an element, which it never supported, now does with a `<div>` what it did with a `<tag>`: `addTags(div)` throws, and `addTags([div])` adds the text `[object HTMLDivElement]`. Both added nothing before.
