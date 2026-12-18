# Feature PR validation

The pull request workflow targets main and checks out the event head with read-only
contents access. It uses the base commit's runner once present. The initial PR
bootstraps this runner from its head. Review workflow and policy edits separately
from product changes. Repository rules and Owner approval remain external.

The base supplies the core list, locked dependencies, cache and Pages checks.
Every root test from the base must still exist. Additional root *test.mjs files
are discovered automatically. The 667 core, 58 FEN and 736 expanded counts are
minimums. Register new browser suites explicitly in the reviewed base policy.
Failures, skips, missing checks and unsuccessful mutations block validation.
The two outstanding board input fixture errors still fail the expanded suite.

On Ubuntu use the versions, environment and install commands in
.github/workflows/feature-validation.yml. From the checkout set QA_EXPECTED_SHA
and QA_BASE_SHA to full Git commits and QA_OUTPUT to a new empty directory
outside the repo. Run `node tools/feature-ci/run.mjs prepare`, then
`xvfb-run -a node tools/feature-ci/run.mjs verify`. The latter requires the
locked Pages bundle, system Chrome and Playwright Firefox. Use a fresh directory
per attempt. Raw source, site and negative fixtures are temporary siblings.

The artifact contains the Git manifest, EOL listing, logs, per-step results,
Pages hashes, browser reports, screenshots and SHA256SUMS. Full Git history
supports the existing historical comparison. Pages runtime bytes must match
the tracked source, including lazy modules and workers. The allowed extra
documentation and theme paths are explicit. No AI service, release credentials,
deployment or automatic merge is involved.

Chrome uses the existing sandbox adapter. Firefox uses the standard graphics
preferences from PR #29 and touch at phone width without Chromium mobile
emulation. Both browsers run the same FEN assertions. Clipboard responses are
controlled. Actual devices, permissions and Owner acceptance remain separate.
