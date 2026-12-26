# Proposal

## Why

With `keepInvalidTags`, a refused tag stays, marked, and becomes valid once the reason is gone: the tag it duplicates is removed, or there is room again under `maxTags`. It then kept only its `value` (#1642). Its text (`tagTextProp`), `class`, `title` and every property of the app were lost, on screen and in the original field.

Two losses have the same cause and are fixed with it:

- With `keepInvalidTags`, an edit that is allowed removed the `class` and `title` of the tag, also of a tag that was never refused.
- When a refused tag became valid while the user was editing it, the half-typed text could be saved, when it was the `value`.

## What Changes

- A refused tag that becomes valid keeps all its data.
- A refused tag that becomes valid while it is being edited gets its data from before the edit. The edit ends.
- What marks a refused tag (the class `tagNotAllowed`, the reason as `title`, `aria-invalid`) is on its element only, no longer in its data.

It worked when the tests titled `#1642` pass. No mark is removed: none recorded this.

## Breaking changes

Only for an app that reads the marks of a refused edit from the data of the tag. Proposed lines for the release notes:

- With `keepInvalidTags`, a refused tag that becomes valid keeps its text and all its data, and an edited tag keeps its `class` and `title`
- After an edit is refused, or `replaceTag()` is called with `__isValid` set to a reason, the data of the tag no longer holds `aria-invalid`, the class of refused tags, or the reason as its `title`. The reason is in `__isValid`
- In mix mode, a tag kept after a refused edit is saved without these marks, and after a reload it is an accepted tag. Marks that an earlier release saved are not cleaned up any more: remove `class`, `title` and `aria-invalid` from such data
