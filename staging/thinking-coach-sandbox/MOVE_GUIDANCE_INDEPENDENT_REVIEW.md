# U3-01B-4H2 final technical review supplement

INDEPENDENT_REVIEW=PASS; NEW_UNRESOLVED_P1_P2=0. This supplements INDEPENDENT_MOVE_GUIDANCE_REVIEW.md without replacing its original findings or evidence. Final commit/package binding is a separate next check.

The final app SHA-256 is 44b015ca289ed058d6bef11944094089e7cba049638e2d437cf0d922406efa43. The sole product-code change since the independently exercised frozen version is the selected-piece next-operation message: no selection asks for origin/destination; selecting the marked origin asks for destination; selecting another own piece uses the ordinary side-specific destination prompt. The saved actual preimage and byte-exact replacement proof are app-before-selected-operation.mjs and selection-copy-delta-confirmed.json. No model, identity, move, hint or async contract changed. An earlier diagnostic assumed the wrong old statement form; that false mismatch remains preserved and is explicitly superseded by the actual-preimage comparison.

Final source hashes are in FINAL_TECHNICAL_SIGNOFF.json. All recorded source hashes in the final affected Chrome runs match current raw bytes. Inspected final runs: new move Chrome 35 PASS / 15 effective UI controls; prior child Chrome 46 / 27 controls; Guidance Chrome 30 / 21 controls; Sandbox Chrome 32 / 11 controls. The selected-operation control initializes successfully then detects the wrong instruction through the actual visible behavior assertion. The model has independently run 25 PASS / 0 FAIL / 0 skipped; 14 data controls each document successful import/initialization and behavioral detection.

Retained unchanged suites were freshly executed by the implementation agent in this phase and independently checked in functional-gate.json: Node baseline 667, Core 42 (includes original controls), Guidance Node 29, Sandbox Model 16; Browser Core Chrome 29 / 14 controls, including 70 SHA-256 vectors. These overlapping collections are not summed. The reviewer independently exercised seven Chrome workflows described in the original review, not all parent suites.

The original child-final run's one mutant initialization timeout remains an environmental exception with cause unconfirmed. A focused same-mutant initialization probe succeeded three times and reached the actual leak assertion; the final serial full child run also completed 46 / 27. Neither an import error nor the original timeout counts as effective fault detection, and rerun success does not erase it.

AST evidence reports 14 modules / 20 edges, with Node dependencies excluded. Preliminary Safe Jekyll evidence reports 74 Artifact files / 70 byte-identical Runtime assets, Cache 356f6af929; final documentation-inclusive packaging will be independently bound before completion. No Runtime newline normalization is accepted.

Owner_HINT_UX_GATE=NOT_PASS; CHILD_UAT=NOT_RUN; TEACHER_UAT=NOT_RUN. Technical PASS does not establish easier independent child operation or teaching efficacy. Original P2 focus, marker positioning and terminal-next-action findings remain in the prior report with before/after evidence. Historical probe, environment/timing, baseline and HTTP 503 exceptions remain. PR #21 stays BLOCKED_PRODUCTION_ACCEPTANCE and Issue #22 stays OPEN; no HTTP retry, merge or deployment was performed by this review.


---

Original frozen implementation report (supplement above applies):

# U3-01B-4H2 independent implementation review

Reviewed baseline: PR #28 HEAD 789bf16b82245623464b08ac85236bfef80f4827 plus the frozen staging-only candidate served by final-independent-v2.json. Main/product base remains bec21475f82a676e96e1487f0421f3101a7e78d1. Reviewer made no repository edits. Evidence is external.

## Result at this freeze

INDEPENDENT_IMPLEMENTATION_REVIEW=PASS; NEW_UNRESOLVED_P1_P2=0. Final packaging/commit binding and the later selected-piece instruction copy are pending a supplemental signoff. This is a technical assessment, not Owner/child/teacher usability acceptance.

## Independent execution

