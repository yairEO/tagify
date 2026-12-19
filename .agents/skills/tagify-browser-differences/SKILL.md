---
name: tagify-browser-differences
description: Browser differences in Tagify - what Chromium, Firefox and WebKit, and Linux CI versus a desktop, do differently. Use when a test or a fix gives another result in one engine or one operating system, when Firefox reports "Page crashed", when a failure appears only on CI, or before a test presses undo or redo.
---

A result that differs per engine or machine is one of three **kinds**, and the kind decides what you write. Classify first.

| Kind | What it is | What you write |
|---|---|---|
| **Defect** | Tagify behaves wrongly for a user of that engine | The test asserts the intended behaviour, with a mark whose condition is that engine: `test.fail(browserName == 'firefox', 'what happens there')`. Fixing it: `tagify-fix-known-defect` |
| **Trait** | The engine, or Playwright's build of it, cannot run the scenario at all | `test.skip(condition, 'the trait')`, or a route around the trait |
| **Measurement** | The behaviour is the same; a number differs with fonts or rounding | One assertion that holds on every machine: compute the expectation inside the page, or allow the rounding |

A mark's condition is as narrow as the evidence. Playwright's WebKit for Windows and for Linux are different builds: a defect seen in WebKit on a Windows desktop may be absent on CI, where the mark then fails the job. Such a mark reads `browserName == 'webkit' && process.platform == 'win32'`. A new engine-conditioned mark is proven only once CI ran it.

## Firefox

