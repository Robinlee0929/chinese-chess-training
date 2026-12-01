# PR #30 viewport repair — independent review

Date: 2026-12-01T11:09:11.578Z
INDEPENDENT_REVIEW=PASS
NEW_UNRESOLVED_P1=0
NEW_UNRESOLVED_P2=0

Scope: original 3D AI coach local preview on PR #30. Original HEAD was independently read as 8ac5512f2a2bf0d4072b841db9b411dc6c25a157; Base bec21475f82a676e96e1487f0421f3101a7e78d1. This review binds the candidate bytes below, not a future commit. The submitting agent must confirm committed Blob equality. No merge or deployment approval is issued.

## Root cause and what was proved

The old flex:none coach panel before main reduced Canvas height as messages grew. Parent measurements at1651×785 give Base1187×678, old preview idle1187×591.3 and ready1187×539.9. Fixed38°/55° projection did not fit the full board envelope for every preset. Fresh HOME red-bottom retained90/90 centers in clean contexts; the Owner's exact screenshot/persisted preferences were unavailable, so this is not claimed as an exact reconstruction of their state.

A separate original preview-launcher defect is proven by its source and reviewed headful measurements. owner-preview.mjs created a headed context with an emulated1440×1000 viewport. Its inner/visual height was1000 while the actual Chrome outer/CDP window was only882 high; canvas bottom999.9 was therefore beyond the physically visible browser. With viewport:null, inner1036×703, outer1051×798 and visual height703.2 agree. The native screen work area was1536×816. The Owner launcher must use native viewport:null and real-window sizing. These headful measurements were executed by the implementation agent and independently inspected here; they are not an independent repeat or Owner UAT.

The patch moves the desktop panel into the right sidebar and uses bounded mobile overlays with reserved projection space. Canvas dimensions no longer depend on request/result text. The off-axis projection fits a slab/piece envelope into unobstructed pixels and refreshes the inverse projection for actual raycasting. Automatic resize changes projection only. Explicit Fit cancels a running camera tween and returns to the current preset's safe14.2/14.8 distance, preserving direction, target and lock. Natural manual zoom remains effective. Saved viewIdx initializes the correct reference distance; no storage Schema or rule changes were introduced.

## Findings reproduced, fixed and retained

1. Responsive reparenting dropped focus from request/details/message to BODY. Native Chrome resize reproduced all three. Conditional focus restoration now retains a visible control without stealing a modal's focus.
2. Ready-message focus dropped to BODY when a synthetic source Session reset invalidated and hid the message. The normal synchronization path now focuses the enabled request or Fit control before folding it. This synthetic invalidation is distinguished from a human action.
3. Legal OrbitControls distance5 and polar1.38 exposed the original Fit defect. FOV reached178.642°, four envelope corners were behind the camera, and the screenshot showed a tiny distorted board.90 DOM point hits alone incorrectly looked satisfactory. Final Fit uses a safe distance; positive depth, NDC depth and complete envelope checks pass.
4. Initial reference14.8 did not match a saved top preset14.2. Reload changed FOV and could exceed the conservative envelope at1440×1000.1651×785 and390×844 had no actual canvas crop in that reproduction. Initialization now uses the saved preset distance.
5. Hard-coded Fit reference14.8 caused top→Fit→reload to change visual scale. This was a P3 consistency issue with no observed crop. Final Fit retains the current preset reference; three-size reload projection is identical. The original measured mismatch remains saved.

## Independent execution and retained evidence

Final targeted controls:8 PASS and5/5 effective behavioral negative controls. All mutations imported and initialized successfully, then failed the intended behavior assertion. They restore responsive focus loss, hidden-message focus loss, near-camera FOV-only Fit, uncancelled camera tween and fixed Fit distance before reload. No page errors; source hashes before/after are identical. Actual served bytes were also matched to the worktree before testing.

Earlier fixed-source release-review-controls.json:13 PASS and5/5 negative controls. This file is preserved; it is not relabeled as having run on the final Fit bytes. The final change only removes Fit's hard-coded reference-distance reset. Per-case disposition:

| Earlier independent scenario | Final disposition |
| --- | --- |
| reparent-btnCoach-both-directions | Rerun on final bytes |
| reparent-btnCoachDetails-both-directions | Retained; final delta only removes Fit reference reset |
| reparent-coachMessage-both-directions | Rerun on final bytes |
| focused-ready-message-invalidates | Rerun on final bytes |
| real-saved-distance5-lowangle-fit-lock | Rerun on final bytes |
| fit-followed-by-resize-preserves-pose | Retained; final delta only removes Fit reference reset |
| native-wheel-saved-pref-reload-and-resize | Retained; final delta only removes Fit reference reset |
| explicit-fit-cancels-running-camera-tween | Rerun on final bytes |
| modal-resize-esc-retains-dialog-priority | Retained; final delta only removes Fit reference reset |
| invalid-safe-rectangle-does-not-create-invalid-projection | Retained; final delta only removes Fit reference reset |
| saved-top-reload-1651x785 | Retained; final delta only removes Fit reference reset |
| saved-top-reload-390x844 | Retained; final delta only removes Fit reference reset |
| saved-top-reload-1440x1000 | Retained; final delta only removes Fit reference reset |

