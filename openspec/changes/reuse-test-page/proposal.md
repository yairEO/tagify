# Proposal

## Why

`pnpm run test:browsers` takes about 10 minutes. Most of that is not testing: every test opens a browser page of its own. Measured for the setup of one test, a new page against a page that is already open: Chromium 282 and 46 ms, Firefox 586 and 82 ms, WebKit 429 and 46 ms.

## What Changes

- The tests of a worker share one page, which is emptied between them (`tests/support/fixtures.js`). A page that cannot be emptied is closed, and the next test opens a new one.
- The test `values typed and confirmed one right after the other, with suggestions opening and closing, are all added` runs with a paused clock. It depended on how fast the machine is, and the shared page made it fail more often.
- The skills `tagify-testing` and `tagify-test-timing` describe both.

`src/` does not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `test-suite`: a test gives the same result whichever test ran before it.
