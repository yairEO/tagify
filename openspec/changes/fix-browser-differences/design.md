# Design

## Context

See `proposal.md` for the motivation. Everything below was measured on 2026-11-29 and 2026-11-30 in a scratch clone of commit `cab9bd2` with the test files of `overhaul-test-suite/reference/`, using `@playwright/test` 1.65.1.

**What the tests recorded**, each as an expected failure in one engine:

| Test | Engine | What happened | Part |
|---|---|---|---|
| `add-tags`: fires one "add" event for a tag added on Enter | Firefox | `add`, `invalid`, `add` | 1 |
| `validation`: a refused value, typed (5 rules) | Firefox | `invalid` fired twice | 1 |
| `dropdown`: #543 the first Tab completes the text | Firefox | the first Tab added the typed text `ap` as a tag | 1 |
| `edit-tags`: #1367 `replaceTag()` on a tag that is being edited | Chromium | throws `NotFoundError: Failed to execute 'replaceChild'` | 2 |

**Cause of part 1.** Both `keydown` handlers did their work inside `hooks.beforeKeyDown(e).then(…)`, including `e.preventDefault()`. A promise callback runs later than the handler that created it. The events Firefox dispatched, logged on Tagify's input:

```
Enter after "foo", Firefox                 Enter after "foo", Chromium
  keydown(Enter)            text "foo"       keydown(Enter)   text "foo"
  beforeinput(insertParagraph)               tagify add(foo)
  input(insertParagraph)    text "foo\n"     keyup(Enter)     text ""
  tagify add(foo)        <- from onInput
  tagify invalid(foo)    <- from the keydown handler's timeout
  tagify add(foo)
```

In Firefox the key's own action (a line break) happened before `preventDefault()` was called. The `input` event then reached `onInput`, which saw a delimiter and added the tag; the `keydown` handler added it a second time. Tab is the same story: the focus moved away (`blur`, which adds the typed text) before the suggestions handler prevented it.

Chromium ran the promise callback in time. That is luck of timing, not a guarantee. Measured before and after the fix, in Chromium, Firefox and WebKit:

| Hook | Action | Before | After |
|---|---|---|---|
| resolves after 20 ms | type `foo`, Enter | tags `foo`, `foo`; `add`, `invalid`, `add` | one tag, one `add` |
| resolves after 20 ms | type `ap`, Tab on the highlighted `apple` | the tag `ap` is added; in Chromium and WebKit the focus leaves | the text becomes `apple`, the focus stays |
| rejects | type `foo`, Enter | the tag `foo` is added anyway | nothing is added; the text and the focus stay |
| rejects | type `foo`, Tab | the tag `foo` is added anyway; in Chromium and WebKit the focus leaves | nothing is added; the text and the focus stay |
| none (Firefox only) | select mode: type `ban`, Enter on `banana` | `add` fires for `ban` and for `banana` | `add` fires once, for `banana` |
| none (Firefox only) | mix mode: Enter picks a suggestion | an extra line break after the tag | none |

**Cause of part 2.** `replaceTag()` swaps the element with `replaceChild`. When the element holds the focus, Chromium fires `blur` inside `replaceChild`. `onEditTagBlur` then finishes the edit, which replaces the element itself, and `replaceChild` fails because its node is gone. Firefox and WebKit fire no `blur` there, so the call succeeds, but `tagify.state.editing` stays set.

**The prototype.**

- With both parts applied and no test file changed, the suite failed in exactly 8 runs, all "Expected to fail, but passed": the runs of the first table. 375 runs passed.
- With part 1 only, its three marks removed and its 8 tests added (the state of the working tree and of `overhaul-test-suite/reference/tests/` now): 404 passed and 55 skipped in the three engines, run twice.
- All 1,286 throwaway tests behind the rows of `overhaul-test-suite/scenarios.md` were run in Chromium against the first and against the final version of the fix. The outcome differed for the cases of the lost Enter, which the final version repairs, and for three tests that turned out to be unstable in both.
- `reference/key-handling.patch` is what was applied. `git apply --check reference/replace-tag.patch` succeeds on top of it.

**Not verified.** Whether desktop Firefox shows the Enter and Tab problems without a hook. They were seen in the Firefox build Playwright ships. The cases with a hook do not depend on the browser, so the fix is needed either way.

## Goals / Non-Goals

**Goals:**

- Enter and Tab are handled once, whatever the engine and whenever the hook answers; a hook that rejects stops them.
- `replaceTag()` can be called on a tag in edit mode.
- The expected-failure marks for these behaviours disappear, and the hook cases have tests.

**Non-Goals:**

