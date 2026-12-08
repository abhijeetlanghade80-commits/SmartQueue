# Private pilot acceptance test (Android)

Current verified configuration: V20 uploaded, 100% staging traffic, PILOT_ENABLED=true, ADMIN_PASSWORD secret exists, existing QUEUE binding preserved. Cloudflare Access owner-only policy on exact hostname; preview routes disabled at activation. Root anonymous challenge verified. Authenticated browser workflow requires the authorized owner to sign in. Do not share passwords or OTPs.

1. Open https://smartqueue-staging.cinesasta.workers.dev in Chrome. Sign in to Access with the authorized Cloudflare account. Then choose Super Admin and enter the previously configured ADMIN_PASSWORD. Confirm business approval summary loads. If not, send a screenshot of the error without credentials.
2. In the same authorized browser register a clearly named synthetic pilot business (e.g. QA Test Salon) with a unique local test username and password. Use fake service/price details, no real personal data. Log in as owner. Confirm business is pending approval.
3. Switch to Super Admin and refresh. Approve the synthetic business. Return to owner/customer pages. Confirm the queue is open. Create a synthetic customer token. Confirm token number, waiting status and price.
4. In owner dashboard call next. Confirm customer token becomes serving and correct counter appears. Complete service; verify completed status and admin aggregate metrics after refresh.
5. Pause queue; confirm joining disabled. Suspend synthetic business and verify new joins rejected. Leave synthetic business suspended after test; no destructive data cleanup without review.
6. Reload after signing out of Cloudflare or after Access session expiry; ensure Access sign-in required before access. If another account is available, confirm non-allowlisted login is denied. Never broaden policy to everyone or protect all Workers.
7. Report pass/fail for each step; only after authenticated tests and security checks should additional real testers be allowlisted. Keep public launch off.

No real money, email delivery, WhatsApp or background push is involved in this test. A successful health check is not a substitute for these tests.