- **Up to Firefox 161, Enter in a contenteditable made Firefox's own line break** on top of Tagify's `<br>`, and Backspace with `backspace: false` removed a mix-mode tag. Firefox 162 (`@playwright/test` 1.66) does neither, so their marks went: an upgrade of Playwright can change Firefox's behaviour and turn its marks into `Expected to fail, but passed`. The cause may be timing in Tagify rather than in Firefox, so users of older versions may still see these defects (row of 2026-12-13 in "Fixed since" of `decisions.md`).
- **The caret of a tag entering edit mode can sit at the start**, so typed text lands in front (marks in `tests/edit-tags.spec.js`).
- **Timers run late**, which widens every window of `tagify-test-timing`.
- **The selection stays in Tagify's input when another field is clicked.** A test of what happens when a paste does not reach the input (a late `beforePaste` answer after the focus moved) can therefore fail only in Chromium and WebKit (#1562).
- **`blur()` on the host of a shadow root does not take the focus from the element inside it**, as it does in Chromium and WebKit. After an event, `e.target` is that host: code that acts in a timer or a promise reads the target first (#1620).
- **Trait: Playwright's Firefox can crash the page** (`Error: Page crashed`) when a locator assertion waits on elements of the suggestions list while it is open: `toHaveText`, `toHaveClass`, an aria snapshot. Routes that held: `toHaveCount` first, attribute assertions, or reading through `t.run()`. Comments in `tests/recipes.spec.js` and `tests/templates.spec.js` mark the places.
- **Trait: a synthetic `paste` event ignores `clipboardData`.** `t.paste()` already carries the text the way Firefox reads it.
- Firefox logs deprecation warnings of its own: a test that asserts a clean console filters them (see `consoleProblems` in `tests/select-mode.spec.js`).

## WebKit

- **Trait: Backspace navigates back when nothing editable has the focus**, which unloads the page and with it the test. A scenario that ends with the focus on `<body>` or on a button, followed by Backspace, is skipped in WebKit with that reason (`BACKSPACE_IN_WEBKIT` in `tests/readonly.spec.js`). In `src/`, `onWindowKeyDown` calls `preventDefault()` on Backspace while the scope has the focus for the same reason.
- **The focus can end on the hidden original field** where the other engines put it in Tagify's input (mark at the top of `tests/focus.spec.js`).
- **Measurement: `-0`.** A rounded difference can be `-0`, which `toBe(0)` rejects: `Math.round(x) || 0`.

## Chromium

- A code path that needs a Chrome-on-Android user agent is tested in Chromium only, and skipped elsewhere.
- **Chromium and WebKit: inside a shadow root, `window.getSelection()` gives a range on the host element**, so text injected at it does not reach the input. Read the caret with `getCaretRange()` of `helpers.js` instead, as a paste (#1591), and typing a tag (#1780) and Enter (#1795) in mix mode do. To place a caret there, use `collapse()`: in WebKit `addRange()` places none.
- Chromium alone logs `IndexSizeError` from `getRangeAt` in one select-mode path (mark in `tests/select-mode.spec.js`).

## Undo and redo

Tagify has no undo of its own: Ctrl+Z and the redo keys run the browser's, and the tests check how Tagify copes (`UNDO`, `REDO` and `ALL_UNDO_KEYS` in `fixtures.js`; the groups `undo and redo` of `tests/keyboard.spec.js` and `tests/mix-mode.spec.js`).

- **Trait: Playwright's WebKit redoes only with Ctrl+Shift+Z.** Ctrl+Y does nothing there, on Windows and on CI's Linux; Chromium and Firefox redo with both. `REDO` names the engine per key.
- **Chromium splits text typed key by key into undo steps** by the time between the keys, so one undo removes a varying part of it. A test that undoes typed text types it with `page.keyboard.insertText()`: one call, one step, in every engine.
- **What Tagify changes itself is outside the browser's history**: a tag made by Enter or from a suggestion, a tag removed by Backspace or its ×. Replayed after such a change, the earlier steps land in other places per engine, so `onBeforeInput` cancels them (`tagify-internals`, "Undo and redo"). `beforeinput` with `historyUndo` and `historyRedo` fires and can be cancelled in the three engines; Chromium and Firefox fire no `historyRedo` when nothing is left to redo, WebKit fires one anyway.
- **Chromium and WebKit take away the last `<br>` of a mix field when text is typed right before it**, and their undo puts that same element back; Firefox leaves it. Tagify wants a `<br>` there, so `onInputDOMChange` adds the one that was taken away: undo then only moves it. A new one stayed beside it as an extra line break (#1731).
- **Trait: WebKit undoes typed text and the Backspace after it in one step**, so nothing seems to happen. Chromium and Firefox undo first the one, then the other.
- **Defect, decision 52:** in WebKit, about 1 run in 15, undo puts deleted mix-mode tags back in the page but not in `tagify.value`. It shows too rarely for a mark: the tests that reach it are skipped in WebKit (decision 56, `UNDO_IN_WEBKIT` in `tests/mix-mode.spec.js`).

## Linux CI versus a desktop

Three font sets are in play: the Windows desktop, GitHub's Linux runner, and Playwright's Docker image. Each gives other item heights, tag widths and line breaks.

- **Sizes and percentages**: derive the expected number from the page that is being tested (measure an item, compute the share), and compare within 1.
- **Edges**: a box edge is a fraction. Firefox reported `60.000003` for a 60 px limit and `1280.00005` for a 1280 px viewport: round, or allow half a pixel.
- **Timers** run later on CI: see `tagify-test-timing`.

## Reproducing Linux on a desktop

Needs Docker. It answers "is this Linux, or is it GitHub's runner?" in about ten minutes, without pushing a branch.

1. Start a container from Playwright's image with the repository mounted read-only, and work on a copy so that its `node_modules` are Linux ones:
   ```bash
   docker run -d --name tagify-linux --ipc=host -e CI=1 -v "<repository>:/src:ro" mcr.microsoft.com/playwright:v<version>-noble sleep infinity
   docker exec tagify-linux bash -c 'mkdir /work && cd /src && tar --exclude=./node_modules --exclude=./.git -cf - . | tar -xf - -C /work && cd /work && corepack enable && pnpm install --frozen-lockfile && pnpm exec playwright install firefox && pnpm run build'
   ```
   `<version>` is the installed `@playwright/test` version. An image of another version works too, because the `install` step fetches the right browser build. Done when the build exits 0.
2. Run what failed, as CI runs it: `docker exec -w /work tagify-linux bash -c 'pnpm exec playwright test <file> --project=firefox --workers=2 --retries=0'`. A crash that needs a long-lived browser needs the whole project, not one file. Done when the failure reproduced, or the same scope as on CI passed.
3. `docker rm -f tagify-linux`.

A failure that reproduces here is Linux: fix the test or the code. One that passes here and fails on CI belongs to GitHub's runner: report it with both results, and see the known noise in `tagify-ci-and-prs`.
