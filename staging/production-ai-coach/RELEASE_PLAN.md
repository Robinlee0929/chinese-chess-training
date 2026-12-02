# Owner-controlled release, disable and recovery plan

Current state: AI_COACH_ENABLED=false. This Draft PR prepares deployable modules; it does not authorize merge, Pages deployment or production activation. No runtime URL parameter enables the feature.

## Optional OFF-only integration release

Only after explicit Owner authorization: recheck exact PR/main versions, independent review and all gates; verify config=false and cache check; perform the separately authorized merge/release once. Verify Pages Workflow/Deployment SHA, raw Artifact manifest, cache, OFF no-UI/no-coach-Worker behavior and original play. This would publish dormant modules, not an enabled AI coach. The coach source being publicly downloadable is expected; test tools and staging must remain excluded.

## Explicit ON release

Obtain separate Owner approval identifying the exact candidate and the activation. Make a reviewed config change from false to true in a dedicated release change; run `node tools/bump-cache.mjs` then `--check`. Never use a query or browser-storage override. Freeze the final raw Git Blob tree, rerun affected OFF/ON, Worker, original-board, viewport and cache gates, and confirm a coherent complete Pages Artifact. Current expected package has 80 files / 76 runtime assets; any later scope change requires a reviewed manifest change.

After the separately authorized deployment, verify main/merge/workflow/deployment SHA agreement, cache URLs and actual Worker module loading under the GitHub Pages repository subpath. Verify explicit request, legal candidate, no autoplay, cancellation/stale replies, normal opponent and original board input. If required acceptance fails, stop and report; do not auto-deploy, retry merge or rollback. Child/teacher UAT and teaching efficacy cannot be inferred from these checks.

## Disable

Obtain Owner authorization, set the release configuration to false, rerun the cache generator and checks, and release the full reviewed OFF Artifact. On reload, the new main/config pair performs no coach import, UI attachment or coach Worker creation. Verify normal play and no public-parameter bypass. Do not edit only one hosted file or reuse an old cache token.

This is **not an immediate remote kill switch**. Already-open ON documents retain their imported configuration and code until reloaded/closed. A user can dismiss or leave the game to cancel that page's pending request. Communicate the need to reload when disabling; do not claim instantaneous revocation across existing tabs or browser caches.

## Recovery / rollback decision

No automatic rollback is permitted. Preserve the failed Workflow/Artifact/browser evidence and actual version, then ask Owner to approve a concrete recovery release. Prefer a reviewed coherent OFF build. If Owner instead approves an earlier known-good artifact, verify its complete file set, SHA, cache, rules/store compatibility and expected feature state before that explicit operation. This task performs none of these releases.

## Independent tracking

PR #21 keeps BLOCKED_PRODUCTION_ACCEPTANCE; Issue #22 stays OPEN with no HTTP retries. PR #30 and PR #28 remain Draft. The historical extra 96 PASS / 1 FAIL pointerSafety VM fixture should have a separate test-only maintenance issue: supply the real pointer-safety lifecycle and minimal event fixture, retain original assertions and add meaningful invalid/reused-click controls. Do not use empty stubs or reclassify the original suite as 97 PASS. This document proposes the issue; it does not create or close issues.
