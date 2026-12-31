# Tasks

Planned and applied together; no separate applier was used.

- [x] Reproduce #1838 on the upstream development branch with the keys of a browser's FormData after an unrelated render.
- [x] Leave the mount-only attributes alone; render the current name directly, removing the separate effect that writes it.
- [x] Extend the name-change test through unrelated renders, removal and restoration, for both Tags and MixedTags.
- [x] Compare an independent blind outline with the implementation, then independently review the final source. The outline arrived at the same edit. The review requested the additional cases in the preceding task.
- [x] Build and repeat the two regression cases ten times in each pinned browser: 60 passed, zero failed. The dist project skips React-wrapper tests by design (20 skipped).
- [x] Run the complete React test file in Chromium, Firefox and WebKit on the final patch: 53 per engine, 159 passed with no skips or retries. Test rules passed with the existing eight marks unchanged.

The originally proposed full four-project run was dropped as an acceptance requirement on 2026-12-31: the testing and defect-fix guides specify the complete three-engine React file for changes confined to the wrapper. The optional wider run was interrupted and did not pass; it showed one unrelated Chromium mix-mode dropdown failure. Its isolated test passed 40/40 on the unmodified upstream source. No core or dropdown code changed.
