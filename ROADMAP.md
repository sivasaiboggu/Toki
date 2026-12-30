# Release checklist

## RC5 preview

Seed reproduces its own compiler with a JavaScript host. Expand its parser, type checks, runtime checks and diagnostics before using it as the primary compiler. Compare behavior across targets before changing defaults.

Numeric Wasm now supports reusable functions. Next steps include checked arithmetic, branches, loops, strings and lists. Async scripts have ordered concurrent mapping and timers. Add cancellation, I/O and debugger support. Verify the optional assistant against a real local model.

## RC4 preview

Workshop includes line-based page editing, script replay, local history and lessons. Scripts have typed parameters and a Clang LLVM export. Local tools add packages, data and networking. The new web components currently target HTML.

## RC3 scope

- Script compiler with a C fast path and a C++17 runtime
- Standalone websites, desktop page programs and Android test packages
- HTTP route files, local server, Worker export and Studio request tester
- Offline reference, CLI examples and regression tests

## Before stable 1.0

- Compare Unicode casing, decimal output, conversion errors and resource limits between native and JavaScript scripts.
- Test phone rotation, input methods, accessibility, window focus, links and task editing on Android, Windows and Linux.
- Support release signing with developer-managed keys and versioned app IDs. Verify updates over an earlier installation.
- Automate native builds and runtime checks on supported platforms.
- Document performance using repeatable workloads, versioned compilers and memory measurements.

## Further work

Evaluate type inference, compiler optimization and cross-language benchmarks. Plan iOS support, a public package registry, production authentication, graphics APIs and GitHub publishing. Explore programmable request handlers and persistent storage. Evaluate macOS builds separately.

## RC6 progress and remaining milestones

RC6 adds responsive HTML layouts, two illustrated templates, Studio imports, CLI project scaffolding and diagnostics. The JS backend adds dictionary literals, list-based set operations and runtime error recovery.

- Core language remains open for tuples, classes, generics, pattern matching, namespaces, static inference, file access, date/time, regular expressions, threads and a broader standard library.
- Compiler work includes a shared typed IR, whole-language self-hosting, optimizations, incremental builds, target parity and reproducible benchmarks.
- Studio work includes semantic editing, refactoring, source maps, profiling, reversible debugging, Git integration, collaborative editing, PWA support and visual algorithm lessons.
- Ecosystem work includes versioned packages, dependency locks, registry, permissions, release automation, installers, native interoperability and multilingual syntax.
- Application work includes persistent authenticated backends, deployment integrations, mobile and desktop parity, iOS, device testing and signing.
- Libraries remain open for AI agents, vision, dataframes, machine learning, 3D rendering, physics, audio and networking.

## RC7 progress

Initial JavaScript classes, immutable tuples and generic argument checks are available. Remaining work includes static type inference, generic return types, richer class semantics and parity across compiler targets. Studio now offers project search, JSON backup and isolated restore, reverse stepping by replay and imported and async script debugging. Source maps, debugger snapshots and cross-device verification remain open.

## RC8 and next priorities

RC8 adds the Forma gallery, image embedding, description metadata, page history and numeric WebAssembly control flow. The next milestones have concrete acceptance checks.

1. Verify image backup and restore across browsers. Test exported sites at phone, tablet and desktop widths with keyboard navigation and reduced motion.
2. Expand the initial HTML text fallback to include images and navigation. Verify meaningful content without JavaScript and keep interactions available after startup.
3. Move numeric control flow onto a shared typed representation. Compare diagnostics, overflow and branch results across Node, WebAssembly and native targets.
4. Expand Seed until it compiles the primary compiler and passes the same language suite. Retain the bootstrap comparison.
5. Validate signed builds on physical devices and verify package integrity and dependency resolution before opening a registry.

## RC9 scope

Studio includes animated starters, syntax expansion and an experimental assignment type report. Local package checks, one-variable regression and native set operations are available. Full compiler self-hosting, whole-language Wasm, control-flow-aware inference, production hosting infrastructure for user applications, public registry services, platform parity, advanced rendering and broader AI libraries remain open. Test mobile input, signing and installation on physical devices before a stable release.

## RC10

Seed adds literal repeat blocks and single-expression functions. Wasm can reduce numeric list literals with sum, min, max and mean. Type inspection checks typed function arguments and infers some expression function returns. SQLite record storage is tested locally. Live D1, independent user accounts, production monitoring, physical devices and signed platform releases still require validation. The package catalog is curated. Whole-language self-hosting, full Wasm parity, general static inference, GPU graphics and broader ML support remain open.

## RC11 verification scope

- Flux adds an interactive line generator to HTML export. Desktop and 390 px browser layouts were inspected. A 2400 × 1800 preview rendered. The automated browser did not report a completed PNG download.
- Seed handles decimal literals and print. Numeric Wasm traps non-finite arithmetic in the f64 path. Type reports propagate nested additions. Full self-hosting, Wasm coverage and general inference remain open.
- The perceptron example ran in JavaScript and a local C++ build. Expand model coverage, graphics APIs and native target tests. Physical Android, iOS and desktop device validation and signing remain open.
- Community bundles can be distributed independently. A hosted upload service still needs publisher identity, moderation, revocation and abuse controls.
- Exported Workers support isolated account buckets and an optional limiter. Tests use simulated bindings. Live D1 testing, operational monitoring, backups, recovery and production identity management remain open.

## RC12 verification scope

Motif and the three new entrance effects target the web. The gallery uses projected disc geometry and Canvas. The standalone export and browser preview share the renderer. Browser tests covered a desktop viewport and a 390 px frame. Physical devices, signed native builds and graphics parity remain open.

Seed gained inline repetition. The full compiler still depends on JavaScript. Numeric WebAssembly accepts bounded range loops. General collections, strings and whole-program inference remain future work. K-means runs in JavaScript and the C++ script target. Neural network libraries and GPU rendering remain open.

The hosted catalog mirrors reviewed release files into D1 when bound. Source and digest must match the release before serving a package. The package path is public and read-only. Open publisher enrollment, moderation, account recovery, production service monitoring and restoration tests remain future work. A catalog database does not provision databases for visitor projects.
