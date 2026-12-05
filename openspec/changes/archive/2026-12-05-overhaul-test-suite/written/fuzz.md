# fuzz

The fuzz run found two defects of select mode (decisions 53 and 54 of `decisions.md`). The first is the test `fuzz: Backspace in a field reached with Tab clears a value that was typed in it` in `tests/select-mode.spec.js`. The second has no test: it depends on timing. The fuzz actions keep avoiding both.
