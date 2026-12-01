# U3-01C-0 independent review

INDEPENDENT_REVIEW=PASS
NEW_UNRESOLVED_P1=0
NEW_UNRESOLVED_P2=0

Review completed 2026-12-01T08:43:32.850Z against the raw file hashes below. Base supplied for this branch: bec21475f82a676e96e1487f0421f3101a7e78d1. This review approves the tested local preview for a Draft PR only. It is not merge/deploy authorization, GitHub CI PASS, Owner UX approval, child UAT or teacher UAT.

## Scope and source ownership

Read-only review of main.js integration and staging/original-3d-coach/{contract,controller,preview,coach-worker}.mjs, canonical rules, game-analysis, timeline replay and AI search dependencies. All reviewer probes, copies, reports and screenshots are outside every worktree. No repository files, Git refs, PRs, deployed resources or Issue #22 HTTP paths were changed by the reviewer.

The actual Three.js board is used. The new UI/Worker import requires http://127.0.0.1 with the exact aiCoach=preview query. Ordinary entry has no new UI, import, Worker or hidden candidate. The new request uses the actual live Session ID/createdAt/root/moves and canonical replay to compare board, side, position keys and repetition entries. Source identity is exact serialization, plus live Session reference, mode/revision and one-shot request generation. It does not invent a completed GameRecord or history before the Session root. Worker transport accepts primitive JSON before reflection. Canonical legality and finite facts are recomputed independently of search scores. No candidate automatically commits a move; the normal opponent Worker is separate.

## Independent executions

| Verification | Result and qualification |
| --- | --- |
| Final coach Node suite | 28 PASS / 0 FAIL / 0 skipped, independently executed; coach-final.log |
| External contract probes | 11 PASS after fix; initial late-error failure preserved separately |
| Final full Chrome | Five viewports PASS: 320x568, 375x812, 390x844, 844x390, 1440x1000; nine repeated behavior groups per viewport, not 45 independent features |
| Real dynamic search | Four consecutive legally replayed positions, red/black alternation; every actual review-v1 candidate independently revalidated; source unchanged |
| Tactical sanity | Actual review-v1 found a one-ply checkmate in synthetic D, depth 1; canonical check/terminal true, no next-turn recapture. This does not prove general optimality or teaching value |
| Focus negative control | Three unmodified runs retained BUTTON#btnCoach; three original-disabled mutants produced BODY while loading. Real Worker delayed 500ms; explicit loading plus two frames; import/init succeeded |
| Capture marker control | Three viewports: actual engine capture, final outer ring visibly changes the screenshot. Restoring old small ring produced byte-identical shown/hidden screenshots in all three, proving total occlusion; import/init/search succeeded |
| Existing analysis fixture repair | External copy only: original seven tests plus two auxiliary pointer checks = 9 PASS. Uses real createPointerSafety, real observer callbacks and synthetic pointerdown/up/click lifetimes. Missing and reused lifetimes reject; injected normal-route pollution still detected |
| Final dependency graph | Independently rerun Acorn 8.15: eight new-transitive modules / twelve edges; literal approved Worker URL; no Node runtime or persistence/opponent-worker dependency. Existing main parsed separately |

Full Chrome used isolated synthetic contexts on port 64831. Actual original canvas mouse/touch selection and move were exercised, followed by exactly one normal AI reply; undo removed old markers. Search alone preserved board/history/Session and localStorage. Keyboard request/loading/result focus, Enter, close and Esc were checked; exit/return to record view hid/restored the preview. Default unrequested page had no answer. All five final runs reported zero page errors. Screenshot review and all 90 grid hit points supplement coordinate checks. These sets overlap and must not be summed.

## Implementation evidence reviewed (not all independently rerun)

- baseline-final.json/log: original 27 suites, 667 PASS / 0 FAIL / 0 skipped, bound to final raw main.js bytes.
- node-v3.log: 28 PASS; independently corroborated by coach-final.log.
- negative-v1/results.json: 13/13 Node mutants imported, initialized and failed behavioral assertions; the unmutated probes passed first. Legality and revision controls intentionally remove redundant guards together.
- chrome-capture-final/results.json: 34 positive scenario groups and 7/7 effective Chrome mutants, zero page errors; five runtime hashes equal the reviewed final bytes. These counts overlap the independent runs.
- integration-v1.json: nine supplementary groups for delayed real-Worker close/new/color/mode/leave/dialog-cancel/pagehide, complete localStorage and IndexedDB store contents, and 90 narrow-screen grid points. Existing original camera preference writes are explicitly separated from protected game data.
- search-profile-evaluation.json: review-v1 preserves canonical repetition history, max depth 3 / nominal 1200ms; medium/hard do not consume that canonical prefix. Hard took about 4502–4507ms on the recorded sample. No comparative best-move quality claim is established.
- jekyll.log: actual local Jekyll safe build completed. Staging exclusion remains present in unchanged _config.yml. No Pages deployment was performed or inferred from this build.

## Findings and historical evidence retained

