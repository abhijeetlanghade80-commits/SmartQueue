# SmartQueue

Open-source queue management for service businesses, built with JavaScript and Cloudflare Workers.

## Features
- Customer queue tokens and waiting status
- Business owner queue controls and service completion
- Administrator business approval and suspension
- Durable Object-backed queue state
- Experimental test-only billing helpers

## Project status
The repository contains V20 deployed application source and experimental V21 billing foundations. The pilot is private and access-controlled. Live billing and automatic deployment are not enabled. Public source availability does not imply public service availability.

## Getting started

Requires Git and Node.js 22.

```sh
git clone https://github.com/abhijeetlanghade80-commits/SmartQueue.git
cd SmartQueue
node --check worker.mjs
node --check page.mjs
node --test billing.test.mjs billing-ledger.test.mjs connectivity.test.mjs pwa.test.mjs
```

The GitHub Actions regression workflow also checks that the embedded page matches index.html. Tests use mocked billing providers; no real payments or deployment are performed.

## Documentation
- [Architecture and development](docs/ARCHITECTURE.md)
- [Pilot acceptance testing](MOBILE-PILOT-SETUP.md)
- [Test-only billing setup](BILLING-TEST-SETUP.md)
- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)

## License
[MIT](LICENSE). Third-party materials remain subject to their respective licenses.
