# U3-01C-0 Independent Review — Authoritative Git Blobs

Date: 2026-12-01T09:07:47.343Z

INDEPENDENT_REVIEW=PASS_WITH_DISCLOSED_BASELINE_FIXTURE_NOTE
NEW_UNRESOLVED_P1=0
NEW_UNRESOLVED_P2=0
Scope: local original Three.js 3D coach preview; no merge or deployment approval.
Base: bec21475f82a676e96e1487f0421f3101a7e78d1.

## Authoritative source and correction

This report replaces the source-provenance and Artifact conclusions in INDEPENDENT_REVIEW.md and INDEPENDENT_REVIEW_FINAL_RAW.md. Both original reports remain unchanged as historical evidence. Their archive-based integrity PASS claims are WITHDRAWN. Windows core.autocrlf=true caused git archive bytes to differ from the actual Git Blobs; archive was not a valid raw-byte reference. The incorrect CRLF candidate main SHA 139f94c15be78efe3d66712b42f87fd079b7b2ff901758d551db1622f1f97ba9 is not the final source. The staged all-lines diff exposed the problem before a commit was created.

The replacement source tree was obtained using ls-tree object IDs and cat-file --batch binary buffers. Independently verified all 293 Base files: SHA-1 of the Git blob header plus each raw buffer equals its recorded Git OID; raw length and SHA-256 also match. Verified 16 overlays in the reviewed snapshot and the complete 308-file candidate set. Main retains all Base lines unchanged and adds only 19 integration lines. Base main is LF, SHA-256 c28749bf27dbf359326746a7f7705b800d6f627377093ed23aa58483265eac31. No newline normalization or decoded-string equality was used to accept Artifact bytes.

The immutable runtime scope is below; all five candidate buffers equal the worktree buffers again at report generation. Later documentation-only additions require a final packaging index but do not replace this runtime binding.

| File | Raw SHA-256 |
| --- | --- |
| main.js | 0cf745d9296efcaab1f1145fb29a62cae76178a4b75b62489312f832256851db |
| staging/original-3d-coach/contract.mjs | d793b6f4389ce6fa94ad56b30abb91c4007fb147ecaae3f524ca2b8b8b00cd61 |
| staging/original-3d-coach/controller.mjs | fb748a894fbbf5a4ef1273cc61fe0c78073ac2b8fd1b9c3710a5eef53a93681d |
| staging/original-3d-coach/preview.mjs | b9b6106df32bb3b52e9041179e7455b0a676f5811668f72be0eeb3ef6f7e52a0 |
| staging/original-3d-coach/coach-worker.mjs | 295b23ac76c72a6156399eff8aa61342d690596701329d96dbb833a089c1497e |

## Verification on the true Blob candidate

- Independently ran coach Node tests: 28 PASS / 0 FAIL / 0 skipped.
- Independently exercised isolated full Chrome 158.0.8127.38 at 1440×1000 and 390×844 on localhost:64832. Actual review-v1 Worker requests, default-off behavior, no autoplay, original 3D capture marker visibility, request/result focus on btnCoach, manual original-board capture and the normal opponent response all PASS; no page errors. Served main SHA matches the table.
- Reviewed new true-Blob logs: original 27 Node suites 667 PASS / 0 FAIL / 0 skipped; five-size Chrome 34 positive PASS and 7/7 behavioral negative controls effective; 13/13 Node negative controls effective. Every negative has successful import and initialization before the intended behavior assertion detects its mutation.
- Reviewed integration-blob.json: 9 PASS groups, including delayed real-Worker invalidation across close/new/color/mode/leave/dialog/pagehide, complete storage contents unchanged apart from original viewPrefs behavior, and all 90 intersections visible and unobstructed at 320×568.
- Complete new preview/Worker AST graph: 8 modules and 12 edges PASS. Existing main parsed separately. Genuine local Jekyll Safe Build completed successfully. This is not GitHub CI PASS and no Pages deployment was performed.

These test collections overlap and must not be summed as independent coverage.

## Artifact and unchanged areas

Independently inspected site-git-blobs: exactly 74 approved Artifact file names; staging excluded. All 70 Runtime buffers equal the expected candidate bytes. Exactly 69 equal independently OID-authenticated Base Git Blobs; main.js is the one authorized 19-line preview integration change. Do not claim all 70 branch Runtime files are unchanged.

