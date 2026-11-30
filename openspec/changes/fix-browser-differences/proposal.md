# Proposal

## Why

The test suite of the change `overhaul-test-suite` runs in Chromium, Firefox and WebKit, and found three behaviours of Tagify that differ between them. The suite records such differences as expected failures in one engine, so it passes without a fix. This change fixes them.

Two of the three have one cause, and that cause is not limited to one browser. Tagify decided what a key may do by default (`preventDefault()`) only after the `beforeKeyDown` hook's promise had resolved. That works when the browser runs the promise callback before it performs the key's own action, and fails otherwise. It failed in the Firefox build the tests use, and it failed in every browser as soon as a `beforeKeyDown` hook resolved a little later, as one that asks a server would: with a hook that resolves after 20 ms, Enter added the tag twice and Tab lost the highlighted suggestion in all three engines. A hook that rejects did not stop the key at all: the tag was added anyway.

## What Changes

**Part 1, key handling. Applied to `src/` on 2026-11-30 (uncommitted), at the maintainer's request.**

- The `keydown` handlers of the input and of the suggestions list call `preventDefault()` at once, under the same conditions they already used later. 14 lines added in `src/parts/events.js` and `src/parts/suggestions.js`; nothing removed.
- What it fixes:
  - Firefox: a tag added with Enter fired `add`, `invalid`, `add` instead of one `add`; a refused value fired `invalid` twice; in select mode Enter on a highlighted option fired `add` twice; in mix mode Enter on a suggestion left an extra line break.
  - Firefox: Tab on a highlighted suggestion added the typed text as a tag instead of completing it.
  - Every engine: all of the above when a `beforeKeyDown` hook resolves asynchronously.
  - Every engine: a `beforeKeyDown` hook that rejects now cancels the key. Before, the tag was added regardless.
- Tests, in the files of `overhaul-test-suite/reference/tests/`: three expected-failure marks removed (7 test runs), and 8 tests added (the hook resolving at once, resolving later and rejecting, for Enter and for Tab; Enter in select mode; and values confirmed one right after the other).

**Part 2, `replaceTag()` during an edit. Not applied yet.**

- `replaceTag()` leaves edit mode before it swaps the element. Today that call throws `NotFoundError` in Chromium, and in Firefox and WebKit it leaves `state.editing` set although no tag is being edited any more. 6 lines added in `src/tagify.js`.
- Its expected-failure mark (Chromium, in `edit-tags.spec.js`) is removed with it.

No setting, method or event changes.

## Capabilities

### New Capabilities

- `cross-browser-behaviour`: behaviours of the component that must be the same in Chromium, Firefox and WebKit: how Enter and Tab are handled, also with a `beforeKeyDown` hook, and replacing a tag that is being edited.

### Modified Capabilities

None.

## Impact

- **Depends on** the change `overhaul-test-suite`, at least its group 1: the tests that prove this change live in the spec files that group creates. Part 1 is already in the working tree; its tests arrive with that group.
- **Source**: `src/parts/events.js`, `src/parts/suggestions.js` (part 1), `src/tagify.js` (part 2). `dist/` is rebuilt at the next release as usual; this change does not commit it.
- **Users**: Enter and Tab behave the same as before in Chrome and Safari without a hook. With a `beforeKeyDown` hook that resolves asynchronously, they now behave as without a hook.
- **One behaviour changes on purpose**: a `beforeKeyDown` hook that rejects now stops Enter and Tab. Nothing is added, and the typed text and the focus stay. Before, the tag was added anyway (through the line break or the blur that the key caused).
- **Seen on the way, not fixed here**: in the Firefox build of the tests, Backspace on the only typed character also removes the last tag, and `backspace: false` is not honoured in mix mode. Both have the shape of this bug (the handler continues after the key was applied) but need their own fix. A `beforeKeyDown` hook that rejects while the suggestions are open leaves an unhandled rejection.
- **Not in this change**: the fourth browser difference the suite found (WebKit leaves the focus on the hidden original field for a field with `autofocus`), a Firefox difference seen on the way (Enter in plain mix-mode text makes two line breaks there, one elsewhere), and the defects listed in `decisions.md` of `overhaul-test-suite`.
