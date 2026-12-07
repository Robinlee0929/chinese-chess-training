# U3-01B-4 Child-Friendly Thinking Sandbox

Current remediation: **U3-01B-4H2**. Owner hint UX gate remains **NOT_PASS** pending a new human retest.
See [explicit next actions and voluntary move references](MOVE_GUIDANCE_DESIGN.md),
[current tests](MOVE_GUIDANCE_TEST_REPORT.md) and [Owner retest script](MOVE_GUIDANCE_UAT.md).
References are independently authored for exact synthetic sources/history and revalidated by the unchanged Core.
They are shown only after a separate explicit request, never called best moves and never played automatically.
The H report below is retained historical evidence, not a claim that the Owner approved that version.

Current base: `bec21475f82a676e96e1487f0421f3101a7e78d1`.
U3-01B-4H follows actual Owner feedback: operation is simpler, but hints need clearer next steps.
Child hints now reveal one reminder, then **再提示一點**, then **檢查剛剛這一步** only for a played node.
The child result shows four limited facts; advanced counters and comparisons stay in teacher mode.
See [hint wording and behavior changes](HINT_UX_DESIGN.md). Owner hint retest is pending;
child/teacher UAT remains NOT_RUN.
Default **簡易練習** presents 看一看 → 走一步 → 想對手. No text is required;
the student plays both sides, asks for hints, and may reflect aloud. **更多玩法**
retains alternate candidates, visited routes and reset. **進階／老師** restores
the complete five-stage guidance below, including drafts, forecasts and challenge settings.
Changing interface preserves the same exercise and notes and invalidates pending checks.
Reload, confirmed reset and fixture changes clear in-memory records.

Narrow screens keep 44px board intersections with local horizontal panning and
往左看／往右看 controls. Keyboard focus scrolls the selected intersection into view.
This is a technical prototype: child/teacher UAT and teaching effectiveness are **not validated**.

See [design and visual comparison](CHILD_DESIGN.md), [technical evidence](CHILD_TEST_REPORT.md),
[independent review](CHILD_INDEPENDENT_REVIEW.md), and [human UAT script](CHILD_UAT_SCRIPT.md).

## Retained advanced guidance contract

Base: `67ed4f5ece5f1c9a47bfd38b5507a41afd560875`.
This standalone staging interface is excluded by the existing Jekyll configuration.
It has no production entrypoint, persistence, AI Worker, cloud or LLM integration.

Serve the repository root with a loopback HTTP server and open
`/staging/thinking-coach-sandbox/`. Modern Chrome on localhost or HTTPS is required.
Do not use `file://` or publish the repository through a server that ignores Jekyll exclusions.

The child first observes, then proposes a move, plays the opponent's defense,
continues a variation and reflects. Nothing moves automatically. There is no
best-move ranking, candidate-match score or penalty for a legal sacrifice.
The existing `teaching()` questions remain. An independent deterministic teaching
adapter adds three hint levels without interpreting or grading free text.

## Interaction and access

- A/B/C/D are the unchanged synthetic source positions from U3-01A. The runtime
  `positions.json` contains only IDs and source boards/history, never test answers.
- Select a piece and destination by mouse, simulated touch or Enter/Space.
  The 90 intersections have one roving Tab stop; arrows and Home/End move focus.
  Escape cancels selection or dismisses explicitly requested facts.
- Up to eight candidates can coexist (the existing core limit). Returning to the
  original board keeps candidates. Undo and revisiting nodes retain all explored
  children. The child may follow a different defense from any visited node.
- Candidate buttons restore each branch's cursor. The route disclosure contains
  only moves the child actually entered. No unplayed defense is in hidden markup.
- Reset asks for confirmation. Escape preserves the exercise and returns focus.
  A fixture switch starts a separate session and clears this exercise's notes.
- Notes remain in memory. Reload, reset and fixture switching clear them.

## Boundary and rendering