LICENSE is the genuine 1111-byte Blob, SHA-256 bfdb26e4b6dd3a5640d4c8d0e42008b420e80684dba54e33a6e3c350503e56f9, Git OID d0c315ff439e6ae91d38aa7f803bd1c2a83109ea. Buffer.equals establishes equality; no LF/CRLF conversion is applied. Cache remains 356f6af929. Rules, AI engine, storage Schema and deployed main are unchanged. Parent protection evidence preserves other worktrees, Snapshots and QA_HANDOFF.md; this review wrote only external evidence.

## Findings and historical failures retained

Two reproducible P2 issues were fixed: disabling the focused coach button dropped focus to BODY, and the old small capture-target ring was hidden beneath the captured piece. Original reproductions remain preserved. Independent controlled positive/negative runs detect both former behaviors; the true-Blob 34/7 run includes effective mutations for both. The current true-Blob smoke reconfirms focus and visible capture markers.

The settled callback guard also prevents a captured late synthetic Worker error from overwriting an accepted result. This is defensive hardening; native Chrome-after-terminate behavior was not proven. Normal-screen state participates in render invalidation.

The additional unchanged game-analysis-lifecycle-test.mjs has an existing VM-fixture failure: pointerSafety is not defined. Independently reran on both the actual Base main Blob and candidate: each 6 PASS / 1 FAIL. This suite is outside the designated 667-test set. An external fixture using real createPointerSafety and actual pointer-down/up/click lifecycle runs the original seven assertions plus two safety checks: 9 PASS. The formal test was not altered or skipped. Retain this separate test-maintenance note; do not describe every repository test as green.

Preserve the original four historical BASELINE_FAIL cases, previous 503 evidence, original focus/capture failures, probe initialization and timing failures, viewPrefs storage-probe correction, incomplete dialog probe, ineffective early focus mutant before waiting for a real request, single-sided _config line-ending comparison failure, and the archive/raw-Blob provenance incident. Repeated success does not erase those failures. Earlier measured behavioral evidence remains only within its recorded source and environment scope; new true-Blob evidence is the final integrity basis.

## Contract assessment and limits

The coach uses the actual live Session source and canonical replay from that Session root, an independent Worker and JSON text boundary. Session reference, mode/revision, source serialization, one-use ticket and generation checks reject obsolete results; returned candidates are revalidated through official game-analysis. No automatic move or persistent coach storage is introduced. Default-off loopback gating and actual board hit-testing are preserved. ENGINE_SEARCH_EVIDENCE does not establish best play; CANONICAL_FACT is limited to verified immediate facts. Session-root history is not represented as complete pre-root history.

Finite review-v1 search does not prove optimality, forced wins, full variations or long-term safety. The request is bounded by size/depth/history limits; unsupported or unverifiable sources are rejected. The trusted same-origin realm is assumed. Real devices, screen readers, complete keyboard board operation, other browser engines, actual BFCache restoration, long-term performance and teaching effectiveness remain unverified. Keyboard checks here cover coach controls, focus and Esc. Owner must still assess notation, marker interpretation and narrow-screen panel scrolling.

CHILD_UAT=NOT_RUN. TEACHER_UAT=NOT_RUN. Owner understanding of this new 3D preview has not been asserted. PR #28 remains Draft; PR #21 remains BLOCKED_PRODUCTION_ACCEPTANCE; Issue #22 remains OPEN, with no HTTP retry. No merge, deployment, rollback or next-stage approval is given.

## Evidence index

Independent root: C:/Users/Robin/AppData/Local/Temp/chess-u3-01c0-independent-20261201
Implementation root: C:/Users/Robin/AppData/Local/Temp/chess-u3-01c0-20261201

Primary independent evidence: git-object-provenance-independent.json; artifact-git-blobs-independent.json; chrome-git-blobs-independent.json and screenshots; coach-git-blobs-independent.log; analysis-lifecycle-base-git-blob.log; analysis-lifecycle-git-blobs-original.log; analysis-lifecycle-git-blobs-fixed.log. Historical defect controls: focus-negative-controlled.json and capture-visibility-controls.json.

Primary reviewed implementation evidence: git-blob-base-manifest.json; git-blob-candidate-manifest.json; git-blob-vs-archive-discrepancy.json; blob-baseline.log/json; blob-coach.log/json; blob-negatives/results.json; blob-chrome/results.json; integration-blob.json; dependency-graph-git-blobs.json; jekyll-git-blobs.log; artifact-git-blobs.json. See independent-git-blobs-evidence-index.json for raw evidence sizes and SHA-256, including this report and the unchanged historical reports.