- move-guidance-test.mjs: 25 PASS, 0 FAIL, 0 skipped; complete output final-model-node.log.
- Real Chrome isolated contexts: 7 workflows PASS in final-independent-v2.json. Five viewport workflows (320x568, 375x812, 390x844, 844x390, 1440x1000) exercise consent-only DOM/AX disclosure, exact marker geometry, legal alternative play, unsupported-position feedback/focus, actual terminal next action and undo scope, recapture witness without automatic movement, and overlapping reference/check invalidation.
- Two additional injected post-initialization counterexample workflows throw or return accepted:false after a valid canonical check; both retain visible modal focus on reference-feedback, no move/answer, and unchanged board. These validate failure handling rather than counting import failure as successful detection.
- Source hashes for every served file are in final-independent-v2.json; reviewed-v2-source-manifest.json extracts the implementation/test set. Screenshots are final-independent-v2-<viewport>.png.
- Parent execution inspected separately: move-chrome-v4/results.json reports 35 positive workflows and 14 behavioral controls PASS, errors empty. These overlap independent scenarios and are not added as independent coverage.

## Contracts inspected

Primitive JSON input is checked before object access; the wrapper delegates trusted state to unchanged guidance/core, and never imports test fixtures. Curriculum matches complete source identity, history plus exact route, board plus side, side and ply. curriculum*Key names explicitly avoid claiming equivalence to Core positionFingerprint. Probe replay uses the existing Browser Core, canonical legality and reason predicates; clone destruction occurs in finally. One legal reference is returned only on request, with NOT_PROVEN quality and continuationProved=false. Unknown source/history/route fails closed. Recapture uses an accepted canonical fact and a legal immediate reply to exactly the last moved piece.

Session owner, token, generation and one-shot serial fences reject stale, cross-kind and out-of-order advice. Live model, source, drafts and route remain separate from the clone. UI clears reference DOM, marker attributes and accessible suffixes on state/mode/reset transitions. It neither chooses nor commits the reference. Catalog content in downloaded staging JavaScript is inspectable and is not represented as a secret; default teaching DOM/AX remains answer-free.

terminalKnown is established only after an explicit accepted terminal check, scoped to model owner and complete guidance context. It does not preannounce terminal facts and does not cross undo/reset/new-position context. Hidden/disabled control focus is recovered by visible reference-feedback on unavailable, rejected and thrown-result paths.

## Findings and preserved before/after evidence

1. P2: counterexample verifier throw/reject could hide the waiting focus and leave BODY with document.hasFocus=true. Original counterexample-failure-focus-original.json and counterexample-failure-repro.mjs preserve a successful initialized canonical check before injected failure. Fixed with visible reference-feedback; both independent failure workflows now PASS.
2. P3: absolute reference markers were positioned at the board corner, rather than their cells. markers-original.json/png preserve computed geometry and visual failure. Fixed cell position:relative; five-size marker geometry passes.
3. P3: after an explicitly verified terminal D route, next instruction still said continue trying moves. terminal-next-original.json/png preserve contradiction. Fixed owner/context-scoped terminal guidance and hidden impossible continue action; actual mate plus undo verified at all five sizes.
4. Naming clarity: board/source/history curriculum keys renamed, with unchanged hash algorithm and matching predicates. No demonstrated identity bypass was claimed.

Old child-browser-test oracle change is limited to the actual D terminal case: after reflection its next action must contain Undo/Root; all other fixtures still require continue. This strengthens the terminal-specific contract and does not delete or skip the original behavior cases.

## Probe/environment history

A first independent rerun waited for unavailable text in child-hint-question after the new feedback element moved that text. Its timeout remains in original-feedback-selector-timeout.json and final-independent.json; pre-fix script retained as independent-before-feedback-selector.mjs. Only the two status selectors were corrected; behavioral oracles were retained. The original failure is not relabeled PASS or counted as a product defect/control detection.

## Limits

Owner_HINT_UX_GATE remains NOT_PASS until a new Owner attempt. HUMAN_UAT=NOT_RUN for children/teachers. No teaching-effectiveness claim. Physical devices, assistive technology/screen readers, true BFCache, long-term performance and learning outcomes were not tested. Prior focus/loading/race defects, test probe failures, CRLF/LF verifier exceptions, HTTP 503 and historical baseline evidence remain preserved. PR #21 stays BLOCKED_PRODUCTION_ACCEPTANCE; Issue #22 stays OPEN with no HTTP retry. Local PASS is not GitHub CI PASS. No merge, deployment, rollback or next development phase is authorized by this review.
