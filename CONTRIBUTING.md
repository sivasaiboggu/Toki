# Contributing to Toki

Use Node 22.13 or later. Run `npm test` from the repository root. For compiler changes run `node verify.js --full` and `node integration.js --native` with C and C++17 compilers installed. Keep changes focused and include a small example, an error case and matching documentation.

For a package, add a standalone module under registry, a version in registry.js and regression tests. Avoid runtime dependencies and network calls. The public endpoints are read-only. Maintainers review changes and publish a new build. Never submit secrets, private projects or signing keys.

For ordinary bugs, include the shortest failing program, expected result, actual result, operating system and runtime version. For a suspected vulnerability, contact a maintainer privately and omit sensitive details from public issues.
