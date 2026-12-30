# Contributing to Toki

Use Node 22.13 or later. Run `npm test` from the repository root. For compiler changes run `node verify.js --full` and `node integration.js --native` with C and C++17 compilers installed. Keep changes focused and include a small example, an error case and matching documentation.

For a package, add a standalone module under registry, its path in release-files.txt and regression tests. Give new modules a unique lowercase name and add an example in app.js. Each name starts at 1.0.0. Published name and version pairs are immutable. Use a new name for incompatible revisions until multi-version installation is supported. Avoid runtime dependencies and network calls. The public endpoints are read-only. Maintainers review changes and publish a new build. Never submit secrets, private projects or signing keys.

For ordinary bugs, include the shortest failing program, expected result, actual result, operating system and runtime version. For a suspected vulnerability, contact a maintainer privately and omit sensitive details from public issues.
