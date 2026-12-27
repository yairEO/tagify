# Design

## Cause

`reCheckInvalidTags()` (`src/tagify.js`) checks every refused tag with Tagify's own rules. They know nothing of the app's reason, so they accept the tag.

## Decision

Every reason that Tagify's own checks give (`validateTag()`, the `validate` setting included, and `hasMaxTags()`) is noted in `state.ownReasons`. `reCheckInvalidTags()` leaves alone a tag whose reason is another text: the app refused it.

The start of an edit writes `false` over the reason (`editTagToggleValidity()`). `replaceTag()`, which may end that edit, takes the reason back from the data before the edit, so the tag also keeps its title (it was "false", or the value).

Rejected:

- Noting the result of Tagify's check on each tag, next to `__isValid`, and leaving a tag alone where the two differ. It was written first. Apps hand on the data of a tag in many ways (a new object, one object for several tags, the data of `edit:updated`, the result of `tagify.validateTag()`), and in each the two differed though Tagify had refused the tag: a duplicate then stayed refused for good, where it is saved today. The reviews found six such ways.
- Checking again only a reason found in `TEXTS`, as the issue suggests. A reason that the `validate` setting returned is Tagify's to check again, and is any text. And an app may use one of those texts for a refusal that Tagify never gives, such as `notAllowed` without a whitelist or blacklist.
- Marking the tag in `replaceTag()`. Tagify calls it for its own refusals too, and apps pass on the data of the tag, with a mark of an earlier refusal in it.

## Situations

- The app refuses: a valid tag; a kept duplicate; with only a new `value`, or with the data of the tag; in `edit:beforeUpdate`.
- Then: another tag is removed or edited; the tag is edited to an allowed text (valid), to a refused one (Tagify's refusal from then on), or opened and left with Escape or unchanged (still refused by the app); its edit is ended by `replaceTag()`; the app allows it.
- An open edit of such a tag now goes on when another tag is removed. Before, it ended, and the tag was accepted.
- Mix mode shares this code. In select mode there is no other tag.

## Not changed

- A refusal by the app with a text that Tagify's own checks have given in this field, or with `false` or anything else that is no string, is still lost. The README now says to use another text.
- In mix mode a tag refused through `replaceTag()` is still written to the original field (#1682).

A tag that the app refused, whose text is then typed in, refused by a `validate` that returns `false`, and whose edit `replaceTag()` ends, keeps the app's reason until it is edited again.

- An app that refuses in `edit:beforeUpdate`, and then passes the data of `edit:updated` to `replaceTag()`, loses the refusal: that data holds `false`.

One thing is new: an app that rewords one of Tagify's own refusals through `replaceTag()` ("schon da" for a duplicate) is taken for the one that refused, so the tag no longer becomes valid by itself. Tagify cannot tell the two apart. The README points to the `texts` setting.

## Can the tests fail?

5 of the 12 tests titled `#1683` fail on the code before the fix. The other 7 guard what worked. Each condition of the fix, and each reason that is noted, was taken out in turn, and at least one test failed; only the reason `empty` has no test, since no empty tag is kept.

## Not verified

Nothing.

## Review

`/code-review`, and `tagify-review` with the ponytail review by an agent that did not write the change, ran on each of four versions. They found faults in the first three, all of the design that noted the result on each tag; it was replaced. On the final code of `src/`: no fault to fix, and the limits recorded under "Not changed".

## Open Questions

None.
