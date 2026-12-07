# C-2 Owner-controlled ON release, disable and recovery plan

Current authority: [C2_STATUS.md](C2_STATUS.md) and [C2_EVIDENCE_INDEX.json](C2_EVIDENCE_INDEX.json). This is the PR #32 genuine ON candidate plan, not an OFF-only release. No merge, Pages deployment, rollback or production activation is authorized. No runtime URL parameter enables the feature.

## Current states and completed OFF-only release

| State | Source | AI_COACH_ENABLED | Cache |
| --- | --- | --- | --- |
| Published Production / main | b59944ea833cac8b5889d82ed7f8e96764ab3fb2 | boolean false | 6a4ad6174a |
| PR #32 genuine ON runtime | 1752a449b33bffa04f24679efe2c6f9909fcf296 | boolean true | 6f3287c158 |
| Corrected-tool isolated OFF control | Local OFF commit fd07db3b1380eda4acc3a4a0b6900cd706f8129e; unpushed and unpublished | boolean false | 30d455397b |

PR #31 OFF-only integration was already merged and published at the Production SHA above. PR #32 is already true and uses a genuine ON Jekyll Artifact (80 files / 76 Runtime assets), not an OFF-response overlay. It remains Draft, unmerged and undeployed. Historical C-1 reports retain their original false configuration and results; they are not current C-2 status. Publicly downloadable coach source is expected; tools and staging must remain excluded.

GitHub Pages currently uses branch-based Jekyll from main:/ (build_type=legacy). Merging PR #32 to main may automatically build/deploy Pages and enable the coach. **Release HOLD is a process instruction, not a GitHub Pages deployment lock.** A documentation-only commit does not remove that risk. Do not merge first assuming activation can be approved later.

## Explicit ON release

Complete the documentation consistency review and bind the final PR HEAD to unchanged Runtime and original test executions. The Owner reported all three experience confirmations on 2026-12-04: OWNER_C2_HUMAN_UAT=PASS_OWNER_REPORTED. This is not independent verification; CHILD_UAT=NOT_RUN and TEACHER_UAT=NOT_RUN. Then obtain separate Owner approval identifying the exact final HEAD, expected main, true flag, Cache, merge and possible automatic Pages deployment/activation. This documentation task grants none of these actions.

Immediately before any separately authorized release, reread PR/main, mergeability, source OIDs/hashes, necessary Gates and risks. If main or Runtime changes, stop inherited conclusions and plan affected verification. PR29 QA cannot be copied into this Gate. Never use a query or browser-storage override. Freeze the coherent final source/Worker/Cache manifest and confirm complete repository-subpath dependencies. Current expected package has 80 files / 76 Runtime assets; any scope difference needs review. A new commit's Jekyll build may change the non-Runtime Primer build_revision metadata: compare it explicitly, do not relabel an old Artifact or normalize bytes. Documentation-only changes do not mean product tests or Jekyll build ran again.

After the separately authorized deployment, verify main/merge/workflow/deployment SHA agreement, cache URLs and actual Worker module loading under the GitHub Pages repository subpath. Verify explicit request, legal candidate, no autoplay, cancellation/stale replies, normal opponent and original board input. If required acceptance fails, stop and report; do not auto-deploy, retry merge or rollback. Child/teacher UAT and teaching efficacy cannot be inferred from these checks.

## Disable

Obtain Owner authorization, set the release configuration to false, rerun the cache generator and checks, and release the full reviewed OFF Artifact. On reload, the new main/config pair performs no coach import, UI attachment or coach Worker creation. Verify normal play and no public-parameter bypass. Do not edit only one hosted file or reuse an old cache token.

The false / 30d455397b OFF candidate is now independently committed at fd07db3b1380eda4acc3a4a0b6900cd706f8129e on local codex/pr32-off-recovery. It is tested but unpushed and unpublished, with no authorization to deploy. A future OFF candidate must be built completely from its own reviewed source with the corrected generator and readonly --check; its Cache cannot be assumed to equal 30d455397b or historical Production 6a4ad6174a. Verify no storage-flag bypass as well as normal play. Any approved automatic Pages deployment must not be manually repeated.

