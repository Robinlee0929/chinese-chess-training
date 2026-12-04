# C-2 Owner-controlled ON release, disable and recovery plan

Current authority: [C2_STATUS.md](C2_STATUS.md) and [C2_EVIDENCE_INDEX.json](C2_EVIDENCE_INDEX.json). This is the PR #32 genuine ON candidate plan, not an OFF-only release. No merge, Pages deployment, rollback or production activation is authorized. No runtime URL parameter enables the feature.

## Current states and completed OFF-only release

| State | Source | AI_COACH_ENABLED | Cache |
| --- | --- | --- | --- |
| Published Production / main | b59944ea833cac8b5889d82ed7f8e96764ab3fb2 | boolean false | 6a4ad6174a |
| PR #32 genuine ON runtime | 1752a449b33bffa04f24679efe2c6f9909fcf296 | boolean true | 6f3287c158 |
| Corrected-tool isolated OFF control | Candidate-derived test source, not a separate committed or deployed version | boolean false | 30d455397b |

PR #31 OFF-only integration was already merged and published at the Production SHA above. PR #32 is already true and uses a genuine ON Jekyll Artifact (80 files / 76 Runtime assets), not an OFF-response overlay. It remains Draft, unmerged and undeployed. Historical C-1 reports retain their original false configuration and results; they are not current C-2 status. Publicly downloadable coach source is expected; tools and staging must remain excluded.

GitHub Pages currently uses branch-based Jekyll from main:/ (build_type=legacy). Merging PR #32 to main may automatically build/deploy Pages and enable the coach. **Release HOLD is a process instruction, not a GitHub Pages deployment lock.** A documentation-only commit does not remove that risk. Do not merge first assuming activation can be approved later.

## Explicit ON release

Complete the documentation consistency review and bind the final PR HEAD to unchanged Runtime and original test executions. Obtain the three Owner experience confirmations in OWNER_UAT.md; until actually answered, OWNER_C2_HUMAN_UAT=PENDING, CHILD_UAT=NOT_RUN and TEACHER_UAT=NOT_RUN. Then obtain separate Owner approval identifying the exact final HEAD, expected main, true flag, Cache, merge and possible automatic Pages deployment/activation. This documentation task grants none of these actions.

Immediately before any separately authorized release, reread PR/main, mergeability, source OIDs/hashes, necessary Gates and risks. If main or Runtime changes, stop inherited conclusions and plan affected verification. PR29 QA cannot be copied into this Gate. Never use a query or browser-storage override. Freeze the coherent final source/Worker/Cache manifest and confirm complete repository-subpath dependencies. Current expected package has 80 files / 76 Runtime assets; any scope difference needs review. A new commit's Jekyll build may change the non-Runtime Primer build_revision metadata: compare it explicitly, do not relabel an old Artifact or normalize bytes. Documentation-only changes do not mean product tests or Jekyll build ran again.

After the separately authorized deployment, verify main/merge/workflow/deployment SHA agreement, cache URLs and actual Worker module loading under the GitHub Pages repository subpath. Verify explicit request, legal candidate, no autoplay, cancellation/stale replies, normal opponent and original board input. If required acceptance fails, stop and report; do not auto-deploy, retry merge or rollback. Child/teacher UAT and teaching efficacy cannot be inferred from these checks.

## Disable

Obtain Owner authorization, set the release configuration to false, rerun the cache generator and checks, and release the full reviewed OFF Artifact. On reload, the new main/config pair performs no coach import, UI attachment or coach Worker creation. Verify normal play and no public-parameter bypass. Do not edit only one hosted file or reuse an old cache token.

The current false / 30d455397b control is test-only, not a published recovery or authorization to deploy. A future OFF candidate must be built completely from its own reviewed source with the corrected generator and readonly --check; its Cache cannot be assumed to equal 30d455397b or historical Production 6a4ad6174a. Verify no storage-flag bypass as well as normal play. Any approved automatic Pages deployment must not be manually repeated.

This is **not an immediate remote kill switch**. Already-open ON documents retain their imported configuration and code until reloaded/closed. A user can dismiss or leave the game to cancel that page's pending request. Communicate the need to reload when disabling; do not claim instantaneous revocation across existing tabs or browser caches.

## Recovery / rollback decision

No automatic rollback is permitted. Preserve the failed Workflow/Artifact/browser evidence and actual version, then ask Owner to approve a concrete recovery release. Prefer a reviewed coherent OFF build. If Owner instead approves an earlier known-good artifact, verify its complete file set, SHA, cache, rules/store compatibility and expected feature state before that explicit operation. This task performs none of these releases.

Preserve initialization timeouts, Chrome probe misclick, Cache/Jekyll/CRLF/environment exceptions and Issue22 HTTP503. ERR_NO_BUFFER_SPACE remains RESOURCE_DIAGNOSIS=RECOVERED_CAUSE_UNCONFIRMED. Existing local Chrome no-sandbox/SwiftShader/BFCache limitations do not prove production-security, real-device or long-term stability. Finite search is not a best-move or forced-win proof. Every enable, disable or recovery needs SHA and complete Artifact evidence; no safety-setting change is authorized.

## Independent tracking

PR #21 keeps BLOCKED_PRODUCTION_ACCEPTANCE; Issue #22 stays OPEN with no HTTP retries. PR #30 and PR #28 remain Draft. The historical extra 96 PASS / 1 FAIL pointerSafety VM fixture should have a separate test-only maintenance issue: supply the real pointer-safety lifecycle and minimal event fixture, retain original assertions and add meaningful invalid/reused-click controls. Do not use empty stubs or reclassify the original suite as 97 PASS. This document proposes the issue; it does not create or close issues.

PR29 remains Draft and untouched. Its 26/26 and 1611/1611 results belong only to its own SHA; the old QA first expired at 2026-12-03 14:28:28 Asia/Taipei and is not C-2 evidence. Local PASS and NO_CHECKS_REPORTED are not GitHub CI PASS.

```text
MERGE_AUTHORIZED=NO
DEPLOY_AUTHORIZED=NO
PRODUCTION_ENABLE_AUTHORIZED=NO
```