`app.mjs` owns DOM, focus and selection. `guidance-model.mjs` owns memory-only
contextual notes and submitted predictions; `teaching-adapter.mjs` selects fixed
questions from validated context flags. `model.mjs` remains an unchanged narrow
view adapter around the unchanged PR #25 JSON-only browser core. It does not
implement chess rules and never exposes a core/session object to the renderer.
All public model commands and results are primitive JSON text. Commands are
fenced by a unique instance key and a monotonic view version, in addition to
the core's own source/session/branch/node/revision and one-shot ticket checks.

The model reads diagnostic snapshots privately to project the current board and
the child's visited nodes. It does not pass through legal move lists, coverage,
source fingerprints, search evidence, rankings or future paths. The renderer
uses `textContent` and explicit elements; free text never becomes HTML.

Played-position facts exist only after the child presses **檢查這一步**. The model requests a core
verification ticket, enumerates immediate replies privately, yields once, checks
the view generation and settles the original ticket. A reset, switch, navigation,
disposal or newer verification cannot apply an old result. The application also
checks the owner before painting an awaited response.

The accepted result is reduced to an explicit scalar allowlist: check/capture,
immediate reply and explored counts, terminal scope and recapture status. During
reflection it may compare counts for the child's existing candidates, always
marked unproved in quality. No reply coordinates or answer sequence are rendered,
even on request. Every state-changing operation clears disclosed facts; hidden
fact DOM is emptied. The history limitations remain visible after checking.

The child can mark a predicted response without moving the board. Level three
checks only that submitted move, its check/capture facts and immediate recapture
existence in a private replay preserving the declared source history. It returns
no reply coordinates. A matching prediction does not prove a full line or best move.
Reasons, forecasts and revisions are bound to session, epoch, candidate, node and
stage. Reflection lists only child-authored text and actually explored nodes.
The default optional challenge is two candidates and three plies; it can be changed
without assigning ability from age. See GUIDANCE_DESIGN.md for limits and contracts.

Security assumes a trusted JavaScript realm, as in PR #25. This is not protection
against hostile same-origin scripts or replaced browser intrinsics. Browser JSON
input restrictions deliberately differ from the original Node object API; no
equivalent browser Proxy detector is claimed. No core or formal product file changed.

## Verification

```text
node --test staging/thinking-coach-sandbox/model-test.mjs
node staging/thinking-coach-sandbox/browser-test.mjs ABSOLUTE_NEW_EXTERNAL_OUTPUT
node --test staging/thinking-coach-sandbox/guidance-test.mjs
node staging/thinking-coach-sandbox/guidance-browser-test.mjs ABSOLUTE_NEW_EXTERNAL_OUTPUT
```

Set `PLAYWRIGHT_MODULE` to an existing Playwright `index.mjs` if needed. The runner
uses full `channel: 'chrome'`, separate contexts, synthetic data, loopback-only
networking and storage/Worker guards. It checks 320×568, 375×812, 390×844,
844×390 and 1440×1000. Screenshots, HTTP request records and failures remain outside
the worktree. Mutations exist only in server memory. Initialization and module
loading occur outside negative-control catches and cannot count as detection.

Original 42 core tests (including 11 negatives), 667 baseline tests and PR #25's
29 Chrome checks/14 negatives remain separate sets. Model and UI checks overlap;
they are not added into a new independent-case total. See GUIDANCE_TEST_REPORT.md
for this change. TEST_REPORT.md and INDEPENDENT_REVIEW.md remain the historical
U3-01B-1 reports; they do not claim to review the new adapter.

No local result is GitHub CI PASS. Real devices, screen readers, human UAT, real
BFCache restoration, long-term heap/performance and learning outcomes remain
untested. The interface is not integrated into the production chessboard.
PR #21 stays BLOCKED_PRODUCTION_ACCEPTANCE and Issue #22 stays OPEN and unprobed.
This work does not authorize merge, deployment or U3-01C.
