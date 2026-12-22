# U3-01B-4 Independent Review

Reviewer: independent sub-agent `/root/u301b4_independent_review`.
Base: `bec21475f82a676e96e1487f0421f3101a7e78d1`.
Review source snapshot: `review-source-manifest.json` (2026-11-30T02:52:20.806Z).

## Result

Independent code and focused technical review: **PASS for the recorded source bytes**.
Unresolved new P1/P2: **0**. One new P2 was found, reproduced, fixed, and independently retested. One child wording issue was corrected.
This report is not a release, merge, CI, human UAT or teaching-effectiveness PASS. The primary agent must finish all requested regression/build/integrity gates and bind the final commit bytes to this review. Current hashes are literal working-tree bytes; a Git line-ending conversion requires an explicit final binding check.

## Finding and closure

**B4-R1 / P2 — mode control enabled before initialization.** Before the fix, `#ui-mode` was enabled outside inert `#app`; when the positions request was delayed 1.5 seconds, selecting advanced called `act()` before `view` existed. Chrome emitted `Cannot read properties of undefined (reading 'token')`, then initialization silently reverted the selection to child. Original reproduction and exact inspected hashes are in `loading-mode-repro.json` and `loading-mode-repro.mjs`. These remain failures, not relabeled PASS.

The final candidate disables the selector in HTML, rejects premature mode events in `app.mjs`, and enables the selector only after successful initialization. Independent frozen-source Chrome runs at 320x568, 844x390 and 1440x1000 now pass the delayed-load check without page errors. The primary child suite adds a delayed-loading positive and two behavior-based controls; final child v3 results report 26 positive PASS and 16 effective controls after successful import/initialization.

**P3 wording observation.** The child observation guard formerly named the advanced-only start label. It now uses the visible child label `開始試走`; the advanced label remains intact. Child hint templates also use oral, mode-appropriate wording rather than asking for hidden writing/prediction controls.

## Independently executed checks

- `final-child-node.log`: 9 PASS, 0 FAIL, 0 skipped.
- `focused-v1-chrome.json`: three isolated real Chrome contexts at 320x568, 844x390 and 1440x1000; no errors. These are focused workflows, not additional independent product coverage totals.
- Each focused workflow verified loading guard; no automatic first move; no required text; minimum 44px intersections; keyboard End scrolling the rightmost focused cell into the local viewport; three-candidate/five-ply challenge, draft, prediction and branch identity retained through modes; old prediction rejected after mode switch; old fact check rejected across help close/reopen; reset cancellation and confirmation with valid focus; terminal D fact disclosed only after explicit request; empty hidden fact DOM after closure/mode switch; no localStorage, IndexedDB or Worker activity; no document horizontal overflow.
- The server freezes repository file bytes in memory at the start. Its complete source SHA-256 map is in `focused-v1-chrome.json`; `review-source-manifest.json` confirms no source changed after that run.
- Visual inspection of primary v3 initial 320x568 and 1440x1000 screenshots: short question and one primary action, board-led layout, explicit local panning controls on narrow screens; advanced tools absent from initial child view. No claim of child discoverability from this agent-only inspection.

## Source review

- `child-presentation.mjs` uses validated stage, side, depth and branch-presence inputs. It has no board, legal-move, search, persistence or Session access and does not grade move quality or free text.
- Existing JSON-only model, guidance model, Browser Core, rules and data schema are unchanged. Mode switch uses the existing clearFacts generation/ticket fence; it does not recreate the Session.
- Pending checks are invalidated before mode changes and hint close. Close effects are synchronous; queued native close events cannot affect a newly opened hint dialog. Native reset confirmation remains fenced by owner/token and mode is guarded while the dialog is open.
- User text is rendered with textContent. Child facts are cloned only from the existing scalar fact renderer after explicit consent. Hidden fact DOM is emptied when consent is revoked. Branch/node controls render only moves already entered by the user.
- Existing `browser-test.mjs` and `guidance-browser-test.mjs` modifications are solely an explicit advanced-mode selection/assertion in setup. Original cases, behavior oracles and mutations were not removed or weakened.
- New child mutants fail behavior assertions; the suite checks successful import and initialization before counting detections. The two loading faults assert cached loading behavior after the module completes initialization, so initialization failures are not credited as detections.
- Only eight current changed/new source/test paths fall within staging/thinking-coach-sandbox. The reviewer made no repository edits, commits, network mutations, PR changes or changes to other worktrees, Snapshot or QA_HANDOFF.md.

