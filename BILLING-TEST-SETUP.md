# SmartQueue billing foundation — test only

This release candidate contains `billing.mjs` and nine tests with mock provider responses. The deployed V20 Worker does not import the adapter. No payment links have been created with real Razorpay APIs. Existing manual subscription assignment remains unchanged.

## Test configuration (future integration)
- Use a SmartQueue-specific Razorpay test account/credentials. Do not reuse CineSasta keys.
- Configure `RAZORPAY_TEST_KEY_ID` and `RAZORPAY_TEST_KEY_SECRET` as encrypted secrets only in an isolated test environment. No credentials in chat or GitHub.
- `BILLING_TEST_ENABLED=true` is required by the adapter. No live keys accepted.
- Verify provider response fields against actual test-mode API before any live integration. The adapter deliberately requires a matching order ID and a single captured, unrefunded payment.

## Before connecting billing to the website
1. Add owner-authenticated intent creation, storage and server-side price lookup. Atomically persist a unique reference before contacting provider. Implement concurrent-request lease and resolve ambiguous create outcomes by provider reference; never blindly retry creation.
2. Connect persisted link IDs to the authenticated business; authorize read/verify; never accept client-supplied payment proof. Use provider API outside the serialized queue lock, then recheck state inside an atomic commit.
3. Add the payment link UI and explicit test-only wording. Test the real provider responses with test keys. Test payment verification, expired links, refunds, retries and reconciliation.
4. Add a separate live ledger and a verified, idempotent provider notification or reconciliation path. Do not disable the owner-only Access policy to expose a webhook. Test signature validation and duplicate delivery before use. A payment link is a one-time payment, not an automatic recurring mandate.
5. Only after separate approval and merchant compliance checks enable live payment and entitlement changes. Define invoice, cancellation, refunds, renewal and expiry policies first.

Sources consulted: Razorpay Payment Links API documentation and Razorpay payment verification guidance. All nine new tests are mocked. The in-memory ledger helper must be called only with server-generated verification, persisted transactionally; it is not a production database or a public API.
