# Toki 1.0.0-rc.1

Toki is a small language for writing useful programs with very little setup. Open dist/index.html in a modern browser, edit the program and press Run code. No installation or network required. The editor keeps one local draft per example. Download exports main.toki.

## From a terminal

Use Node.js 20 or later. There are no npm dependencies.

    node cli.js examples/chase.toki
    node test.js
    node build.js

The build bundles template.html, app.js and toki.js into dist/index.html. Serve dist as static files. The browser needs Blob workers and dynamic JavaScript compilation. The compiler parses tokens, maps variables to internal slots and emits JavaScript. The CLI and browser share the same engine. Local module imports are available in the CLI.

## Toki in a minute

    balls = [4, 1, 0, 6, 2, 6]
    say "Runs:", sum(balls)

    fn double(n)
      return n * 2
    end

    for n in balls
      if n > 0
        say double(n)
      else
        say "Dot ball"
      end
    end

    repeat 3 times
      say "Go!"
    end

One instruction per line. Indent for readability and close each block with end. Use # for comments. Names can use letters in many scripts. Use quoted JSON strings, decimal numbers, true, false and lists. Lists use zero based indexing. Assignment updates an existing name or creates a block local. Define functions at the top level before calling them. Functions see their own parameters and locals. Recursion works. A missing return produces null.

Operators in increasing precedence are or, and, == !=, comparisons, + -, * / %, then unary not and minus. Use parentheses for grouping. Logical operators short circuit and use JavaScript truthiness. Equality compares lists by identity. Add two strings to concatenate. Numbers use double precision. Integers beyond 2^53 lose precision. Divide by zero and nonfinite arithmetic are errors.

## New shortcuts

    name = ask "Your name?"
    say "Hello, ${name}!"
    repeat 3 say "Go!"
    fn square(x) = x * x
    score = 4
    score += square(3)
    if score > 10 say "You won!"
    assert score == 13
    chart [4, 1, 0, 6, 2, 6]

Playground input comes from the Input field. Separate answers with |. The CLI reads one line at a time. The greeting inserts a variable into text. In older code that prints literal dollar-brace sequences, concatenate the dollar sign separately. The one-line forms of if and repeat accept a single say expression. Longer blocks still use end. Use while for conditional loops and +=, -= or *= for updates. print is an alternative to say.

Type annotations are optional. The compiler rejects obvious literal mismatches and checks other assignments at runtime. This is a partial checker. Types apply to a variable throughout its scope. List elements can be mixed.

    age: number = 20
    active: bool = true
    label: text = "Runs"
    scores: list = [4, 2, 1]

| Function | Result |
| --- | --- |
| range(n) | Integers from 1 through n, up to 100000 |
| sum, mean, median, min, max | Aggregate a list of numbers |
| sorted, unique, reverse | Return a new list |
| take(items,n), drop(items,n) | Select or skip the first n items |
| append(items,value) | A copy with one extra value |
| contains(items,value) | List membership or substring check |
| join(items,separator), split(text,separator) | Combine or separate text |
| len, upper, lower | List length, Unicode code point count or case conversion |
| number, text | Convert scalar values |
| round, abs, floor, ceil, sqrt | Numeric operations |

Chart accepts 1 to 80 numbers. The playground draws the last series. Terminal output uses text bars. The formatter adjusts indentation. Open loads local files in memory. Download saves the current editor contents. Never use the input field for secrets.

## Command line

    node cli.js examples/stats.toki
    node cli.js check examples/chase.toki
    node cli.js fmt examples/chase.toki
    node cli.js test examples/tests.toki
    node cli.js wasm examples/loop.toki loop.wasm
    node cli.js build examples/loop.toki loop.bin

Use check for parsing and basic diagnostics. fmt writes to stdout. test runs a file and exits on the first failed assertion. CLI imports use a separate line such as use "math.toki" at the left margin. The loader expands each file once under the main program directory, up to 50 files. Diagnostics use expanded line numbers.

The general target is JavaScript. A second parser recognizes a single nonnegative integer variable initialized to a constant, followed by a fixed repeat loop with arithmetic assignments and a final say of that variable. Supported arithmetic includes addition, multiplication and remainder by a positive constant. The compiler checks conservative upper bounds on intermediate results before using 32-bit integers. If it cannot prove the range, run uses JavaScript. The two export commands reject unsupported programs. WebAssembly modules export run(). Native builds emit C through a local cc-compatible compiler with -O3. Set CC to a compiler executable if needed. Use fresh output paths.

## Editor and verification

Copy editor/toki into the VS Code extensions directory and reload to try the optional highlighting and snippets. The extension has no executable code. Its metadata was parsed locally, but interactive VS Code testing remains open.

    npm test
    node verify.js --full
    node integration.js --native
    python3 benchmark.py

The full check compares JavaScript and WebAssembly against an independent calculation for 10000 generated arithmetic loops. Parser checks process 5000 generated inputs. Native integration needs a C compiler. Benchmarking also needs Python 3 and g++. The benchmark checks output, randomizes process order, discards one warmup round and records 30 runs including process startup per target. AOT compilation time is excluded for native Toki and C++. The Toki CLI includes Node startup and compilation. The browser timer excludes worker startup. See results.txt for samples and toolchain versions.

## Release limits

This candidate is for trusted local programs. Dynamic compilation is not a security sandbox. Limits include 60000 source units, 64000 output units, five million loop steps and calls, and a partial allocation budget for lists and strings. There is no hard heap cap. The playground stops workers after three seconds. Native and WebAssembly exports are experimental. See ROADMAP.md for outstanding release work.
