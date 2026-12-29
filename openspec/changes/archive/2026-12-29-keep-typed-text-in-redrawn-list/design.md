# Design

## Cause

`dropdown.show()` puts the typed text first in the list and highlights the first suggestion. `removeTags()` calls `dropdown.refilter()`, so that the removed tag is offered again. It draws only what the whitelist gives, with nothing highlighted, and hides the list when that is empty.

## Decision

`removeTags()` does not call `refilter()` while a tag is being typed (`state.tag`, set only in mix mode) and the list is open (`state.dropdown.query`). Every listed suggestion can still be chosen, and the next letter draws the list anyway. With the list closed, `refilter()` runs as before, so that `dropdown:updated` fires: `state.tag` stays set after Escape, after a blur, and while more text follows.

## Rejected

- Teaching `refilter()` what `show()` does (the first version, about 35 lines in `src/`): the typed text, the "no match" item, the highlight, and checks that the typed text is still current. The maintainer asked whether that was justified.
- Calling `show()` from `removeTags()` (about 15 lines): it saves the caret of the moment as the place of the typed tag. When the user had moved the caret, a later `addTags()` lost its tag.

## Recorded, not coded

- The removed tag is missing from the open list until the next letter. With only `@` typed and `dropdown.enabled: 0`, it was offered at once before.
- When the removed tag is the very text being typed (`kyle` is removed while `@kyle` is typed), Enter or a click makes a tag of the typed text alone, without the other data of the whitelist item, such as an `id`. Before, Enter made no tag there, and a click on the item saved its data. Put to the maintainer in the report of #1808.
- With the item of `dropdownItemNoMatch` shown and `enforceWhitelist`, that item stays until the next letter, also when the removed tag matches the text.
- `state.tag` can be left from a tag that is no longer typed. A list that is open then does not offer the removed tag until the next letter either: one with `position: 'manual'` after a blur, or one that the program opened with `dropdown.show('')` after Escape.
- A program that calls `dropdown.refilter()` itself while a tag is typed still gets a list without the typed text. So does the removal of a tag whose refused duplicate `keepInvalidTags` keeps: the duplicate becomes a valid tag, which calls `refilter()`. The text stays in the field.
- `@k[[a]]en`, with the tag removed and the user typing on in `en`, opens no list. That has another cause: `onMixTagsInput()` reads one text node, and the removal leaves two (recorded in `keep-caret-after-removed-tag`).

## Not verified

- Desktop Safari and iOS. The tests ran in Playwright's WebKit.

## Open Questions

None.
