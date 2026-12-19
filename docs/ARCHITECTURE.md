# Architecture and development

SmartQueue is a queue-management pilot for service businesses. The browser interface is in index.html and page.mjs. worker.mjs implements the Cloudflare Worker and Queue Durable Object, using the QUEUE binding. The pilot supports business approval, customer tokens, queue progression and administrative controls. Billing helpers in billing.mjs and billing-ledger.mjs are test-only foundations; they are not integrated live billing.

## Development
Install Node.js 22, clone the repository and run the syntax and regression commands in README.md. For an isolated Cloudflare environment, configure the QUEUE Durable Object binding and an encrypted ADMIN_PASSWORD secret; restrict access and use synthetic data. The existing private pilot must not be opened to the public merely because the source is public. See the existing pilot and billing setup guides for acceptance checks. A turnkey deployment configuration is not currently included.
