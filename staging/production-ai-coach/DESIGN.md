# U3-01C-2 — original 3D coach ON candidate design

Current authority: [C2_STATUS.md](C2_STATUS.md) and [C2_EVIDENCE_INDEX.json](C2_EVIDENCE_INDEX.json). PR #32 is a genuine ON candidate, not the former C-1 synthetic ON preview. This documentation change does not modify the product or authorize a release.

| State | Source | AI_COACH_ENABLED | Cache |
| --- | --- | --- | --- |
| Published Production / main | b59944ea833cac8b5889d82ed7f8e96764ab3fb2 (PR #31 OFF-only release) | boolean false | 6a4ad6174a |
| PR #32 ON runtime | 1752a449b33bffa04f24679efe2c6f9909fcf296 | boolean true | 6f3287c158 |
| Corrected-tool isolated OFF control | Local OFF commit fd07db3b1380eda4acc3a4a0b6900cd706f8129e; not pushed or published | boolean false | 30d455397b |

The genuine ON and derived OFF Jekyll artifacts each contain 80 files / 76 Runtime assets. The ON candidate is unmerged, undeployed and not enabled in Production. Documentation-only commits are bound to unchanged Runtime through the C-2 index and external closeout; they do not relabel old tests as newly executed.

Historical lineage: C-1 Base bec21475f82a676e96e1487f0421f3101a7e78d1; PR #30 prototype dcfec9da5c8940241945bebcfbfaf20229e72f85. PR #30, #28 and #29 remain Draft. The original C-1 reports retain their historical source and conclusions.

## Scope and module mapping

The existing Three.js board, world coordinates, original Session, legal-move authority and normal AI opponent remain. No PR #28 2D sandbox is imported.

| PR #30 staging module | Deployable root module |
|---|---|
| contract.mjs | ai-coach-contract.js |
| controller.mjs | ai-coach-controller.js |
| coach-worker.mjs | ai-coach-worker.js |
| preview.mjs | ai-coach-ui.js |
| framing.mjs | ai-coach-framing.js |
| loopback/query opt-in | ai-coach-config.js: release-controlled boolean; true in C-2 candidate, false in published main |

All production modules use .js because existing Jekyll excludes all .mjs and staging. Tests and reports stay under this excluded directory. No exclude setting is relaxed.

The configuration is a release-controlled ES module, not a remote service or user preference. Main loads it asynchronously after existing board initialization; only strict boolean true imports the optional UI. Missing, malformed, wrong-type or unavailable configuration keeps the feature off and the original board usable. UI checks the same flag before attaching; Worker checks before processing any request. There is no URL, localStorage, sessionStorage, cookie or window-global override. This operational switch is not a security boundary against malicious same-origin JavaScript.

OFF imports only the tiny configuration module: no coach UI, reference, framing change or coach Worker. Normal opponent Worker behavior is unchanged. ON still requires an explicit click on “AI 幫我想一步”; it never submits a game move. The child can ignore the reference. Esc, dismiss, move, undo, source/mode/color/new-game changes and page lifecycle invalidate pending results and markers.

## Preserved evidence and isolation contract

The trusted live adapter captures the actual Session identity, history, turn, modeRevision and revision. Strict primitive-JSON wire inputs, size/depth/history bounds, canonical timeline replay, Session reference identity, source serialization, generation, one-use ticket and settled-response checks are retained from PR #30. Search uses a separate Worker and the existing review-v1 engine; it never interrupts the normal opponent Worker. Deadline, invalid replies and search errors return a clear failure without inventing a fallback move.

The returned move is revalidated through legalMoves and game-analysis. Only canonical legality/check/capture/immediate-legal-recapture facts are displayed. ENGINE_SEARCH_EVIDENCE explicitly sets bestProven=false; neither score nor first-ranked search result is a tactical explanation or proof. Session-root history is not fabricated as complete pre-root history. The coach does not write localStorage, IndexedDB or saved records. Original view preferences and normal game persistence still follow existing behavior.

## Board and interaction

PR #30's sidebar/bounded mobile panel, full-board safe rectangle, off-axis projection plus inverse matrix, preset reference distance, explicit Fit and focus restoration are retained. Automatic resize changes projection without resetting a manually chosen camera position. Explicit “顯示整盤” cancels camera motion and restores the current preset's safe distance while retaining direction/target/lock. Blue/gold rings use original coordinates, have no raycast interception and never move pieces.

Root main.js adds only optional adapter hooks, a guarded asynchronous loader and ON-only read-only diagnostics (`__chess.aiCoach`). No new storage schema, rules or opponent-search algorithm. The existing global content-hash cache tool changes import query tokens throughout the runtime; those files are byte-compared after replacing only the new version token with the Base token, without newline normalization.

## Cache and failure behavior

All six modules are root .js files in the cache cohort. The C-2R correction to tools/bump-cache.mjs uses syntax-aware dependency handling and manages the former named piece-glyph-orientation token as well as hexadecimal tokens. Index, main, dynamic imports, Worker URLs and Worker imports receive the same version. Old managed tokens are excluded from the version hash; readonly --check rejects inconsistent managed URLs. EOL canonicalization is only for version computation; Artifact acceptance compares original Git Blob buffers, not normalized text. Changing the flag also changes the version. This documentation remediation does not edit the generator, use its write mode, change Cache or rewrite CSS/rules/AI code.

The initial integration used a static main import for config. Injected 404 and missing export prevented all board initialization (P2). Original source-v1, screenshots and failure JSON are retained externally. The final dynamic loader fixes this; tests require actual normal player/opponent moves and preservation of an already played Session after a delayed config failure. A mutant that resets the Session in the failure handler must be detected by a behavior assertion.

## Limits

Finite search is not optimality or a full variation proof. Existing pinned Three.js CDN imports remain external and unchanged. Chrome tests use isolated synthetic data and simulated touch, not real-device or screen-reader validation. OWNER_C2_HUMAN_UAT=PASS_OWNER_REPORTED (Owner report dated 2026-12-04; not independent or educational validation); CHILD_UAT=NOT_RUN; TEACHER_UAT=NOT_RUN. Teaching effectiveness, other browsers, full keyboard board operation, true BFCache and long-term performance remain untested. RESOURCE_DIAGNOSIS=RECOVERED_CAUSE_UNCONFIRMED; historical ERR_NO_BUFFER_SPACE is not a proven permanent fix. Static release changes require reload; there is no live remote kill switch. Merging this true candidate to Pages source main may activate it automatically; Release HOLD is not a deployment lock. See [RELEASE_PLAN.md](RELEASE_PLAN.md).

2026-12-07 evidence synchronization changes only current documentation. No runtime, tests, Cache or workflow change. Source/CI/protection binding and durable recovery material are indexed by C2_STATUS.md and C2_EVIDENCE_INDEX.json.
