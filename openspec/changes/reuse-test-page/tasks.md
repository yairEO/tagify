# Tasks

Applied on 2026-12-16 by the session that planned it. The plan was written after the experiment that it describes.

## 1. The change

- [x] 1.1 Share the page in `tests/support/fixtures.js`.
- [x] 1.2 Pause the clock in the keyboard test, and see the second tag get lost in the three engines with Enter always prevented.
- [x] 1.3 Describe both in the skills.

## 2. Against everything

- [x] 2.1 The whole suite in the three engines: 3,367 passed, 68 skipped, 5.6 minutes.
- [x] 2.2 Three random orders in each engine: 8 of 9 runs clean. In one WebKit run the emptying of the page hung for 30 s after a test that had passed (`design.md`, decision 6).
- [x] 2.3 `dist`: 1,128 passed, 17 skipped. `fuzz`: 5 passed.
- [x] 2.4 After decision 6: `tests/api.spec.js` in WebKit with the emptying forced to hang about one time in five (62 passed, 2 skipped), and WebKit in two random orders (1,116 passed, 29 skipped, each).
