# U3-01B-4H Hint UX Remediation Gate

Starting PR HEAD: `c7a390c75d8272defb52958dbb682c6c39821cda`; main Base: `bec21475f82a676e96e1487f0421f3101a7e78d1`.
Scope: same Draft PR #28, only `staging/thinking-coach-sandbox/`.

Owner has actually tried the interface and reported simpler operation but confusing hints. This is confirmed usability feedback, not an established rules/security defect. **OWNER_UAT=FEEDBACK_RECEIVED_NEEDS_HINT_RETEST; CHILD_UAT=NOT_RUN; TEACHER_UAT=NOT_RUN.** Technical tests do not establish child comprehension or teaching effectiveness.

## Result and contract

One hint entry opens one concrete reminder. More assistance appears only after **再提示一點**. **檢查剛剛這一步** appears only after that explicit progression and for an actual played node; a hidden early click is rejected. Reopening starts at the first reminder and clears old facts.
Current red/black side is displayed. Fixed wording separates thinking from the next board operation and avoids unverified attack/safety claims and unexplained 半回合／候選／變化成立 language.
The child result projects only accepted scalar facts: legality of the played node, check, capture and immediate recapture. Terminal facts retain limited scope. Counters/comparisons remain advanced-only. No new rule/search logic, AI/Worker, storage or source-history inference.

## Validation

| Suite | Result | Provenance |
|---|---|---|
| New hint wording / canonical projection Node | 30 PASS / 0 FAIL / 0 skipped | Executed before Chrome: 4 fixtures × 5 presentation stages, actual fixture legality/facts and strict projection boundaries |
| Existing child presentation Node | 9 PASS | Re-executed, unchanged cases |
| Child Chrome | 46 PASS, 27/27 effective controls | Final five-size run; retains original 26 positive scenarios and 16 controls; adds 20 scenarios and 11 controls |
| Guidance Node / Chrome | 29 / 30 PASS; 21/21 controls | Full run, then affected Chrome rerun after final one-line focus fix |
| Sandbox Model / Chrome | 16 / 32 PASS; 11/11 controls | Full run, then affected Chrome rerun after final one-line focus fix |
| Original Core | 42 PASS, including original 11 controls | Full run; source unchanged by focus fix |
| Existing 27 Node suites | 667 PASS / 0 FAIL / 0 skipped | Full run; source unchanged by focus fix |
| Browser Core Node / Chrome | 2 / 29 PASS; 14/14 controls; SHA-256 70-vector parity | Full run; source unchanged by focus fix |
| Generator / AST | PASS; 12 modules / 17 edges, no Node Runtime | Preserved scanner and exact-path fault controls |
| Actual Jekyll --safe | 74 Artifact files, all staging excluded | Local build only; no deployment |
| Runtime / Cache | 70 raw Git-byte/SHA-256 matches; `356f6af929` | No LF/CRLF normalization |

Chrome 158.0.8127.38, isolated synthetic contexts at 320×568, 375×812, 390×844, 844×390 and 1440×1000. Sets overlap and are not summed as independent coverage.
The full fixture/stage copy matrix tests presentation templates; it does not pretend terminal D can continue legal variations. D actually transitions to reflection after its canonical mate move.

The old child suite keeps all cases and behavioral assertions; only the authorized new wording expectation, explicit **再提示一點** setup and one unique injection anchor changed. New controls test premature check visibility, unplayed check availability, reopening state, hidden-click bypass, complex counters, incorrect side, inverted recapture fact, result/more/rejection focus and second-reminder answer leakage. Import/init failures do not count as detections.

## Historical failures retained

- First new Chrome run: existing unsolicited-check mutant anchor matched two locations after both hint actions focused the same paragraph. Narrowed to the exact dialog-opening action; original source/log retained. Not a product failure or effective detection.
- Second new Chrome run: new probe incorrectly assumed every post-candidate stage was defense. D correctly enters reflection after mate. Retained failure, verified actual core stages and corrected the D-specific copy oracle; no general assertion removed.
- Independent **H-R1/P2**: delayed old check plus new child request could return CHECK_PENDING and hide the focused busy paragraph, leaving BODY focused in an open dialog. Original exact source, screenshot and reproduction retained. One conditional restores focus to the visible reminder when no result arrives. Five-size retry workflow and a mutant removing this recovery prove the repair; no Session/ticket fence was weakened.
- Previous B4 loading P2, focus/reset races, R1–R7, Proxy protection, historical four BASELINE_FAIL (fixed in PR #23), CRLF/scanner, HTTP 503 and environment exceptions remain historical evidence.

## Build comparison rule

All 70 Runtime assets use raw Base Git bytes and SHA-256. LICENSE remains byte-identical. The generated `game-transfer/index.html` is compared to the approved prior Artifact with exactly one permitted Primer stylesheet URL `build_revision` replacement from main Base to the pinned PR source HEAD. All other bytes and generated CSS must match. This explicit template rule does not normalize line endings or hide content differences.

## Evidence and limits

External root: `C:/Users/Robin/AppData/Local/Temp/chess-pr28-hint-ux-20261130`.
Key records: `owner-feedback.json`, `copy-matrix-first.log`, `functional-gate.json`, `hint-chrome-v4/results.json`, `final-affected-regression.json`, `AST_GATE.json`, `artifact-gate.json`, `review/`, final source binding/protection and evidence hash index. Original B4 and preview evidence directories are retained unchanged.
See [copy/visual comparison](HINT_UX_DESIGN.md), [updated Owner script](CHILD_UAT_SCRIPT.md), and [independent review](HINT_INDEPENDENT_REVIEW.md).

Owner hint retest, actual children/teachers, real devices, screen readers/assistive technology, genuine BFCache, long-term performance and teaching outcomes remain unverified. Trusted realm assumptions are unchanged. Local PASS and NO_CHECKS_REPORTED are not GitHub CI PASS.
PR #21 remains BLOCKED_PRODUCTION_ACCEPTANCE; Issue #22 remains OPEN, with no HTTP retry. No merge/deployment/rollback/U3-01C.
