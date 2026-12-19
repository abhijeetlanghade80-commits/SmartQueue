# Security policy

SmartQueue is a pilot-stage project. Report suspected vulnerabilities privately through GitHub private vulnerability reporting if enabled, or contact the maintainer privately. Do not post exploit details, credentials or customer data in public issues.

Use isolated test environments, encrypted Worker secrets, synthetic data and restricted access. Live billing is not enabled by this repository. Rotate exposed credentials immediately; deleting a file does not remove it from Git history.

## Review status
A preliminary pattern check of worker.mjs, billing.mjs, billing-ledger.mjs, index.html, page.mjs and TEST-RESULTS.txt on 2026-12-19 found no matches for selected common credential patterns. This is not a comprehensive audit. Git history, all other files, authorization, dependency and runtime testing remain to be reviewed.
