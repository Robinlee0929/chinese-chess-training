# U3-01C-0 independent review — authoritative final raw bytes

INDEPENDENT_REVIEW=PASS
NEW_UNRESOLVED_P1=0
NEW_UNRESOLVED_P2=0

Completed 2026-12-01T08:50:47.972Z. This addendum supersedes the main.js packaging hash in INDEPENDENT_REVIEW.md; it does not overwrite that report, earlier tests, defects or evidence. The prior report remains at SHA-256 da741a4c3ba4ec31abed5b3e8027705c001abeb70511686b9d61d50eddcce864. Its two fixed P2 findings, supporting independent work, limitations and human-UAT status remain applicable.

## Correction and exact source identity

The Base archive main.js actually contains 6909 CRLF line endings. The earlier assumption that canonical Git main.js used LF was incorrect. The implementer restored the exact preserved working integration bytes (6928 CRLF), avoiding an unnecessary whole-file line-ending change. The final main.js is 294117 bytes, SHA-256 **139f94c15be78efe3d66712b42f87fd079b7b2ff901758d551db1622f1f97ba9**. The earlier reviewed LF form was 287189 bytes at 0cf745d9296efcaab1f1145fb29a62cae76178a4b75b62489312f832256851db. They are NOT byte-equal.

The preserved working CRLF file and current main.js are exactly Buffer.equals. The old LF sample was reconstructed only as a historical diagnostic, then authenticated against the previously recorded old raw SHA-256. Acorn 8.15 produced identical 51212-token streams and equivalent ASTs with source offsets omitted. Token digest: 9dbbfac82f935e272f4cbe341711c6c408437d8fc2d6c6ffcdfdb677ed4d090d. This supports nonsemantic equivalence; it is not an Artifact or Runtime byte-equality waiver. No normalized comparison is accepted as an integrity gate.

The first historical-LF lookup failed closed because build-input/main.js was refreshed to CRLF between observation and use. final-main-raw-probe-v1-failure.txt and check-final-main-raw.mjs preserve that evidence. The corrected diagnostic explicitly labels reconstruction and authenticates the old hash. The implementer's incorrect LF note, correction JSON and original _config one-sided conversion failure also remain preserved.

| Authoritative final file | Raw SHA-256 |
| --- | --- |
| main.js | 139f94c15be78efe3d66712b42f87fd079b7b2ff901758d551db1622f1f97ba9 |
| staging/original-3d-coach/contract.mjs | d793b6f4389ce6fa94ad56b30abb91c4007fb147ecaae3f524ca2b8b8b00cd61 |
| staging/original-3d-coach/controller.mjs | fb748a894fbbf5a4ef1273cc61fe0c78073ac2b8fd1b9c3710a5eef53a93681d |
| staging/original-3d-coach/preview.mjs | b9b6106df32bb3b52e9041179e7455b0a676f5811668f72be0eeb3ef6f7e52a0 |
| staging/original-3d-coach/coach-worker.mjs | 295b23ac76c72a6156399eff8aa61342d690596701329d96dbb833a089c1497e |

The four staging runtime modules are byte-identical to the earlier reviewed final capture-marker fix. Raw hashes were rechecked after the supplemental Chrome run and match the implementer's chrome-final-raw evidence.

## Verification on the corrected bytes

- Independent full Chrome supplemental smoke at 1440x1000 and 390x844: PASS. The HTTP-served main.js body hashes to the authoritative CRLF hash. Default entry remains OFF. Actual dynamic opening search does not move the board; keyboard activation and result retain btnCoach focus, and Esc clears the reference.
- Independent actual dynamic capture: PASS. Search finds the synthetic rook capture; showing/hiding the golden target ring changes the screenshot, proving it is visible. Mouse/simulated touch on the original 3D pieces commits the child's capture, the isolated normal opponent replies exactly once, and old markers clear. No page errors occurred.
- Reviewed final original Node regression: baseline-final2.json/log binds the corrected raw main.js and all 27 original suites; **667 PASS / 0 FAIL / 0 skipped**.
- Reviewed final full Chrome: chrome-final-raw/results.json binds all five runtime hashes; **34 positive groups and 7/7 effective negative controls**, all imports and initialization succeeded, errors empty. This includes the five required dimensions and the capture-marker and focus fixes. Counts overlap prior tests and are not summed.
- Independently compared rebuilt local Jekyll output: **74 expected files**, no staging, **70 Runtime assets matched expected raw buffers**. Exactly 69 match Base; main.js is the authorized isolated-branch delta and equals current CRLF main.js byte for byte. _config.yml equals the Base raw buffer. This is a local build, not a deployment. Cache remains 356f6af929 in the reviewed implementation evidence.
- Rechecked protection-before/protection-final JSON contents: exactly equal for **22 other worktrees and 148 Snapshot files**. The reviewer did not modify repository files or Git refs.

The existing extra game-analysis-lifecycle formal suite failure remains a preserved Base VM omission; do not rename its original failure PASS. Its external real-pointer fixture supplement was independently 9 PASS (seven original tests plus two supporting checks), as explained in the prior report. Historical baseline failures, 503 evidence, probe timing failures and the original focus/capture defects remain recorded.

## Decision and remaining limits

The tested final raw bytes pass independent review for a Draft PR. Before committing/publishing, compare actual Git Blob buffers and hashes to this table. The earlier LF main hash must not be used as the final PR source fingerprint.

No merge, deployment, rollback, release authorization or next stage follows from this review. Full-screen-reader support, complete keyboard chess-board operation, real devices, actual BFCache, long-term performance, human understanding and teaching effects remain unverified. Finite search is not proven optimal. Owner acceptance of this new preview is pending; CHILD_UAT=NOT_RUN and TEACHER_UAT=NOT_RUN. PR #28 stays Draft, PR #21 remains BLOCKED_PRODUCTION_ACCEPTANCE and Issue #22 remains OPEN/unprobed. Local PASS is not GitHub CI PASS.

New evidence: final-main-raw-validation.json; historical-main-reviewed-lf.js; final-main-raw.js; chrome-final-raw-independent.json and screenshots; artifact-final-raw-independent.json. See independent-final-raw-evidence-index.json for hashes. Earlier INDEPENDENT_REVIEW.md and independent-evidence-index.json remain unchanged.
