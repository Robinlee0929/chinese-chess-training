# U3-01C-1 test report

Date: 2026-12-02 (Asia/Taipei). Base bec21475f82a676e96e1487f0421f3101a7e78d1; original prototype PR #30 dcfec9da5c8940241945bebcfbfaf20229e72f85. This is local technical verification, not GitHub CI PASS, production activation or human UAT.

Final runtime is frozen in source-v2 (raw Git Tree 2e14b2912a923f47a3dbf5a95fad3a18ca3cb5c0). Later source-v3/v4 add tests/docs only; all seven runtime integration files remain byte-identical. Final Commit packaging must verify those Blob hashes again. Tests execute from raw cat-file buffers, not archive or newline-normalized acceptance data. Node v22.23.2; full Chrome 158.0.8127.38. Browser plugin/browser skill was unavailable, so the frontend-testing-debugging skill's installed Playwright fallback is used with isolated contexts and synthetic data.

| Gate | Result | Evidence |
|---|---|---|
| Original 27 Node suites | 667 PASS / 0 FAIL / 0 skipped | node-v2.json, baseline-v2.log |
| Migrated original coach | 28 PASS / 0 FAIL | coach-v2.log |
| Original Node mutations | 13/13 effective | negative-raw-v2/results.json |
| Original coach Chrome | 34 PASS / 7 effective mutations | coach-chrome-v4/results.json |
| Viewport Chrome | 14 groups PASS / 8 effective mutations | viewport-chrome-v2/results.json |
| Geometry / native input | 8 sizes × 5 preset views × 90 intersections = 3600 native selections | Same viewport evidence; not independent additional test count |
| New OFF/ON gate | 11 PASS / 5 effective mutations | release-gate-v2/results.json |
| Delayed real Worker / storage | 9 PASS, preserved original failed run separately | integration-diagnostic-pass.json |
| Existing cache tool tests | 5 PASS and --check PASS | cache-tests-v2.log, cache-check-v2.log |
| First-party AST graph | 66 modules / 141 edges PASS | artifact-gate.json |
| Genuine Jekyll Safe Build | 80 approved files, no staging/tools/mjs | jekyll-v2.log, artifact-gate.json |
| Runtime | 76 raw Git Blob byte matches | 19 Base-identical, 50 cache-reference-only, 1 main integration, 6 new modules |
| Independent technical review | 10 Chrome PASS / 2 effective mutations, independently repeated Node28 / mutations13 | INDEPENDENT_REVIEW.md and independent evidence index |

Sets overlap; never sum them into an independent coverage total. Eight sizes:1651×785,1366×768,1440×800,1280×720,320×568,375×812,390×844,844×390. Geometry tests use synthetic extra rooks for native raycast selection and whole-board bounds, not a legal game or engine-quality proof. Legal gameplay, original AI opponent response, no autoplay, ignoring a suggestion, undo/color/mode/leave/cancel and Worker fault paths have separate behavioral cases. Desktop/mobile screenshots were inspected.

## OFF/ON and negative controls

Committed config=false. OFF creates no coach UI, optional graph or Worker and normal player/opponent moves still work. Public query, localStorage/sessionStorage and window-global spoofing cannot enable the feature. Missing/malformed/missing-export/wrong-type config fails closed. A delayed failed load preserves the already played board, history and Session. A directly constructed OFF Worker refuses a valid synthetic request. ON requires explicit request, uses a real separate Worker, produces a revalidated legal reference and leaves the board unchanged until the player moves.

Five new mutants: accidental default ON; public-query flag override; eager Worker while OFF; Worker ignores OFF; config failure resets the already played Session. Each successfully imports/initializes the original board and is caught by a named behavior assertion. Missing imports/initialization failures do not count as effective mutants. Independent review adds two separate guard-bypass behaviors; these overlap the implementation controls and are not extra independent coverage.

The original seven Chrome and thirteen Node controls remain valid after production path/query adaptation. The eight viewport controls still detect old flow layout, old fixed FOV, stale inverse projection, overwritten manual camera, auto-fit cancelling zoom, mobile obstruction and saved/Fit preset-distance regressions. No original formal test was deleted, skipped or relaxed. Existing unchanged core/Node tests are not copied into a new lower-assertion substitute.

## Fixed P2 and preserved failures

The initial static main import of ai-coach-config.js made config404 or missing-export prevent the entire board from initializing. Reproduction source-v1, config-static-import-p2.json and two screenshots remain. The dynamic post-startup loader fixes this; final config-fault cases require real legal player/opponent moves, and the late-failure mutant detects Session reset. Independent review confirms the fix. New unresolved P1/P2=0.

Additional unchanged suites still report **96 PASS / 1 FAIL**: game-analysis-lifecycle-test.mjs lacks pointerSafety in its VM. The same Base failure and earlier external real-fixture 9 PASS remain historical evidence; this branch does not repair or hide it. Propose a separate test-only maintenance issue as described in RELEASE_PLAN.md. Do not claim every repository test is green.

