# Proposal

## Why

With a `beforeKeyDown` hook that answers late, text typed between Enter or Tab and the answer was lost (#1854): `foo`, Enter, `bar` gave the tag `foo` and an empty input.

## What Changes

When the hook answers late, in normal mode:

- Enter and Tab add the text they were pressed for, and what the user typed since stays in the input, with the caret after it.
- The same in the open suggestions list: Enter on a highlighted suggestion or with nothing highlighted, and Tab with `autoComplete.tabKey: false`. Tab that completes the suggestion puts the later text after it. The typed text no longer becomes a second tag next to the suggestion.
- A second Enter no longer adds both texts as one tag: after `foo`, Enter, `bar`, Enter the tag is `foo`, where it was `foo` and `foobar`, and `bar` stays in the input until the next Enter.
- Enter adds nothing when the blur or a typed delimiter has added its text already. When the user changed that text since, or typed before it, the key does nothing and all the text stays.
- With `createInvalidTags: false`, text typed since takes the place of a refused text, as text typed after a refused one does (#1843).

In select mode, text typed after Enter is dropped as before, since the selected value hides the input. Mix mode is unchanged. No mark is removed: none recorded this.

It worked when the "#1854" tests pass; before the fix most of them fail.

## Breaking changes

None expected. One difference shows with any `beforeKeyDown` hook: when a `keydown` listener or the hook changes the input's text on Enter or Tab, the tag gets the changed text, and there is none when it emptied the input. Until now the tag had the text from before.
