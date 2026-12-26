# Design

## Cause

`parseMixTags()` (`src/tagify.js`) does not check whether anything stands before the `]]`.

## Decisions

1. **An empty `[[]]` stays text** (the maintainer, 2026-12-26).
2. **White space counts as empty, whatever the setting `trim` is**, as `validateTag()` has it in normal mode. The text keeps the space.
3. **The check is one more condition of those that refuse a tag**, so the text goes back the way that of any refused tag does.

## Situations

- Loaded and pasted: one function does both. A pasted mention is never empty: its key stands between the interpolators.
- With other interpolators, `{{}}` stays text too.
- With `maxTags`, an empty `[[]]` no longer takes the place of a tag.

## Limits, as before

- A tag that was already saved as `[[{"value":""}]]` is loaded as that tag: it is a JSON object, not empty text.

## Not verified

Nothing.

## Review

On the final code of `src/` (2026-12-26). `/code-review`: no findings. `tagify-review` and the ponytail review, by an agent that did not write the change: nothing to fix in the code. It also ran the old and the new `parseMixTags()` in Node on 20,000 random texts with a stubbed DOM; only texts with an empty `[[]]` differed. So did 704 cases in Chromium.

- 2 of 5, fixed: "Cause" was too broad, and the README did not name white space.
- No action: `transformTag` is still called for an empty `[[]]`, as for every refused tag. One that fills in a value no longer gets a tag.

## Can the tests fail?

Without the condition both tests fail; without its `trim()` the loading test does.

## Open Questions

None.
