## 1. Verify the fix

- [x] 1.1 Reproduce the wrong tag with the paste test and confirm the fix in all three browsers.
- [x] 1.2 Check that default matching, unmatched text and custom tag labels still work.
- [x] 1.3 Document the setting in the README.
- [x] 1.4 Review the diff and run `pnpm run test:fix "#1648"` and `pnpm run test:fuzz`. The review caught a possible leading caret character in the field assertion. The regression now uses the existing paste cases, which handle that character.
