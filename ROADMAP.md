# Toki 1.0 readiness

The current build is 1.0.0-rc.2. The verified environment is Linux x86_64 with Node 24 and Chrome.

| Area | Delivered | Remaining evidence or engineering |
| --- | --- | --- |
| 0.2 usability | Studio IDE, standalone websites, interactive app examples, input, interpolation, formatting, shorter blocks, file opening and typo suggestions | First-time user study against Python and JavaScript |
| 0.3 correctness | Optional annotations, literal checks, runtime checks, partial allocation accounting and generated parser cases | Full independent reference interpreter, hard memory isolation and security review |
| 0.4 performance | Bounded integer representation and WebAssembly execution with 10000 generated comparisons | Broader programs, memory, artifact size and warm throughput comparisons |
| 0.5 native and tools | Native C compilation for bounded loops, modules, assertions and VS Code metadata | Broader native support, interactive editor testing, Windows, macOS and ARM verification |
| 1.0 release | Offline build, CLI, examples, syntax documentation, benchmark and test scripts | Compatibility review, reproducibility checks across machines and stable release signoff |

## How to interpret results

One two-million-step integer loop on one machine cannot establish a general speed ranking. The native and C++ paths use closely related optimizing toolchains. Compare medians and p95 with raw results in results.txt. Extend the suite with sorting, text processing, startup and numerical workloads before comparing Rust, Go, Java, TypeScript, Kotlin, Zig and Julia. Measure build time separately. Record failures alongside wins. Evaluate readability by timing first-time users as they complete the same task and recover from an error.
