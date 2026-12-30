# Tasks

- [x] 1. Reproduce #1836 in the three engines: the "#1836 ..." tests of the initial value fail before the fix. The one with `<Activity>` passes there: it fails when the array is loaded each time the effect runs.
- [x] 2. Ask another agent for a blind outline. Compared in `design.md`.
- [x] 3. Load the array in the mount effect. `react.spec.js` passes in the three engines.
- [x] 4. Describe it in `README.md` and in `tagify-internals/REACT.md`.
- [x] 5. Review by another agent, with `tagify-review` and the ponytail review, and `/code-review`: a form reset emptied the field once the component had rendered again. Fixed, with a render before the reset in the test.
- [x] 6. The same reviews of the fixed code: no fault in `src/`. A sentence of `design.md` and two comments were corrected, and `<Tags>` in mix mode got a row in the test.