Retain the six original PR #30 staging EOF warnings and all original Hashes. Only new production/test filenames have their final blank lines tidied; migration hashes record this. No original PR #30 file or history was rewritten. New candidate diff whitespace check passes.

Environment/tool history retained: first Chrome attempt denied loopback networking; second could not connect to sandbox-owned listeners; restarting only this task's servers under approved local permissions allowed identical product tests to execute. New release-gate script initially had a syntax error; source-v3 and release-gate-syntax-v1.log retain it, and no control was credited from that failed initialization. The AST checker initially disallowed the existing Three.js CDN importmap; the corrected policy explicitly binds those pinned external edges to the unchanged Base map, not an arbitrary network allowlist.

The first additional integration run passed close, then timed out waiting for the second context to initialize before any new-game action. Exact cause remains **unconfirmed**. Original integration-final-failure.json and script are retained. A diagnostic rerun kept the same 30000ms predicate and all assertions, added diagnostic listeners, and executed all nine scenarios successfully. Do not assert that the first failure never occurred, that CDN/environment cause is proven, or that startup reliability is 100%. Independent review accepts the complete latest run with this disclosed limitation.

Preserve earlier four BASELINE_FAIL cases and their later maintenance fixes, Proxy/focus/reset findings, original viewport/preview launcher failures, CRLF/archive/scanner provenance exceptions and HTTP503. Issue #22 stays OPEN and unprobed; PR #21 keeps BLOCKED_PRODUCTION_ACCEPTANCE. PR #30 and PR #28 stay Draft.

## Artifact and cache

_config.yml is unchanged. Six root .js modules are intentionally deployable; tests and docs are excluded. LICENSE retains its approved 1111-byte Git Blob. Existing rules, opponent AI and storage Schema have no logic changes. Cache **6a4ad6174a** is generated by the existing content-hash tool; fifty old-file differences are only version tokens, verified by literal token substitution then Buffer.equals to Base, not EOL normalization. The first-party module graph includes the actual dynamic UI/Worker URLs and dependencies. Pinned existing Three.js CDN modules remain external dependencies, explicitly reported rather than claimed present in the Artifact.

Independent disposable-copy release proof: changing flag true makes --check fail; bump produces ON version97484776b2; restoring false makes --check fail again; bump restores OFF6a4ad6174a and all original source bytes. This is a local test, not activation. ON browser previews serve a clearly identified synthetic config response over the OFF Artifact and fresh isolated caches; all other runtime bytes match. Actual release must use a complete versioned ON artifact after separate Owner authorization, not a response overlay.

## UAT and remaining limits

Owner accepted PR #30 reference guidance and reported viewport retest PASS; that does not substitute for Owner acceptance of this new integration. OWNER_UAT=PENDING_RETEST; CHILD_UAT=NOT_RUN; TEACHER_UAT=NOT_RUN. Real devices, screen readers, complete keyboard chess-board play, other browser engines, actual BFCache, long-term performance and teaching efficacy remain unverified. Finite search is not best-move or forced-win proof; trusted same-origin realm remains assumed. Static OFF changes do not immediately revoke already-open ON tabs. No merge, deployment, activation, rollback or next development stage is performed.

Evidence roots: C:/Users/Robin/AppData/Local/Temp/chess-u3-01c1-20261202 and C:/Users/Robin/AppData/Local/Temp/chess-u3-01c1-review-20261202. EVIDENCE_INDEX.json binds the final runtime, reports, test outputs and historical failures by SHA-256. Full external Closeout Report binds the final Commit and Owner preview.

## Reproduction commands

Run from the reviewed source root. Each OUTPUT path must be new and outside every worktree; the scripts refuse to overwrite existing evidence. ON_URL/OFF_URL are the isolated artifact servers, not production. The migrated browser script requires the fourth OFF_URL argument; its historical prototype command comment is not the current invocation contract.

```text
node --test staging/production-ai-coach/coach-test.mjs
node staging/production-ai-coach/negative-test.mjs OUTPUT_NODE_NEGATIVE
node staging/production-ai-coach/browser-test.mjs ON_URL OUTPUT_CHROME OFF_URL
node staging/production-ai-coach/viewport-browser-test.mjs ON_URL OUTPUT_VIEWPORT
node staging/production-ai-coach/release-gate-browser-test.mjs OFF_URL ON_URL OUTPUT_RELEASE_GATE
node --test tools/bump-cache-test.mjs
node tools/bump-cache.mjs --check
```

The exact original 27-suite argument list and output are retained in node-v2.json. The frozen artifact server, native-window launcher and Start-Preview.ps1 are delivered outside the worktree; they only expose the reviewed allowlist and label the synthetic ON configuration.