| Finding | Original evidence | Final disposition |
| --- | --- | --- |
| P2: keyboard request disables the focused button and drops focus to BODY | chrome-independent-v1.json focusAfterRequest/focusAfterResult; original three-size screenshots | Fixed with aria-disabled during search and guarded activation. Final five-size run and controlled 3+3 negative test pass. Original pass fields covered the earlier assertions, not this subsequently identified focus defect |
| P2: capture target gold marker entirely hidden below the captured piece | capture-marker-original.json/png: ring outer radius .33, piece base radius .46, marker y .04 | Fixed with .56–.70 outer ring, unchanged non-picking layer. Actual capture and visible/hidden screenshot control proves visibility; final five-size operation rerun passes |
| Late captured error callback erases accepted ready result | preliminary-contract-probes.json: 10 pass / 1 fail | Settled guard fixed; fixed-contract-probes.json 11 pass. Synthetic callback reproducer, not a claim that native Chrome dispatches a removed callback after terminate |
| Render dedup omitted normalScreen | Source review identified a possible unavailable-to-unavailable screen transition | normalScreen included in render key; exit/return Chrome behavior passes. Not reported as a separately reproduced product P2 |

The formal game-analysis-lifecycle-test.mjs still has the pre-existing pointerSafety VM fixture omission. related-v1.log is 96 PASS / 1 FAIL; the same failure is present in the clean Base extraction (base-analysis-lifecycle.log, 6/7). Do not relabel the original formal suite PASS. The external fixture repair retains every original assertion and records the real pointer lifecycle; it supplies supplemental behavior evidence without changing the formal test or product.

Other preserved probe/environment exceptions: independent first Chrome import failed with Windows c: ESM URL before launch (no case counted); implementation chrome-v1 compared original delayed camera viewPrefs writes as protected data; chrome-v2 had an uncompleted new-game confirmation probe; chrome-final had a focus mutant survive when the probe did not wait for actual native Enter activation. That survived result is not effective coverage. Later explicit activation/loading probes, final Chrome and independent delayed-Worker controls supply new evidence without erasing history. The edited main.js CRLF working copy and line-ending note are retained by the implementer; final hashes below use raw bytes with no newline normalization. Historical four baseline failures, prior 503 evidence and prior environment/timing exceptions are not rewritten by this review.

## Final reviewed raw SHA-256

| File | SHA-256 |
| --- | --- |
| main.js | 0cf745d9296efcaab1f1145fb29a62cae76178a4b75b62489312f832256851db |
| staging/original-3d-coach/contract.mjs | d793b6f4389ce6fa94ad56b30abb91c4007fb147ecaae3f524ca2b8b8b00cd61 |
| staging/original-3d-coach/controller.mjs | fb748a894fbbf5a4ef1273cc61fe0c78073ac2b8fd1b9c3710a5eef53a93681d |
| staging/original-3d-coach/preview.mjs | b9b6106df32bb3b52e9041179e7455b0a676f5811668f72be0eeb3ef6f7e52a0 |
| staging/original-3d-coach/coach-worker.mjs | 295b23ac76c72a6156399eff8aa61342d690596701329d96dbb833a089c1497e |

Final runtime hashes were identical before and after the final independent Chrome run. The hash index includes canonical dependencies and tests as additional context. Main is the intentional product-file change on this isolated branch; do not describe all 70 branch Runtime assets as unchanged. Deployed main and Cache are not changed by this local review. The parent must compare committed bytes to these frozen hashes before publishing the Draft PR.

## Limits and status retained

Finite depth cannot guarantee a best move, a win, a complete variation or tactical safety beyond the reported immediate facts. A malformed, terminal, unsupported or unverified source is rejected; request text is capped at 524288 UTF-16 code units, nesting 16 and history 1024 plies, so the size cap may reject earlier. Only Session-root history is verified. The trusted browser realm is assumed; no defense against hostile same-origin code or replaced browser intrinsics is claimed.

Real phones/tablets, other browser engines, screen readers, complete keyboard chess-board operation, actual BFCache restoration, long-term performance, human comprehension and teaching outcomes are unverified. Keyboard testing here covers the coach controls, focus and Esc, not full accessible board certification. Narrow screens can require local scrolling inside the bounded reference panel. Owner should assess the blue/gold marker language and notation; automated operation is not an understanding test.

CHILD_UAT=NOT_RUN. TEACHER_UAT=NOT_RUN. Owner acceptance of this new 3D preview has not been asserted. PR #28 stays Draft; PR #21 remains BLOCKED_PRODUCTION_ACCEPTANCE; Issue #22 stays OPEN and unprobed. No merge, deploy, rollback or next release stage is authorized by this report.

Evidence roots: C:/Users/Robin/AppData/Local/Temp/chess-u3-01c0-independent-20261201 (independent); C:/Users/Robin/AppData/Local/Temp/chess-u3-01c0-20261201 (implementation). See independent-evidence-index.json for file bytes and SHA-256. Original and later evidence remain separate.
