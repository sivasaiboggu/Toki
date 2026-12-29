# Toki engineering plan

The goal is to make everyday programs easy to write and fast to run. Evaluate each target separately. Publish losses, toolchain versions, raw samples and wrong answers alongside wins.

1. 0.1 delivered. Browser playground, CLI, functions, lists, local examples, diagnostics, tests and an initial numeric benchmark.
2. 0.2 usability. Add input, string interpolation, open-file support, formatter and inline fixes. Compare first-run time and number of errors with Python and JavaScript on the same three tasks. Target 8 of 10 first-time users completing the scoring example without help in under five minutes.
3. 0.3 correctness. Specify types, Unicode, scopes and numeric overflow. Add an independent interpreter, differential tests and parser fuzzing. Require matching outputs on 10,000 generated valid programs and bounded failures on malformed ones. Enforce allocation budgets before enabling shared programs.
4. 0.4 performance. Separate parsing and code generation with a typed intermediate representation. Prototype numeric specialization and a WebAssembly backend. Compare cold start, warm throughput, peak memory, compile time and artifact size. Keep the current backend as a baseline. Target a 25% reduction in median numeric runtime without changing semantics.
5. 0.5 native prototype. Explore LLVM for native binaries, checked memory access and predictable ownership. Validate on Windows, Linux, macOS and ARM. Add modules, a test runner and editor diagnostics before package distribution.
6. 1.0 readiness. Freeze grammar and compatibility rules, review security and dependencies, document migration and ship reproducible releases. Add structured concurrency and foreign interfaces only after cancellation and isolation tests pass.

## Comparison protocol

Use equivalent idiomatic implementations in Python, JavaScript, TypeScript, Java, Kotlin, Go, C++, Rust, Julia and Zig. Record library versions and compiler flags. Measure TypeScript build time separately from its JavaScript runtime. Include numeric loops, sorting, text processing, JSON, startup, and a concurrent workload once supported. Check outputs first. Randomize launch order, collect at least 30 measurements for performance claims, report medians, p95 and variability on x86 and ARM. Track readability with user tasks and error recovery. Leave unavailable results blank. Reject a universal ranking when different workloads have different winners.
