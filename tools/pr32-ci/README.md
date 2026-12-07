# PR #32 validation only

This workflow tests the exact PR head, not GitHub's synthetic merge commit.
It has `contents: read`, no production secrets, no deployment job or Pages
permission, and only accepts the same-repository PR #32 branch. A successful
run is evidence for its recorded SHA only. It does not authorize release.

The runner exports raw Git blobs (no line-ending conversion), checks the frozen
76 Runtime hashes, runs the original 667 Node baseline, 28 coach and 16 Cache
tests, 13 coach mutants, and validates read-only Cache checks. It builds real
ON and derived OFF sources with locked github-pages 232. Both artifacts must
contain the approved 80 paths and their 76 Runtime files must exactly match
their source bytes. The derived OFF is evidence, not a published release.

Existing Chrome suites run serially without changing assertions or timeouts:
coach 34 / 7 mutants, viewport 14 / 8 mutants (including native intersections),
OFF/ON 11 / 5 mutants. Their `PLAYWRIGHT_MODULE` override uses normal Chrome
sandboxing and explicit minimal launch arguments; it does not enable unsafe
SwiftShader, bypass GPU blocking, or disable browser security. Unsupported
Hosted graphics or a launch failure fails the Gate; it is never skipped.

Tests overlap. Counts must not be added as independent coverage. Historical
Worker 9/9 and A–F evidence remain separately bound to the unchanged Runtime;
adding this workflow does not itself rerun them. PR #29's framework/results
are not inherited. Only its reviewed github-pages dependency lock is reused.

No pointerSafety fixture repair or product change is integrated by this CI.
