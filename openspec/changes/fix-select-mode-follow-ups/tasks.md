# Tasks

## Rules

These tasks were applied by the planning session itself on 2026-12-14, on the branch `fix/select-mode-follow-ups` made from `origin/next` at `12c7782`: each was ticked once its check held. The files that change: `src/parts/events.js`, `src/parts/suggestions.js`, `src/tagify.js`, `tests/select-mode.spec.js`, `tests/api.spec.js`, `README.md` and this folder.

## 0. Check the findings

- [x] 0.1 One test of the intended behaviour per finding (1 to 7) in a scratch spec file, run in the three engines on `next`. Check: 1, 2, 3, 4, 6, 7 fail for the reason of the review, 5 passes (`proposal.md`, table).
- [x] 0.2 Findings 3, 4 and 6 on the sources from before #1559 (`20f5f09`), Chromium. Check: 4 passes there; 3 and 6 fail there too.

## 1. Backspace on a focused select value

- [x] 1.1 `onWindowKeyDown`: in select mode, focus the input from the promise of `removeTags()`. Check: the extended test `#880 after a choice with Enter, … and leaves the focus in the field` fails without it, passes with it.
- [x] 1.2 The list's `onKeyDown`, case Backspace: return while a tag of this instance has the focus. Check: the new test `#880 with \`dropdown.closeOnSelect: false\`, …` fails without it (the hook called twice), passes with it.

## 2. Delete in an enforced value

- [x] 2.1 `onEditTagkeydown`: Delete removes the value as Backspace does. Check: the new test `#880 Delete in the text of the value …` fails without it, passes with it.

## 3. `removeAllTags()`

- [x] 3.1 The `isConnected` check of #903 in select mode only. Check: the new test `removeAllTags() › called in the same moment as \`dropdown.show()\`, …` fails without it, passes with it.

## 4. README

- [x] 4.1 The rows of `enforceWhitelist` and `userInput` say what select mode does with Backspace and Delete; the row of `addTagOn` says that Tab leaves the text unselected without `'blur'`.

## 5. Prove it

- [x] 5.1 `tests/select-mode.spec.js`, `tests/api.spec.js`, `tests/focus.spec.js`, `tests/keyboard.spec.js` in the three engines: 709 passed, 8 skipped. Without the source changes, Chromium: exactly the four tests above fail.
- [x] 5.2 The four tests, `--repeat-each=20 --retries=0` in the three engines: 240 passed.
- [x] 5.3 `pnpm run test:browsers`: 3,166 passed, 68 skipped, none flaky, exit 0.

## 6. For the maintainer

- [ ] 6.1 (maintainer) Open questions 1 and 2 of `design.md`.

## Workflow follow-up

One commit per group (1, 2, 3, then the README and this folder), one pull request into `next`. After the merge, the change is archived in its own pull request, after `fix-select-mode-defects`.
