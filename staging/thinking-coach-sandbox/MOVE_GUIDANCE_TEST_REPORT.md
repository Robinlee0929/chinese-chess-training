# U3-01B-4H2 Technical Gate

Start: PR #28 `789bf16b82245623464b08ac85236bfef80f4827`; main Base `bec21475f82a676e96e1487f0421f3101a7e78d1`.
Only `staging/thinking-coach-sandbox/` is changed. Rules, Browser Core, original model/guidance-model, production Runtime and storage Schema are unchanged.

Owner actually tried H and reported **OWNER_HINT_UX_GATE=NOT_PASS**. New technical tests cannot change that human conclusion. New Owner retest is pending; **CHILD_UAT=NOT_RUN; TEACHER_UAT=NOT_RUN**.

## Changes under test

Explicit current-side / selected-piece / next-destination text; separate voluntary move request after progressive hints; six independently authored, exact-source/history-bound references; canonical clone verification; numbered board endpoints and accessible names; opt-in immediate recapture witness; simpler fact narrative; no automatic moves or quality grading.
The flow under test is: start a synthetic exercise → request hints → explicitly request a reference → inspect endpoints → manually move → operate the other side or voluntarily verify the last move.

## Results

| Suite | Result / provenance |
|---|---|
| New move-guidance Node | 25 PASS / 0 FAIL / 0 skipped; reexecuted after curriculum key renaming |
| New model/security faults | 14/14 effective; imports and Session initialization pass before behavioral oracle |
| New Chrome | 35 PASS at five sizes; 15/15 effective UI controls; final v5 |
| Existing hint copy / child presentation Node | 30 / 9 PASS |
| Existing child Chrome | 46 PASS; 27/27 controls; final-v2 |
| Guidance Node / Chrome | 29 / 30 PASS; 21/21 controls; affected Chrome rerun on final app |
| Sandbox Model / Chrome | 16 / 32 PASS; 11/11 controls; affected Chrome rerun on final app |
| Original Core | 42 PASS, including original 11 controls |
| Existing 27 Node suites | 667 PASS / 0 FAIL / 0 skipped |
| Browser Core Node / Chrome | 2 / 29 PASS; 14/14 controls; SHA-256 70-vector parity |
| Generator / complete AST | PASS; 14 modules / 20 edges; no Node Runtime or production entrypoint |
| Actual Jekyll --safe | PASS; 74 Artifact files; all staging excluded |
| Runtime / Cache | 70 raw Git byte and SHA-256 matches; `356f6af929` |

Chrome 158.0.8127.38 with isolated synthetic contexts at 320×568, 375×812, 390×844, 844×390 and 1440×1000. Browser plugin skill is not listed; regular installed Playwright was used. Page URL/title, meaningful nonblank board, no framework overlay, console errors, desktop/mobile screenshots and actual interaction were checked. Real Chrome inputs include mouse, keyboard and simulated touch.

All existing suites were executed this task; only affected Chrome was rerun after the final UI changes. Node/Core/BrowserCore sources remained unchanged after their successful runs and were rebound to the final source manifest. Suites overlap; counts are not added as independent coverage.

New Node fault controls detect wrong source Session/history/board key/route, illegal proposal, unsupported lesson reason, stale/cross-Session/out-of-order result, automatic live mutation, default-view answer, persistence, getter coercion and false best-move claims.
New Chrome controls detect hidden preconsent answer, premature button, hidden-click bypass, automatic move, stale retained reference, wrong endpoints/accessibility/positioning, invalid focus, false best claim, wrong side, terminal continue contradiction, stale selected-piece instructions and error/rejection focus loss. Setup failures never count as successful detection.

Default output remains free of unplayed reference coordinates, marker attributes and accessible endpoint suffixes. Request does not change live board, route or notes. Undo/root/branch/node/mode/reset/load/close revoke the actual DOM; stale async results cannot restore it. Alternative legal moves remain accepted. Failed or rejected recapture verification is separately injected after successful import, initialization, manual play and accepted canonical check.

## Original failures and repairs retained

- First new browser probe asserted branch clearing immediately after native dialog confirmation, before the queued close event. Original probe/log retained; now waits for actual closed dialog and cleared returnValue. No product change or weakened assertion.
- Visual H2-R1/P3: endpoint pseudo labels were positioned at the board corner instead of their cells. Original screenshots preserved; position:relative anchors each cell, verified at all five sizes and by a dedicated mutant.
- Independent H2-R2/P3: a voluntarily verified terminal state said both Undo/Root and Continue. UI-only known terminal evidence now binds owner/context and directs only Undo/Root. The original D child test is strengthened with D-specific verified-terminal next action; all old scenarios remain.
- Independent H2-R3/P2: thrown/rejected counterexample validation could hide the focused busy element and leave BODY focused inside an open modal. New visible feedback status receives focus on exception, unavailable or rejected completion. Independent throw/reject workflows and a negative fault verify repair; no token checks removed.
- One later old child suite reached all 46 positive scenarios and ten controls, then timed out initializing the next mutant. It is retained as FAIL, not an effective detection. A focused unchanged mutant loaded successfully and detected the real answer leak in three consecutive diagnostics; exact transient cause remains unconfirmed. Final serial full old child run passed 46/27.
- Review probes initially targeted the old feedback element; original timeout and probe preserved, selectors corrected to the newly visible feedback element. A source-delta diagnostic initially assumed the old implementation's shape; exact saved raw preimage then established byte-equal delta. Neither was counted as a product test PASS.
- Historical H-R1, B4 loading issue, earlier focus/reset races, R1–R7, Proxy reentry P2, four baseline failures fixed in PR23, CRLF/scanner failures, HTTP 503 and timing/environment exceptions remain preserved. H reports are historical, not overwritten.

## Release isolation and evidence

The external source snapshot starts from approved raw Git bytes and overlays only sandbox files. Runtime comparisons use bytes/SHA-256, never line-ending normalization. LICENSE is unchanged. The generated game-transfer/index.html has only the previously documented unique Primer stylesheet build_revision URL substitution for the local precommit build; every other byte matches the approved artifact.

Evidence root: `C:/Users/Robin/AppData/Local/Temp/chess-pr28-move-guidance-20261201`.
Key files: owner-feedback.json, curriculum-authoring-proof.json, move-node-v2.log, move-negative-v2.json, move-chrome-v5/results.json, functional-gate.json, final-affected-regression-v2.json, focused-init.log, AST_GATE.json, artifact-final-gate.json, review/, source/protection/staged manifests and evidence index. Late commit/PR/preview binding is in the external closeout and final evidence index.

See [design / independent teaching data](MOVE_GUIDANCE_DESIGN.md), [independent review](MOVE_GUIDANCE_INDEPENDENT_REVIEW.md), and [new Owner script](MOVE_GUIDANCE_UAT.md).

## Limits

Six authored entries deliberately cover only exact roots and two specified replies. Unsupported routes do not get fabricated advice; verified recapture witnesses remain limited to an immediate legal response. No full solution, search ranking, safety/value claim or teaching-effectiveness inference is made.
Owner new-version retest, real children/teachers, real devices, screen readers/assistive technology, genuine BFCache, long-term performance and teaching outcomes remain unverified. Local PASS / NO_CHECKS_REPORTED is not GitHub CI PASS.
PR21 remains BLOCKED_PRODUCTION_ACCEPTANCE. Issue22 remains OPEN; original HTTP paths were not retried. No merge, deployment, rollback or U3-01C.
