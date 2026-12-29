# Toki 0.1.0

Toki is a small language for writing useful programs with very little setup. Open dist/index.html in a modern browser, edit the program and press Run code. No installation or network required. The editor keeps one local draft per example. Download exports main.toki.

## From a terminal

Use Node.js 20 or later. There are no npm dependencies.

    node cli.js examples/chase.toki
    node test.js
    node build.js

The build bundles template.html, app.js and toki.js into dist/index.html. Serve dist as static files. The browser needs Blob workers and dynamic JavaScript compilation. The compiler parses tokens, maps variables to internal slots and emits JavaScript. The CLI and browser use the same engine.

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

Builtins take one argument. sum, min and max take numeric lists. len counts list elements or text code points. round and abs take numbers. upper and lower transform text.

## Limits

This experimental compiler is for trusted local exercises. There is no security sandbox or hard memory limit. Avoid untrusted programs, including on the CLI. The browser stops runs after three seconds. Both engines limit source to 60,000 UTF-16 units, output to 64,000 and combined loop iterations and function calls to five million. No file or network APIs, modules, native backend or static type checker yet.

## Measuring progress

Run python3 benchmark.py with Node and g++ on PATH. See results.txt for the reference machine and samples. The test updates an integer two million times and verifies matching output. It shuffles launch order, discards the first round and records nine fresh processes per language. Times include process startup and Toki translation. C++ is built ahead of time with -O3. These results measure one task on a shared machine. They do not predict general language performance.