- Changing what `beforeKeyDown` is for, or making it synchronous.
- The other defects the suite found (`overhaul-test-suite/decisions.md`), including the WebKit `autofocus` difference.
- Rebuilding or committing `dist/`.

## Decisions

### 1. Prevent the key's own action at once, and keep everything else where it is

At the top of `onKeydown` in `src/parts/events.js`, outside mix mode:

- Enter: `preventDefault()` when the suggestions list is not handling the key (the list is not open, or it is placed by hand). This is the condition under which the existing code prevented it later.
- Tab: `preventDefault()` under that same condition, when `addTagOn` includes `tab` and there is text to add.

At the top of the suggestions' `onKeyDown` in `src/parts/suggestions.js`:

- Enter: always, as its `case 'Enter'` does later. This is the part that matters in mix mode, where the handler of the input leaves Enter alone.
- Tab: under the condition of its `case 'Tab'` (not mix mode, not select mode, a suggestion is highlighted, `autoComplete` allows it, no tag is being edited).

Enter is deliberately not prevented while Tagify counts the list as open. For 100 ms after the list closed, Tagify still counts it as open although nothing listens for its keys any more, and in that moment Enter only works because of the line break it makes, which `onInput` turns into a tag. A first version of this fix prevented Enter always; it lost the tag in exactly that moment (a value typed and confirmed right after another one, 11 of 16 runs in Chromium). The test "values typed and confirmed one right after the other, with suggestions opening and closing, are all added" in `keyboard.spec.js` pins it.

The existing calls inside the promise callbacks stay: they are harmless, and the rest of the logic (what to add, when) is untouched. The change is only about when the default is prevented. It is the smallest change that works: 14 lines, no line removed, no condition invented.

*Alternative rejected: call the hook, and prevent only if it resolves.* That is what the code did; it cannot work when the answer comes later than the key's action.

*Alternative rejected: prevent at once only when no hook is set.* It would fix Firefox and leave every user of an asynchronous hook with the double tag.

*Alternative rejected: cancel the `beforeinput` event instead.* It covers the line break, not the focus change of Tab.

### 2. A hook that rejects cancels the key

This follows from decision 1 and is kept on purpose. The other hooks of Tagify (`beforeRemoveTag`, `suggestionClick`, `beforePaste`) all mean "reject to prevent". Before, rejecting `beforeKeyDown` prevented nothing: the browser did the key's own action, and that action added the tag through another path. Now Enter and Tab do nothing when the hook rejects, and two tests pin it.

### 3. `replaceTag()` leaves edit mode before it swaps the element (part 2)

Before `replaceChild`, when `this.state.editing.scope` is the tag being replaced, `this.state.editing` is set to `false`. `onEditTagBlur` already returns at once when no edit is in progress (that is how Escape works), so the `blur` Chromium fires does nothing, and the state is correct in the other engines too. The normal end of an edit is not affected: `onEditTagDone` clears the state before it calls `replaceTag()`.

*Alternative rejected: skip `replaceChild` when the node is gone.* By then the blur handler has put the old data back and fired `edit:beforeUpdate` and `edit:updated`; the caller's data would be lost.

### 4. Tests

- Part 1 (done, in `overhaul-test-suite/reference/tests/`): the marks in `add-tags.spec.js`, `validation.spec.js` and `dropdown.spec.js` are removed; `keyboard.spec.js` has the block "the `beforeKeyDown` hook" (6 tests); `select-mode.spec.js` has "Enter on the highlighted option selects it, and fires "add" once".
- Part 2: the mark in `edit-tags.spec.js` is removed when the patch is applied.
- The catalogue of `overhaul-test-suite` is verified against the sources with part 1 applied, so its rows do not carry Firefox marks for this cause.

## Risks / Trade-offs

- **The conditions for Tab are written twice** (once for the early `preventDefault()`, once in the existing code) and could drift apart → both places carry a comment that names the other.
- **A rejecting hook used to let the tag through, and someone may rely on that** → it contradicts what a rejecting hook means everywhere else in Tagify; the change is stated in the proposal for the release notes.
- **The fix is proven with Playwright's builds of the engines** → the same builds CI uses; task 2.1 is a manual look in desktop Firefox.

## Migration Plan

Part 1 is in the working tree; it is committed together with, or after, group 1 of `overhaul-test-suite` (whose reference tests expect it). Part 2 is one more commit after that. Rollback of part 1: `git apply --reverse openspec/changes/fix-browser-differences/reference/key-handling.patch`, and put the three `test.fail` lines back.

## Open Questions

None. What Enter does when the hook rejects was the open question; decision 2 answers it, after the before-and-after measurements of the Context table.
