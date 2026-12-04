# fuzz

## Found while writing tests

Both are decided as defects (decisions 53 and 54). For task 10.7: write one test for each in `tests/select-mode.spec.js`, with the steps of its line, asserting what its line calls "expected", marked as an expected failure in the engines where it fails. Each title starts with `fuzz: `. Then delete the line. The fuzz actions keep avoiding both.

- fuzz: `[{"do":"type","text":"apple"},{"do":"backspace"}]` in select mode (whitelist `apple`, `banana`, `cherry`, `date`), where "backspace" was: focus a button before the field, press Tab, wait for "dropdown:show", press Backspace, press Escape; expected no value (as with `<input value="apple">`, where the same keys clear it); got the value `apple` kept: after a value was chosen in the field (also by clicking an item), Tab puts the focus in the text of the value and it is lost at once (`focusout` with no `relatedTarget`, the focus goes to `<body>`), so Backspace does nothing
- fuzz: `[{"do":"choose","index":0},{"do":"backspace"}]` in select mode (same whitelist), where "backspace" was: click the text of the value, wait for "dropdown:show", press ControlOrMeta+a and Backspace, click outside the field; expected no value and the list closed (as with `<input value="apple">`); got no value, but after "remove" the list fires "dropdown:show" again and stays open, with the focus on `<body>`
