# V23 — Owner checkout candidate

Local suite: 124/124 passed (8 new integration tests). Mock Razorpay responses and Node SQLite only; no provider calls or hosted acceptance tests. Owner dashboard Plan tab integrates the persistent ledger, authenticated start and verify endpoints, explicit test-mode UI and server-controlled pricing. Test credentials required; live keys rejected; no subscription activation. V20 remains deployed. Candidate branch is not approved for deployment. Provider calls currently share the serialized queue lock; isolate billing execution before production load tests. Uncertain and expired intents require reconciliation, which remains incomplete. GitHub hosted CI was not rerun after previous failure.

Never reuse CineSasta keys. Use separate test credentials as encrypted Worker secrets only. Keep BILLING_TEST_ENABLED=false until an isolated protected staging deployment has been independently checked.