The three retained saved-top reload cases are additionally covered with the stronger final top→Fit→reload flow at1651×785,390×844 and1440×1000. The retained details-only reparent, natural zoom/preferences, modal priority and invalid safe-rectangle tests use code unaffected by the final one-line Fit correction. Earlier negative forget-saved-preset-distance is retained because initialization is unchanged; the other four earlier mutant behaviors were rerun. The new fixed-Fit-distance mutant covers the last correction.

Tests ran in isolated full Chrome using installed Playwright because the Browser plugin/browser skill was unavailable. Screenshots were inspected. Focus, modal/Esc, actual viewPrefs load/save/reload, mouse-wheel zoom, resize, asynchronous source invalidation and real Worker results are covered. This is technical browser validation, not proof of human understanding.

## Reviewed final implementation evidence

- viewport-chrome-accepted/results.json: 14 positive groups PASS,40 preset views across8 sizes and3600 native selections; 8/8 effective negative controls; no page errors. The90-cell selection fixtures intentionally contain synthetic extra rooks and prove original input/raycast geometry, not legal game quality. Legal moves and opponent behavior use the separate coach suite.
- coach-chrome-accepted/results.json:34 PASS,7/7 effective negative controls, no page errors; recorded final runtime hashes match.
- baseline-release.log: original27 suites667 PASS /0 FAIL /0 skipped. coach-release.log:28 PASS. node-negative-release/results.json:13/13 effective controls. Framing is outside these Node imports; raw relevant code is unchanged or rerun.
- integration-final.json:9 lifecycle/storage/90-intersection groups retained. Later Fit/reference initialization edits do not affect those tested request ownership or storage paths. No new execution is claimed for this retained file.
- Genuine local Jekyll safe build PASS. Independently authenticated293 Base files by recomputing Git Blob OIDs and SHA-256; exactly74 approved Artifact file names and no staging.70 Runtime buffers equal the candidate;69 equal Base and main.js is the authorized integration delta. LICENSE remains its1111-byte approved Blob. Comparisons use raw Buffers, never LF/CRLF normalization. Cache356f6af929 remains unchanged.

Test sets overlap and must not be added as independent coverage. Local PASS is not GitHub CI PASS. The original unchanged pointerSafety VM-fixture failure is retained separately; this patch does not alter or skip it, and its earlier external remediation is not relabeled as a formal-suite repair.

## Final runtime source binding

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| main.js | 287588 | 3fef4307c089ac14c869f3d02c455396b23fcdcb221edf9c310f293238d51c5f |
| staging/original-3d-coach/preview.mjs | 7787 | 11c555b8e8cc52aa49a0392ff1a924390df46c3aad21a257885f7eaf6b6ab5b2 |
| staging/original-3d-coach/framing.mjs | 2958 | 59e7d04386908712b16e9c6d8c8fc24e36e2b567f8f1c18d9bc7d3541a6a841c |
| staging/original-3d-coach/contract.mjs | 5292 | d793b6f4389ce6fa94ad56b30abb91c4007fb147ecaae3f524ca2b8b8b00cd61 |
| staging/original-3d-coach/controller.mjs | 2463 | fb748a894fbbf5a4ef1273cc61fe0c78073ac2b8fd1b9c3710a5eef53a93681d |
| staging/original-3d-coach/coach-worker.mjs | 703 | 295b23ac76c72a6156399eff8aa61342d690596701329d96dbb833a089c1497e |

Only the branch main integration and staging preview files are in this review's product-change scope; index.html, css/style.css, official rules, AI search and storage Schema remain Base bytes. The reviewer changed no source, Git state, other worktree, Snapshot or QA_HANDOFF.md. Independently deep-compared protection-before.json and protection-final.json: 22 other worktrees and the 148-file Snapshot are unchanged, including the recorded file/index/status evidence.

## Historical exceptions and remaining limits

Preserve viewport-v1's selected.userData probe error; v2–v4 selection during drop-in animation; the release probe that sampled the preset tween at650ms before its720ms completion; all original focus/Fit/reload failures and their screenshots; prior archive/CRLF provenance failures; four historical BASELINE_FAIL cases and503 evidence. The first independent idle-message reset did not own a request and did not reproduce collapse; the ready-message follow-up did. None is erased or retroactively counted PASS.

Owner's original exact preferences are unknown. No child, teacher or Owner comprehension retest has been conducted by this reviewer. The historical OWNER_UAT=PARTIAL_PASS_WITH_UI_BLOCKER remains historical; OWNER_RETEST=NOT_RUN, CHILD_UAT=NOT_RUN, TEACHER_UAT=NOT_RUN. Real-device touch, screen readers, full keyboard chess-board operation, actual BFCache, other engines, long-term performance and teaching outcomes remain unverified. The mobile overlay deliberately reserves space; its clarity and perceived board size need Owner assessment. Arbitrary degenerate hand-edited camera preferences are outside the normal OrbitControls path.

No merge, deploy, rollback or next stage was performed. PR #28 remains Draft, PR #21 remains BLOCKED_PRODUCTION_ACCEPTANCE and Issue #22 remains OPEN without HTTP retries.

Evidence roots: C:/Users/Robin/AppData/Local/Temp/chess-pr30-viewport-independent-20261201 (independent) and C:/Users/Robin/AppData/Local/Temp/chess-pr30-viewport-20261201 (implementation). See VIEWPORT_INDEPENDENT_EVIDENCE_INDEX.json for evidence paths, sizes and SHA-256. All earlier evidence remains separate.