This is **not an immediate remote kill switch**. Already-open ON documents retain their imported configuration and code until reloaded/closed. A user can dismiss or leave the game to cancel that page's pending request. Communicate the need to reload when disabling; do not claim instantaneous revocation across existing tabs or browser caches.

## Recovery / rollback decision

No automatic rollback is permitted. Preserve the failed Workflow/Artifact/browser evidence and actual version, then ask Owner to approve a concrete recovery release. Prefer a reviewed coherent OFF build. If Owner instead approves an earlier known-good artifact, verify its complete file set, SHA, cache, rules/store compatibility and expected feature state before that explicit operation. This task performs none of these releases.

Preserve initialization timeouts, Chrome probe misclick, Cache/Jekyll/CRLF/environment exceptions and Issue22 HTTP503. ERR_NO_BUFFER_SPACE remains RESOURCE_DIAGNOSIS=RECOVERED_CAUSE_UNCONFIRMED. Existing local Chrome no-sandbox/SwiftShader/BFCache limitations do not prove production-security, real-device or long-term stability. Finite search is not a best-move or forced-win proof. Every enable, disable or recovery needs SHA and complete Artifact evidence; no safety-setting change is authorized.

## Independent tracking

PR #21 keeps BLOCKED_PRODUCTION_ACCEPTANCE; Issue #22 stays OPEN with no HTTP retries. PR #30 and PR #28 remain Draft. The historical extra 96 PASS / 1 FAIL remains unchanged. Local test-only branch codex/pr32-pointer-safety-fixture at 7e2123d694f7f46fd1849b2336b90259903e0c03 supplies the real lifecycle, preserves the seven original callbacks, and adds three tests plus two initialized behavioral negative controls. Its targeted 10 + pointer 37 and baseline 667 passed in separate executions. It is not integrated into PR32 or pushed; these overlapping results do not turn historical 96/1 or external 9 PASS into 97 PASS. A separate maintenance issue/integration can be proposed; none is created here.

PR29 remains Draft and untouched. Its 26/26 and 1611/1611 results belong only to its own SHA; the old QA first expired at 2026-12-03 14:28:28 Asia/Taipei and is not C-2 evidence. Local PASS and NO_CHECKS_REPORTED are not GitHub CI PASS.

```text
MERGE_AUTHORIZED=NO
DEPLOY_AUTHORIZED=NO
PRODUCTION_ENABLE_AUTHORIZED=NO
```

## Durable recovery material and current CI

The non-Temp Owner-local evidence directory is `C:/Users/Robin/.codex/visualizations/2026/11/20/01a1f7cf-acae-7db2-b05e-faff05428688/pr32-final-evidence-sync-20261207`. It preserves the original risk evidence unchanged, full OFF source/manifest, 80-file OFF_ARTIFACT.tar, and a self-contained RECOVERY_FULL.bundle including the formerly required parent commit. See OFF_PRESERVATION.md and PRESERVATION_MANIFEST.json. This is not an off-device backup. The old off/build.sh remains a historical execution record with Temp/worktree/gem paths, not a portable restore command. Use the documented isolated restore and locked build prerequisites; future publication still requires contemporary source review, full Gate and explicit Owner authorization.

Prior real Hosted Run [47316991179](https://github.com/Robinlee0929/chinese-chess-training/actions/runs/47316991179) succeeded at f1de815fbc9ac10b6f044db65cb45cf58a9993a5. A new documentation HEAD must obtain its own full Hosted validate success before readiness. The unchanged workflow has contents:read, no production secrets or deployment job; this does not lock main Pages deployment. Worker 9/9, A～F and resource diagnostics remain preserved executions, not new Hosted coverage.
