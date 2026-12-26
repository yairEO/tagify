# Design

## Cause

`parseMixTags()` (`src/tagify.js`) gets the value from `splitMixText()` as the text before the first `[[`, then one part for each `[[`.

- A part with a `]]` became a tag, the first part included, though no `[[` stands before it. Only a paste (`skipDOM`) handled the first part apart.
- A part that makes no tag went back with its `[[` only when it was not empty.

## Decisions

1. **The first part returns as text at once**, loaded or pasted. `transformTag` is no longer called with that text, which it got as if it were a tag.
2. **An empty part goes back too, as `[[`.** With the first part handled apart, every part that is left had a `[[` before it, so no condition is needed.

## Situations

- Loaded and pasted: both are fixed in the one function they share.
- The `[[` stands at the end, alone, before another `[[`, before a tag (saved form or `[[aa]]`), or after one.
- The `]]` stands at the start, before a tag, or in a text without tags.
- `enforceWhitelist`, `maxTags` and `duplicates: false` refuse tags: a refused one stays the text it was. With `maxTags: 1`, `foo]] bar [[aa]]` used its only place on `foo`; now `aa` gets it.

Old and new code were compared in Chromium on 38 such texts, each loaded and pasted, with 7 sets of settings (532 cases). The result differs only for texts with one of the two faults, and nothing throws.

## Limits, as before

- `[[]]` is loaded as a tag with an empty value, also in a text such as `array[[]]`. The README says that everything between the interpolators becomes a tag, so this is for the maintainer to decide, apart from this change.

## Not verified

Nothing.

## Review

On the final code of `src/` (2026-12-26). `/code-review`: no findings. `tagify-review` and the ponytail review, by an agent that did not write the change: nothing to fix in the code. It also ran the old and the new `parseMixTags()` in Node on about 9,300 texts with a stubbed DOM; only texts with one of the two faults differed.

- 1 of 5, fixed: this file and the skill called the first part "the text before the first tag"; it ends at the first `[[`.

## Can the tests fail?

Without the first decision, both loading tests fail; without the second, the two `#1647` tests do.

## Open Questions

None.
