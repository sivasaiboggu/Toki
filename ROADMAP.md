# Release checklist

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

Expand WebAssembly beyond integer loops. Explore programmable request handlers and persistent storage. Evaluate macOS builds separately.