## Evidence and limitations

`review-source-manifest.json`, `focused-v1-chrome.json`, `independent-chrome.mjs`, `final-child-node.log`, `loading-mode-repro.json`, `loading-mode-repro.mjs`, `environment-exceptions.txt`.

The first reviewer script had an invalid Windows ESM import URL; the corrected sandboxed browser run then encountered a loopback network restriction. Both are preserved as reviewer environment exceptions, neither counted as product detection/PASS. The authorized isolated Chrome run reproduced the real loading issue and subsequent frozen-source tests verified its fix.

No real devices, screen readers/assistive technology, child/teacher or Owner human UAT, genuine BFCache, long-term performance or teaching outcome testing was performed by this reviewer. Native modal Tab may temporarily move focus to Chrome's own UI with document.hasFocus=false; this was not misclassified as a page-background focus regression.

Historical four baseline failures, prior 503/environment/timing exceptions, prior corrected focus/reset races and PR21's BLOCKED release judgment remain historical records. Issue22 remains independent; no HTTP retry or status mutation was performed. Local results are not GitHub CI PASS.


## Final index binding and required evidence signoff — 2026-11-30

**INDEPENDENT_REVIEW=PASS. NEW_UNRESOLVED_P1_P2=0.** The earlier final-binding condition is now satisfied for the staged source.

The reviewer independently read each of the eight source/test Git index blobs with `git show :<path>` as raw Buffers, compared their SHA-256 with the frozen review manifest, and compared those bytes directly with the worktree. All eight match exactly; **no CRLF/LF conversion or normalization occurred**. The 18 staged paths at this check are all under `staging/thinking-coach-sandbox/`; additional paths beyond the reviewed source/test set are documentation and design images. HEAD remained the specified Base. The primary agent may append the evidence index and commit these already reviewed bytes; any later source change invalidates this binding.

`final-binding-verification.json` records the independent verification and evidence hashes. The reviewer also checked:

- Every functional execution exit code and raw log SHA-256; child presentation 9, guidance 29, model 16, core 42 (including 11 original controls), baseline 667 across 27 suites, browser Node 2, and generator check all pass with no failures/skips where applicable.
- Chrome result records and successful negative-control initialization/import: child 26 / 16 controls, guidance 30 / 21, sandbox 32 / 11, Browser Core 29 / 14. Result errors are empty, tested renderer hashes equal the reviewed source, and the 70-vector parity case is present and PASS.
- Actual on-disk Jekyll output has exactly the 74 manifest paths, matching raw sizes/SHA-256, with no staging path. Every one of 70 Runtime files was independently compared as a Buffer to the approved Base Git Blob and matched. Cache remains `356f6af929`; LICENSE remains byte-identical. Safe-build command and successful build log were checked, not represented as a deployment or GitHub CI run.
- AST evidence reports 12 modules / 17 edges, zero Node Runtime dependencies, exact-path and dependency fault controls PASS.
- A separate read-only independent protection comparison matches all 21 other worktrees (HEAD, branch, status, index and file hashes), 148 Snapshot files and the existing QA_HANDOFF.md against the original protection record. Evidence: `protection-independent-final.json`. The first sandboxed attempt could not access an external worktree and was not counted; the authorized read-only run completed successfully.

This completes independent review for the staged implementation and its required technical gate evidence. No test count is added across overlapping sets, and no unchanged suite was unnecessarily rerun for this final binding. All historical failures, corrected issues, human-UAT and other untested limitations above continue to apply. This signoff authorizes neither merge nor deployment.
