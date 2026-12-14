# Design

## Context

See `proposal.md`. Everything below ran on 2026-12-14, on Windows 11, in a worktree of `origin/next` at `12c7782`, with `@playwright/test` 1.66.0. The fixes were small enough to be applied in the planning session itself, so this change has no `reference/` patches: `tasks.md` records what was done.

## The causes

### 1. The focus after Backspace on a focused select value

R.1 of `fix-select-mode-defects` gives the focus to the tag itself after a choice when its text is not typed into (`enforceWhitelist`). Backspace there reaches `onWindowKeyDown`, which removes the tag and focuses `tagElm.nextElementSibling` at once. In select mode that sibling is `DOM.input`, hidden (`.tagify__tag + .tagify__input { display: none }`) until the `beforeRemoveTag` promise has resolved and the tag is gone, so the focus falls to `<body>`, and a second Backspace in WebKit goes back a page. The × (#1322) and the Backspace in the edited text already focus the input from `removeTags(…)?.then(…)`; this path now does the same in select mode.

### 2. Two handlers remove the same value

`onWindowKeyDown` and the list's `onKeyDown` both listen on `window`. With the list open, Backspace on the focused tag is handled by both: the first removes the tag, the second sees the hidden input empty and removes `getTagElmBeforeInput()`, the same tag, still in the DOM while the hook is pending. The list's Backspace case now returns when a tag of this instance has the focus (`isNodeTag`, already imported there). The frame of the field (`<tags>` focused, decided in `fix-select-mode-defects`) is not a tag, so the list still removes the value there. `stopImmediatePropagation()` in `onWindowKeyDown` was rejected: it would also hide the key from listeners of the page.

### 4. `removeAllTags()` and a list that is not drawn yet

#903 added `this.DOM.dropdown.isConnected` to the refocus of `removeAllTags()`, because `state.dropdown.visible` stays set for 100 ms after `hide()`. A list that was hidden once is out of the page, and `dropdown.show()` draws it again from a timer: called in that moment, `removeAllTags()` now leaves the focus where it was, in every mode. The check applies in select mode only, where #903 needs it. A list built from its template and never shown is connected to the document of the parser, so `dropdown.position: 'manual'` alone does not reach this (R.6 of `fix-select-mode-defects`).

### 7. Delete in the edited text of an enforced value

The #880 guard of `onEditTagkeydown` prevented Delete and did nothing, while Delete on the focused tag (`onWindowKeyDown`) removes the value. Delete now removes it as Backspace does.

## Goals / Non-Goals

Goals: the findings that are regressions of #1559 or of its follow-ups, and the README rows the review found missing. Non-goals: findings 3 and 6, which ask for a decision; finding 5, which does not reproduce.

## Not verified

- Desktop browsers: everything ran in the builds Playwright ships.
- Finding 5 with a hook slower than 50 ms, or with an item that the list draws again while the hook is pending.
- `pnpm run test:dist` (CI's `dist` job runs it).
- Normal mode with `a11y.focusableTags`, the list open and a tag focused: whether Backspace removed two tags before this change.

## Risks / Trade-offs

- The list's Backspace case now ignores the key while any tag of the instance has the focus, in every mode. In normal mode with `a11y.focusableTags`, `onWindowKeyDown` removes the focused tag; whether the open list also removed the last tag there before is not verified (below).

## Open Questions

1. **Finding 3: Tab with `'blur'` left out of `addTagOn`.** Since #1559, Tab in select mode leaves the field and the blur selects the typed text (#725), so with `addTagOn: ['tab', 'enter']` (or `addTagOnBlur: false`) Tab leaves the text unselected. Before #1559 Tab selected it, and the focus was lost. Recommendation: keep it, as the README now says; making Tab select by itself would need a flag set in `onKeydown` and read in `onFocusBlur`.
2. **Finding 6: what has the focus after a choice, without `enforceWhitelist`.** The text of the value, which is editable but not in edit mode: typing changes it without opening or filtering the list, and the blur then saves it as a typed value. Before #1559 the focus was lost. Options: (a) the tag itself, as with `enforceWhitelist`: typing does nothing, Backspace removes the value, a click edits it (recommended: one condition, and the value cannot be changed without the list); (b) enter edit mode (`editTag()`), with the risk that leaving the field then fires `edit:*` events (decision 18); (c) keep it.
