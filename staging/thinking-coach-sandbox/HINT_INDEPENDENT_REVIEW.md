# PR #28 U3-01B-4H Independent Hint UX Review

Reviewer: independent sub-agent /root/u301b4_independent_review.
Starting commit: c7a390c75d8272defb52958dbb682c6c39821cda.
Source binding: review-source-manifest.json, six implementation/test files, 2026-11-30T09:27:10.310Z. All reviewed bytes equal those served by the independent frozen-source Chrome run.

## Result

INDEPENDENT_REVIEW=PASS for the recorded frozen source. NEW_UNRESOLVED_P1_P2=0.
One new focus regression was independently reproduced, fixed and retested. The original Owner complaint was hint usability, not an established chess-rule or security defect. That distinction remains intact.
Final Git commit binding and complete final regression/artifact evidence reconciliation are still required before packaging. This review does not authorize merge/deployment and is not human-UAT or educational-effectiveness approval.

## Finding H-R1 / P2 — rejected check loses modal focus

With a synthetic 3-second delay at the real asynchronous model-check boundary: play the B candidate, start an advanced check, switch to child mode, open hints, request more, then request a new check. The existing model correctly rejects the overlapping request with CHECK_PENDING. Before the repair, the new renderer hid the focused waiting-status element but restored no focus. Chrome reported activeElement=BODY, document.hasFocus=true, child-help.open=true and focusInsideDialog=false. No facts leaked and the board remained unchanged. This was a page-focus regression, not a native Chrome-toolbar Tab transition.

Original evidence is retained in pending-rejection-focus.json, its script and screenshot; it is not relabeled PASS. The minimal repair focuses the visible reminder when waiting ends without facts. The renderer continues using the established generation/ticket fences; no model/core or rule change was needed.

Independent retest used a frozen-byte server and a 1.5-second asynchronous delay. The rejected request retained focus inside the dialog, later completion did not steal focus or publish stale facts, retry succeeded, and close/rapid reopen restored the first reminder without stale output. The primary five-size rejected-check workflows and mutation removing this recovery also pass; total child suite now reports 46 positives / 27 effective controls, including the prior 26 / 16 and new hint scenarios. These totals overlap prior suites and are not additional independent coverage counts.

## Independently executed checks

- final-node.log: 39 PASS / 0 FAIL / 0 skipped, comprising existing child presentation 9 and new hint copy/projection 30. The four-fixture/five-stage copy matrix is a presentation-state matrix, not proof that every fixture can reach every terminal stage.
- final-focused-hints.json: six focused workflows. Five real Chrome contexts at 320x568, 375x812, 390x844, 844x390 and 1440x1000 independently exercised progressive consent; Tab/Enter/Esc focus; a red move and subsequent black recapture; exact canonical check/capture facts; current opponent-side recapture labels; unchanged board during checks; empty hidden facts before consent/after closure; and no localStorage/IndexedDB/Worker calls.
- The sixth workflow exercised delayed overlapping-check rejection, valid modal focus, stale completion, successful retry and rapid close/reopen. All six passed without page errors.
- Expected check/capture/recapture facts came from an independent instance of the unchanged model on the same synthetic played route, not from the new childFactLines implementation.
- Visual inspection of 320x568 first-reminder and checked-result screenshots confirmed a single reminder, progressive action, short factual list, visible return control and focus indicator. This is an automated technical inspection; the Owner must retest whether the new wording is understandable.

## Source and contract review

The new hint functions take only narrow presentation inputs. Wording is deterministic, side-aware and does not infer threats, chess strength or meaning from free text. The next action is separate from the thinking reminder. No move, coordinate, solution, ranking or full defense line is generated.

Checking is hidden until both a played node and the explicit second reminder are present. The click handler checks the same conditions, so a synthetic click on a hidden control cannot bypass progress. Facts render only while the dialog is open and consent is current. CANONICAL_FACT data comes from an accepted model.check result; the projection does not recompute rules or read response lists, comparisons, coverage counts or unproven/search evidence. Immediate recapture wording is explicitly limited to the next move and is not a safety/best-move judgment. Terminal wording remains limited to the current board.

Session/branch/node/revision/ticket behavior, JSON-only Browser Core, model and guidance-model are unchanged. Mode/close/reset fences remain in place. The new hint progression changes local presentation only, without writing notes or changing a route. Rendering uses textContent. Pending, accepted and rejected checks now preserve an appropriate focus target without adding ordinary Tab stops.

The previous 26 child workflows and 16 controls remain. Adaptations add the required second-reminder click before checking, update the removed first-level-button injection anchor, and replace one intentionally obsolete complex-wording expectation with the Owner-approved simpler wording. Original semantic assertions on legal alternatives, branch retention, storage, no early facts, reset and old-result rejection remain. New controls still require successful module initialization/import and fail behavioral assertions rather than counting initialization errors.

## Boundaries and limitations

This reviewer changed no repository file, commit, PR, deployment or external service state. Original U3-01B-4 reports remain untouched. Evidence is confined to this external review directory.

Owner feedback has been received, but hint UX has not yet been accepted by the Owner after this revision. CHILD_UAT=NOT_RUN; TEACHER_UAT=NOT_RUN. No claim of child independence or educational effectiveness is made. Real devices, screen readers/assistive technology, genuine BFCache, long-term performance and educational outcomes remain untested. The trusted same-origin JavaScript assumption remains.

Historical baseline failures, HTTP 503, Proxy/focus/reset findings and environment/probe/packaging exceptions remain historical records. PR #21 remains BLOCKED_PRODUCTION_ACCEPTANCE; Issue #22 remains independent and no HTTP retry was performed. Local PASS is not GitHub CI PASS.
