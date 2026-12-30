# Toki language reference

Toki Studio 2.5.0-alpha.2 • A practical guide to scripts, apps and HTTP services.

## Helix and the scene inspector

    create helix
    color ice
    rotate slowly
    follow mouse

Open Helix in Examples. Use Scene under the editor to change shape, tint and speed. Reset restores the source from the last run. The preview buttons let you try shapes without editing the file. Existing workspaces reopen their saved files.

## Text modules and type checks

    label = "Hello 🌱"
    repeat 3
      say label + "!"
    end

Use node cli.js wasm hello.toki hello.wasm. A text module exports memory and run(). The function returns the UTF-8 byte count at memory offset zero. Decode that region with TextDecoder. The numeric target still returns a number. The text target supports literal strings, joins with +, top-level text assignments, separate say statements and a single level of literal repetition. Numeric mixing, interpolation, functions and dynamic strings are outside this subset.

Type reports track tuple elements, homogeneous iteration, record fields returned from expression functions and disagreements between branches. The Seed bootstrap uses compiler/stage0.txt and a JavaScript host. Its two generated listings must agree byte for byte. The main compiler validates programs before Seed translation.

## Publisher accounts

Open Workshop → Publisher account in the hosted Studio. Sign in, register an ID and choose a bundle created with node cli.js bundle mypackage.toki 1.0.0. Review its name, version and SHA-256 before publishing the digest. Only metadata goes to the public record. Source stays local. A digest record establishes that an account registered those bytes. It does not establish authorship or certify the code.

Each account has a lifetime limit of 100 entries. GET /publishers/verify/DIGEST shows release metadata including withdrawal status. Withdrawn versions remain visible and cannot be reused. Catalog inclusion requires a separate review request with public source and tests. Self-hosters must use a trusted identity gateway that strips client-supplied identity headers before setting its own. Disable the publisher routes on other hosts.

## Training a small network

Open Workshop → Package library → Open backprop example, or install with node cli.js add backprop. The network learns a scalar function using a ReLU hidden layer and a linear output. Each unit contains input weight, bias and output weight.

    use "packages/backprop.toki"
    model = learn([[1,0,0],[-1,0,0]], [-1,0,1], [1,0,1], 0.08, 120)
    say estimate(model, 1)

## Android release check

Install the signed single APK on the intended test phone first. Set ANDROID_HOME, TOKI_APP_ID and TOKI_CERT_SHA256 from the trusted release certificate. With SDK build tools 35.0.0 and a connected, authorized device, run the following command.

    node device-check.js release.apk DEVICE_SERIAL

The check compares the signer and installed bytes, rejects known emulators and launches the installed activity. Also test input, rotation, persistence and accessibility manually.

## 2.5 alpha 1 • Animated websites

Open Prism in Examples, or run node cli.js new demo prism. Run node cli.js web demo/main.toki to get a standalone HTML file.

    website Daybreak
    layout studio
    background black
    letters
    magnetic
    on scroll reveal
    animate everything smoothly
    hero 01 / Studies | Daybreak | Move over the artwork.
    shader aurora
    button "Explore" opens Gallery

    page Gallery
    heading "Morning"
    shader ember
    button Back opens Daybreak

A shader draws an interactive WebGL light field with a Canvas fallback. Use one per page. Place it after hero to share a row on wide screens. Letters animates short headings by grapheme. Magnetic follows the mouse over controls. On scroll reveal plays once for each section heading, article, FAQ and footer as it comes into view.

Workshop → Motion timeline previews page entrances. Choose an effect, scrub the playhead or replay it. Apply to source rewrites the selected page's animate command. Dedicated interactive pages have separate playback controls. Export can save a canvas PNG or a silent six-second canvas video. Video needs captureStream and MediaRecorder. Start motion before recording and keep the tab visible. The browser determines WebM or MP4 support.

## Shapes and games

    create sphere
    color coral
    rotate slowly
    follow mouse

Try ring or wave, lime or ice, and rotate quickly. This shorthand describes a single full-page scene. For a small game use the following.

    title Volley
    game volley 5

Press Play, then use arrow keys, pointer or touch. The number sets the goal from 1 to 99. The game uses a fixed 120 Hz physics step and increases ball speed after each successful return.

## Inputs, inference and concurrency

    ask first number
    ask second number
    show first + second

In Studio enter 10|20 in Input. This short arithmetic form uses two names declared by ask. Use calculate for arbitrary expressions. The types command follows nested literal records, list indexing and simple generic returns. It cannot prove every branch or dynamic type.

    fn square(n) = delay(5, n*n)
    say parallel(square, range(100), 4)

The third argument limits active tasks to between 1 and 64 while preserving result order. Without it, all items start together and a list longer than 64 fails. Hosts may pass an AbortSignal as the signal option to execute to cancel waits and pending work.

Seed checks number, text, bool and list parameters. The numeric Wasm backend supports named fixed numeric lists, len, sum, mean, min, max, constant indices and computed indices on lists of up to 256 items. Out-of-bounds and fractional indices trap. Numeric while loops trap after 100000 iterations. Nested loops, dynamic collection allocation and text output are outside this target.

## Typed HTTP stores

    server 3000
    get "/hello"
      return "Hello from Toki"
    end
    store /tickets title:text open:bool priority:number

Studio keeps temporary records until Run. For a local server configure TOKI_TOKEN and TOKI_DB as in Persistent records. Use node cli.js serve examples/tickets.toki. A port on the command line takes precedence. POST the following object to /tickets/one, then read it with GET. DELETE removes that record. A missing record returns 404. Extra, missing or mistyped fields return 422 on write.

    {"title":"Fix layout","open":true,"priority":2}

The quoted route block accepts a single constant text or JSON return. Persistent Workers require a DB binding, the store.sql schema and either TOKI_TOKEN or TOKI_USERS. Store credentials in deployment secrets. Review account isolation, backups and restore procedures before using real data.

## Package review and neural inference

Workshop → Package library includes neural. Or run node cli.js add neural in the same directory as the importing script.

    use "packages/neural.toki"
    say forward([1,0], [[[1,-1,0],[-1,1,0]],[[1,1,0]]])
    say argmax([2,8,1])

Each dense layer contains one row per output with the bias last. The activation is ReLU. Supply your own weights. The local coding assistant can send just the question, the current file or the file with imports to an installed Ollama model. A fenced Toki reply can be opened separately for review before Run.

For a team registry set TOKI_HUB_DB to a local SQLite path and TOKI_PUBLISHERS to a JSON object mapping lowercase publisher names to distinct random bearer secrets of at least 32 characters. The default database is hub.sqlite. Keep it and its sidecar files out of source control.

    node cli.js hub serve 3030

Submit a bundle created by toki bundle to POST /submit on localhost with the publisher's bearer token. The operator reviews from a separate terminal using the same database.

    node cli.js hub pending
    node cli.js hub inspect DIGEST
    node cli.js hub approve DIGEST
    node cli.js hub revoke DIGEST

Replace DIGEST with the returned SHA-256. Only approved packages appear in GET /registry.json. Fetch GET /publisher/name@1.0.0 and save the exact JSON bytes. Check the digest with the publisher before toki unbundle. A revoked version cannot be reused. The review server is loopback-only. The public Studio catalog remains curated.

## Portable projects and publishing

    node cli.js pwa examples/prism.toki output-web
    node cli.js ios examples/prism.toki output-ios
    node cli.js macos examples/prism.toki output-mac

Serve output-web at its own HTTPS origin or localhost and visit once online. The service worker caches the application files. Portable projects need self-contained artwork. For Apple targets set TOKI_APP_ID to a stable reverse-DNS bundle ID. Run xcodegen generate in the exported folder on macOS, open TokiApp.xcodeproj in Xcode and choose a signing team. These are WebKit wrappers. Native compilation, app distribution and device support need independent testing.

To publish a self-contained web project, install Wrangler, authenticate and choose a Cloudflare Pages project you control. The next command uploads a freshly generated web directory. It can update a live project.

    node cli.js publish examples/prism.toki your-pages-project

## Motion in one line

    particles

[Open Pulse](https://toki-studio.idealnook65.chatgpt.site/pulse) and drag to rotate. Switch between Sphere, Ring and Wave or pause playback. Try `particles ring ice` or `particles wave coral`. The default is a lime sphere. The longer form `particles sphere | lime` still works. Give particles a page of their own.

Start a regular page with its title. Studio uses it as the page name.

    title Hello
    animate flip 700 90
    text Welcome to my page.

The optional numbers set the animation duration (100–3000 ms) and delay between elements (0–400 ms). Try `animate bounce` or `animate sweep`. Reduced motion skips entrances and starts Pulse paused.

## Your first minute

Open Studio and choose First words. Type one instruction per line. A green Run button starts the program. Ctrl or Command plus Enter also works. The browser needs no installation for these examples.

    show Hello, Sai!
    count to 5
    repeat 2 show Go!

The first line prints text. The second prints [1, 2, 3, 4, 5]. The last prints Go! twice. Use show for plain words and say for expressions. A comment starts with #. Keep comments on separate lines for show and page commands.

Use Insert to choose a command without typing. On phones, switch between Code and Preview at the bottom. Select My API for an HTTP example. Open Commands to search files and actions or reduce motion.

## Choose a target

The first meaningful line selects the language mode. app, site, website and page begin a page program. server begins a route file. Other programs run as scripts. These modes are separate. Each file has one entry point.

Target | Input | Output | Run with
--- | --- | --- | ---
Browser | Script | Console or chart | Run in Studio
Native | Script | Machine executable | build
WebAssembly | Numeric functions or bounded loop | Module exporting run() | wasm
Website | Pages | Standalone HTML | web
Desktop | Pages | FLTK executable | desktop
Android | Pages | Test APK | android
Server | Routes | Local HTTP process | serve
Cloudflare | Routes | Worker module | worker

All command examples assume you are in the repository root. The compiler uses Node.js 20 or later with no npm dependencies. Use node cli.js --version to confirm your copy. Build the offline Studio with node build.js. Open dist/index.html in a modern browser.

## Values and names

Names begin with a letter or underscore. Digits and combining marks can follow. Assignment creates a name in the current block or updates the nearest existing name. Blocks use end. Indentation improves readability. Put text in double quotes for expressions. The text after show is already literal. Interpolation inserts a scalar name in either form.

    player = "Sai"
    runs = 6
    runs += 4
    show Welcome, ${player}!
    say "Score", runs

Use number, text, bool or list after a colon to check assignments. Literal mismatches may be detected during compilation. Other checks happen at runtime. Lists may contain mixed types. Numbers use double precision. Use integers within ±9007199254740991 for exact integer values. Division by zero and nonfinite arithmetic are errors.

    total: number = 0
    ready: bool = true
    players: list = ["Sai", "Asha"]
    say players[0]

Indices start at zero. Lists compare by identity. Builtins return fresh lists when transforming them. Boolean conditions treat zero, empty text, false and null as false. Lists are truthy. A function with no explicit return produces null.

## Operators and control flow

From low precedence to high, operators are or, and, equality (== and !=), comparisons (< <= > >=), addition and subtraction, multiplication, division and remainder, then unary not and minus. Parentheses override precedence. Logical operations short circuit and return the selected operand. Use + to join two strings. Use +=, -= or *= to update a name.

    score = 0
    for ball in [4, 1, 0, 6, 2, 6]
      score += ball
    end
    if score >= 18
      show You won!
    else
      say "Still needed", 18 - score
    end

repeat accepts a nonnegative whole number. The word times is optional. A one-line repeat can use say or a literal count with show. A one-line if accepts say. Use while for a condition that changes during the loop.

    n = 3
    while n > 0
      say n
      n -= 1
    end
    if n == 0 say "Done"

## Functions and modules

Define a function before calling it. Functions see their own parameters and locals. Recursion is supported. A one-line definition returns its expression. Use return in longer functions. assert stops on a false condition.

    fn double(n) = n * 2
    fn cost(price, quantity)
      return price * quantity
    end
    assert double(5) == 10
    say cost(20, 3)

In scripts on the CLI, use a top-level import at the left margin. The loader expands files once within the main program directory. It limits a project to 50 source files. Error locations refer to the expanded text. Studio files are independent.

    use "math.toki"
    assert square(9) == 81

Run node cli.js test examples/tests.toki to try the module example.

## Standard library

Function | Meaning | Example
--- | --- | ---
range(n) | Integers 1 through n | range(3)
len(value) | List size or Unicode code points | len("Sai")
sum, mean, median | Total, average or midpoint | mean([2, 4])
min, max | Smallest or largest number | max([2, 4])
sorted, reverse, unique | Sort numbers, reverse or remove repeats | unique([4, 4, 6])
take, drop | First n items or everything after them | take([1, 2], 1)
append | Copy with an extra item | append([1], 2)
contains | Membership or substring | contains("Toki", "ok")
join, split | Convert between text and a list | join([1, 2], ",")
upper, lower | Change letter case | upper("hello")
abs, sqrt | Magnitude or square root | sqrt(16)
floor, ceil, round | Round down, up or to nearest | round(4.6)
text, number | Convert a scalar or numeric text | number("42")
ask | Read one answer | ask("Name?")

Use the Input tab in Studio. Separate answers with a vertical bar. A terminal reads one line per question. chart accepts 1 to 80 numbers. The browser shows the last chart and the CLI uses text bars.

    name = ask "Your name?"
    say "Welcome,", name
    chart [4, 1, 0, 6, 2, 6]

## Websites and apps

Start with website or app. Write words directly after each command. A page starts another view in the same file. Link names are case sensitive. Export as HTML for a standalone file. An external link needs an HTTPS address.

    website Home
    scene meadow
    title Hello from Toki
    text This is my first site.
    button About open About

    page About
    theme sky
    title About me
    list Cricket, Reading, Coding
    button Back open Home

Try this app. Each button changes the current score. The shorter +1 form means add 1. Use -1 to take a point away.

    app My Pet
    pet bunny
    title Cookie
    score Love
    button Feed +1
    button Play +2
    button Start over reset

Command | Purpose
--- | ---
theme mint | Also sky, peach, lemon or ink
scene meadow | Also sunset or night
pet cat | Also bunny or fox
title, text, note | Heading, paragraph or small note
list One, Two | Display a list
input Your name | One text field per page
button Hi show Hello {input} | Display the field value in a greeting
score Points | Create a counter
button Score add 4 | Increase points by four
button Undo take 4 | Decrease points by four
button Home open Start | Switch to a named page
link Read visit https://example.org | Open an HTTPS page
tasks My list | Add, tick and remove tasks

Each page allows one scene, pet, score, input and checklist. Up to 40 pages and 120 content lines per page are supported. App data lives in memory for the current run. Rebuilding resets it. Studio stores source files in local browser storage. Export a backup before clearing browser data. Never put secrets in a program.

## Backend servers

Select My API in Studio to simulate requests. To listen on a real socket, run node cli.js serve examples/server.toki 3000. The default port is 3000. The server binds only to 127.0.0.1. Use Ctrl+C to stop it.

    server Greetings
    get /api/health json {"ok":true}
    get /api/hello/:name text Hello, {name}!
    get /api/search json {"term":"{query.q}"}
    post /api/greet json {"message":"Welcome, {body.name}!"}

Paths use :name for a segment. Responses interpolate parameters, query fields and top-level JSON body properties as text. Literal paths have priority. A missing field produces empty text. The response type is text or json. The POST body must be a JSON object of at most 16384 bytes. Up to 100 routes are allowed. There is no database, authentication framework or arbitrary user code execution inside a route.

    curl http://127.0.0.1:3000/api/hello/Sai
    curl -X POST http://127.0.0.1:3000/api/greet -H 'Content-Type: application/json' -d '{"name":"Sai"}'

The first request returns Hello, Sai! The second returns a JSON greeting. Export a module with node cli.js worker examples/server.toki worker.mjs. Studio also offers Worker export. Deploying a user's own module is a separate action. The hosted IDE runs the bundled example under /api/.

## Command reference

Command | Effect
--- | ---
node cli.js file.toki | Run a script or start a server
node cli.js check file.toki | Parse and validate without running
node cli.js fmt file.toki | Print formatted source to stdout
node cli.js test file.toki | Run assertions, stopping at first failure
node cli.js build file.toki program | Compile a script or desktop app
node cli.js wasm file.toki loop.wasm | Export an eligible loop
node cli.js web file.toki index.html | Compile offline HTML
node cli.js android file.toki app.apk | Build a test APK
node cli.js desktop file.toki app | Compile a desktop executable
node cli.js serve file.toki 3000 | Start a local API
node cli.js worker file.toki api.mjs | Write a Worker ES module

Build commands refuse existing output paths. Use a fresh name. A failed command reports an error on stderr and exits with a nonzero status.

## Native compilation

Install Node.js and a C++17 compiler with floating-point std::to_chars support. GCC 14 was used for verification. Set CXX to select another executable. Bounded integer loops retain the optimized C path, selected with CC. General scripts compile to C++ and then machine code. No Node runtime is needed to run the resulting program. Standard system libraries may be required.

    node cli.js build examples/native.toki demo
    ./demo

On Windows use demo.exe as the output and run .\demo.exe in PowerShell. The native runtime supports functions, lists, input, charts and control flow. Native text casing currently covers ASCII. Floating-point formatting, numeric conversion and resource accounting may differ from JavaScript. Native recursion is capped at 512 calls. See Compiler lab for WebAssembly limits. Server routes use Node or Workers.

## Android builds

Use JDK 17 or 21, SDK Platform 35 and Android Build Tools 35.0.0. Set ANDROID_HOME to the SDK directory. The java and keytool commands must be on PATH. Run from the compiler repository.

    node cli.js android examples/pocket-pet.toki PocketPet.apk

The compiler packages platform widgets, Android activity code and generated artwork. It uses aapt2, D8, zipalign and apksigner. The minimum API is 26. The APK uses a temporary test key that is discarded after compilation. A second build with the same title cannot update an existing installation signed by another key. Use different titles for parallel tests. Test packages are not signed for store release. The compiler does not install them on devices.

## Desktop builds

Install a C++17 toolchain and FLTK 1.3 development files. On Linux, make fltk-config available on PATH. Alternatively set FLTK_ROOT to an installation with include and lib directories. Windows builds use MinGW-w64 and a compatible FLTK build. The desktop target is based in part on the work of the FLTK project (https://www.fltk.org).

    node cli.js desktop examples/score-keeper.toki score
    ./score

In PowerShell choose score.exe and run .\score.exe. A desktop build uses toolkit controls and a scrollable window. It shares pages and actions with the browser. Layout, typography, artwork scaling and animations vary by platform. Run an executable with --smoke to construct controls and check basic actions without opening a window.

## Diagnostics and limits

Message | What to try
--- | ---
Set a name first | Check the spelling or assign a value before using it
Expected end | Close the last block or switch to a one-line form
Index outside list | Start at zero and stop before len(items)
Expected a number | Convert an answer with number()
Add a page named X | Match the page name in the open command
Output already exists | Choose another output filename
Cannot find fltk-config | Install FLTK development tools or set FLTK_ROOT
Missing ANDROID_HOME | Point it at the SDK root, not the build-tools folder

Studio stops a script worker after three seconds. Scripts have limits of 60000 source units, 64000 output units and five million combined loop steps and function calls. range accepts up to 100000. Partial allocation accounting is not a security boundary. Use trusted programs only. The desktop and Android builds are experimental. A successful package verification does not establish device compatibility.

## Studio Workshop

Open Workshop from the toolbar. Try Calculator, choose Visual page builder and edit its title. Drag a row or use the arrows to reorder it. Close the builder to see the source. Create a file called games/score to group it in a folder. Ctrl Space suggests commands using the current prefix. Local history keeps up to ten recent snapshots per filename when storage allows. Restore creates a copy.

Open First words and choose Script debugger. Step pauses before each instruction. Set a line number and continue to inspect variables. The debugger replays the script from the start with the same Input field. It limits each replay to 10,000 statements or three seconds. The Toki terminal accepts ls, open filename, run, debug, build and clear. It has no system shell access.

## Interactive web pages

    app Calculator
    animate rise
    ask First number as a
    ask Second number as b
    button Add
      show a + b

Use two named fields with +, -, * or /. The line after a button can also open another page. Add page Contact before linking to it. Use image profile.png with an offline export and put that file next to the HTML. Hosted Studio shows a filename hint.

    app Orbit
    theme ink
    animate slide
    cube Coral
    title Catch the comet
    game comet

Motion choices include rise, slide, fade and none. The rotating CSS cube accepts Coral, Sky and Mint. Reduced motion stops the rotation. Named fields, images, games and cubes are web features. The phone layout previews web content.

## Typed functions and LLVM

    fn calculate(a: number, b: number)
      return a + b
    end
    say calculate(10, 20)

Parameters optionally check number, text, bool or list at runtime. The LLVM path lowers scripts through generated C++17 and Clang with optimization. Install clang++ or set CLANGXX to its path.

    node cli.js llvm examples/typed.toki typed.ll
    clang++ typed.ll -o typed
    ./typed

## Local packages and databases

Use Node.js 22.13 or later. From the project folder run node cli.js pack examples/math.toki to copy a checked local module into packages. Reference it from a script in that folder.

    use "packages/math.toki"
    say square(7)

Try the data command with examples/students.toki.

    database Students
    save name, age
    show all Students

    node cli.js data examples/students.toki name=Sai age=22

Each run appends a record to Students.sqlite beside the source and prints all records. Remove save to read only. Values are text. Do not commit database files. For PostgreSQL, install pg locally, configure DATABASE_URL in the environment and append --postgres. The driver uses a shared toki_records table and groups rows by collection. Database commands run separately from scripts and the hosted IDE.

## Network access and AI

Set TOKI_TOKEN on the local Node server to require a matching Bearer token. For an exported Worker, configure TOKI_TOKEN separately as a Worker secret. Keep secrets out of source and browser storage. The following commands require permission for the exact origin.

    node cli.js http http://127.0.0.1:3000/api/health --allow=http://127.0.0.1:3000
    node cli.js socket ws://127.0.0.1:9000 --allow=ws://127.0.0.1:9000
    node cli.js ai "Explain a loop" --allow=http://127.0.0.1:11434

HTTP fetches text. Socket reads one message from an existing WebSocket service. AI requires a local Ollama server and TOKI_MODEL set to an installed model. These are CLI tools. No prompt is sent by Studio.

## Android release configuration

For a signed build, append --release after the output APK name. Set TOKI_KEYSTORE to the keystore path, TOKI_ALIAS to its alias, TOKI_STORE_PASS through a private environment, TOKI_APP_ID to a dotted lowercase identifier and TOKI_VERSION_CODE to an increasing positive integer. This path assumes a shared key and store password. Back up your signing key securely. Without --release the compiler uses the disposable test key described earlier. Release signing still requires device and update tests.

## Compiler lab

Choose Workshop → Compiler lab. Open Seed sum, then reopen the lab to inspect the generated JavaScript. The inspector displays text. The Run button uses the standard runtime. Choose View Seed compiler source to study the scanner and emitter. It expects the entire input program as one answer, which the bootstrap command supplies automatically.

    node compiler/bootstrap.js
    node cli.js seed examples/seed.toki

The standard compiler builds Seed first. The resulting compiler reads its own source again. The bootstrap command fails if the two listings differ. Seed is experimental and uses a JavaScript host for input, output, assertions and list and text operations. Keep inputs under 12,000 characters. Use ASCII names, integers, quoted strings, lists, simple assignments, multiline functions, if, while, for, return, assert and say. Avoid type annotations, interpolation, inline blocks, async, pages and servers. Seed delegates operator semantics and variable declarations to JavaScript. Scope, equality, type checking and resource limits can differ. Inspect the output before using it. Only execute trusted programs.

## Numeric WebAssembly

    fn calculate(a: number, b: number)
      return a + b
    end
    say calculate(10, 20)

Choose Export → Save WebAssembly module. The exported run() returns 30. A host can also call calculate(2, 5) to get 7. Use a single final say, numeric assignments and previously defined functions. The name run is reserved for the entry point. The floating-point path supports addition, subtraction, multiplication, division, negation, abs, sqrt, ceil and floor. It follows IEEE floating-point rules, so invalid operations can produce infinity or NaN. See Wasm control flow for supported branches. Avoid recursion, lists, strings and input. The earlier bounded integer loop path still exports run().

## Concurrent tasks

    fn square(n: number)
      return delay(100, n * n)
    end
    say parallel(square, [2, 3, 4, 5])

delay waits a whole number of milliseconds before returning its second argument. The value is evaluated before waiting. parallel applies a one-argument function concurrently and preserves input order. Use up to 64 outstanding tasks. Each delay accepts at most 10 seconds, with a combined budget of 30 seconds. Studio also stops scripts after three seconds. Use the Node CLI for longer runs. Async scripts require the JavaScript runtime. Debugger replay repeats delays.

## Local coding assistant

Open Workshop → Local coding assistant. Enter an installed Ollama model and a question. Ask sends the active file and question to http://127.0.0.1:11434/api/generate on your device. Remove secrets first. The assistant displays text and never executes model suggestions. The browser or server may block local requests from the hosted IDE. Use the CLI with TOKI_MODEL set if the browser cannot connect.

## Responsive websites

Open Atlas journal or Developer portfolio in Examples. Expand the preview to see the wide layout, then use Phone preview. In Workshop → Visual page builder, edit rows or drag them into a new order. Export the website as HTML to run offline.

    site Home
    layout editorial
    theme peach
    brand My journal
    nav About open About
    hero Summer | The coast | Notes from the water.
    art coast
    section Latest
    card 01 | Island walks | Three paths along the cliffs.
    faq When do you publish? | Each month.
    footer Made with Toki

    page About
    layout studio
    theme ink
    title Our story
    button Home open Home

Choose layout editorial, gallery or studio on each page. The optional art coast and art orbit illustrations are CSS shapes. Use a vertical bar to separate the three fields of a hero or card, or the two fields of a FAQ. Use nav Label open Page or nav Label visit https://example.org. Layout commands target HTML.

## Records and recovery

    person = {name: "Siva", scores: [90, 96]}
    say person.name, mean(person["scores"])
    say keys(person), values(person), has(person, "email")
    try
      say person.email
    catch message
      say message
    end

Dictionaries use unique text keys. Write a literal on one line. Use set(list) to remove duplicates. union, intersection and difference take two lists and return ordered lists with unique values. These operations and try/catch require the JavaScript runtime. Catch handles runtime checks such as missing keys, type mismatches and division by zero. Syntax, allocation and loop budget errors stop execution.

## Studio imports and project setup

Create math.toki with a function, then add use "math.toki" on its own line before calling it in another file. Studio expands reviewed files once for Run, compiler inspection and Wasm export. Errors point to the expanded script. Debugger replay also expands imports.

    node cli.js doctor
    node cli.js new journal atlas
    node cli.js web journal/main.toki journal.html

Use forma, atlas, folio, calculator, records or arcade as the template. Choose a new directory name. The records template is a script, so use run instead of web.

## Classes and tuples

Open Student class in Studio or run node cli.js run examples/classes.toki. Declare fields before methods. The constructor takes values in declaration order and checks the field types. Methods read fields directly. Fields are read-only. Method arguments are positional and untyped. Inheritance and mutable instances are unsupported.

    class Student
      name: text
      marks: number
      fn passed() = marks >= 40
    end
    student = Student("Siva", 92)
    say student.name, student.passed()

Tuples group two or more values. Use zero-based indexing. A tuple is immutable and list operations that create new sequences can return ordinary lists. The dict and tuple annotations check the runtime type.

    fn pair<T>(a: T, b: T) = (a, b)
    marks: tuple = pair(92, 97)
    say marks[1]

The first T argument determines the required runtime type for other T arguments in that call. Generic functions accept one uppercase type parameter. This check is shallow and does not examine the types of list elements. Use Studio or the JavaScript CLI for these features.

## Managing Studio projects

Workshop → Find in project searches literal, case-sensitive text across files. Choose a result to jump to its first match on that line. Back up project exports the source files and active filename as JSON. The backup excludes input answers, preferences and history. Keep it private if your code contains sensitive information. Restore project adds files under a new folder. Review and run imported dependencies before the entry file.

Script debugger replays the program to reach each step. Step back reruns earlier instructions. Async timers also replay. The three-second timeout applies to each replay. Breakpoint numbers count lines after expanding imports.

## Gallery and images

    site Prints
    layout gallery
    description Six original digital prints
    brand Forma
    hero Collection | Shape studies | Explore the collection.
    poster Motion | Signal | wave | A repeating curve.
    poster Geometry | Noon | sun | Shadows at midday.

The poster fields are category, title, drawing style and caption. Group up to twelve posters together per page. Choose wave, sun, tide, arch, pulse or moon. Categories produce filter buttons. Each print opens in a dialog with an 800 × 960 PNG download. Exported HTML supports page links through URL fragments, browser history and description metadata.

For your own photography, open Workshop → Website images. Select up to eight JPEG, WebP or PNG files per source file, each at most 3 MB. Use simple filenames without spaces. Choose Insert and replace the alternative text. Example below.

    image portrait.jpg | Designer working at a desk

Images stay in the current tab until reload. Export HTML to embed them, up to 24 MB of encoded image data. Project backups include photos and source up to 64 MB. Restore the backup after reloading to recover photos. With CLI export, place the referenced images beside the HTML file.

## Wasm control flow

Numeric modules accept if and optional else with a single numeric comparison. Branches and repeat blocks may update existing variables. Initialize variables before entering the block and put return or say after the block. Use a literal repeat count from 0 to 100000. Nested repeat blocks are unsupported. See examples/branch.toki for a complete program returning 198.

## Shortcuts for beginners

    let points be 10
    3 times
      add 5 to points
    end
    subtract 2 from points
    calculate points

This prints 23. For a quick result, type 2 + 3 * 4 or = points * 2 after defining points. Show prints plain words. Calculate evaluates an expression. In a website, headline, subtitle and photo are shortcuts for title, text and image. Use go About to open a page called About.

Choose Start a project in the sidebar or Workshop. The six examples include a gallery, journal, calculator and game. Reduce motion in Commands to disable animations. Compiler lab shows expanded script syntax. Its optional type report uses local assignment information and simple expression patterns. Unknown values, function returns, branching and loops can make the report incomplete or inaccurate. Use node cli.js types examples/easy.toki to inspect the same report.

## Fit a line locally

    let hours be [1, 2, 3, 4]
    let scores be [42, 49, 56, 63]
    model = fit(hours, scores)
    say predict(model, 5)

The fitted line predicts 70 for this illustrative dataset. fit returns slope and intercept using ordinary least squares. Give it matching numeric lists with two or more observations and varying inputs. This feature runs in JavaScript. The native runtime also supports set, union, intersection and difference with a comparison budget.

## Local package checks

    node cli.js pack examples/math.toki
    node cli.js packages
    node cli.js lock
    node cli.js verify

The local catalog checks standalone .toki modules in packages. Lock creates toki.lock with SHA-256 digests and refuses to overwrite an existing file. Commit the reviewed lockfile. Verify compares the current files to it. Verification is explicit and does not authenticate publishers or fetch remote packages.

## Package library

Workshop → Package library opens examples of learning, scaling and geometry. Each example installs a bundled module into the browser project. The CLI can list versions with node cli.js registry and install with node cli.js add learning@1.0.0. The public index is /registry.json. Publishing requires maintainer review and a release. Source files, inputs and browser projects stay separate from the catalog.

    use "packages/learning.toki"
    say nearest([[0,1],[9,8]], ["near","far"], [1,2])

learning provides dot, cosine, mse and nearest. nearest picks the first training example with the lowest mean squared distance. scaling provides clamp and normalize. geometry includes distance, lerp and bezier.

## Surface Lab

    site Waves
    layout studio
    theme ink
    headline Ocean
    surface wave

Choose wave, ripple or saddle. Drag the slider or use arrow keys to rotate the height field. The HTML renderer projects a mesh onto a 2D canvas.

## Persistent records

    server Notes
    store /notes

Set TOKI_DB to a writable SQLite path and TOKI_TOKEN to a private, high-entropy bearer secret in your environment. Run node cli.js serve examples/notes-api.toki 3000. Send an authenticated POST with a JSON object to /notes/item to create or replace it. Read it with GET on the same path. The Authorization header uses Bearer followed by a space and the secret. All token holders share access. The sample service binds to loopback. Never put the secret in a public project.

For an exported Worker, apply store.sql to D1, bind the database as DB and configure TOKI_TOKEN as a Worker secret. Missing bindings return 503. Studio's request simulator has no persistent store. The public IDE does not host user databases. Before production, configure TLS, rate limits, separate user authorization, monitoring and backup recovery.

## Interactive line art

    site Flux
    weave Afterglow | ember | 72 | 48

Use weave as the only component on a page. The fields set the artwork title, palette (ember, ocean, iris or citrus), line density from 12 to 120 and amplitude from 0 to 100. Select Animate to start, or change the sliders while paused. Reset restores the original settings. Export PNG opens a 2400 × 1800 snapshot. Choose Save PNG or save the preview image directly.

## Train a two-feature classifier

    node cli.js add perceptron@1.0.0

    use "packages/perceptron.toki"
    model = train([[-1, 0], [1, 0]], [-1, 1], 10)
    say classify(model, [2, 0])

Labels must be -1 or 1. Training stops at a perfect pass or the epoch limit. This small linear model can fail to separate overlapping classes. Evaluate it on unseen data before relying on predictions.

## Share a single-file package

    node cli.js bundle geometry.toki 1.0.0
    node cli.js unbundle geometry@1.0.0.toki.json TRUSTED_SHA256

Share the generated file through a host you control. Replace TRUSTED_SHA256 with the digest obtained independently from the author. Review the code before importing it. The digest checks integrity only. Installation writes into packages and refuses to overwrite existing files. The built-in catalog accepts reviewed contributions.

## Account separation in exported Workers

For a Worker with store routes, bind DB to a D1 database initialized with store.sql. Configure TOKI_USERS as a secret containing a JSON object mapping stable, unique account IDs to distinct randomly generated bearer tokens of 32 to 256 printable non-space ASCII characters. Never reuse account IDs. Rotating a token keeps its records. This mode uses separate buckets and takes precedence over TOKI_TOKEN. Existing shared records are not migrated. Without TOKI_USERS the previous shared token mode remains available.

Optionally bind a rate limiter as TOKI_LIMITER. It checks authenticated requests per account or one shared bucket. Set the limit and period in the hosting configuration. This is a service integration example. Configure edge protection for unauthenticated traffic, monitoring, backups and recovery separately. Studio's public demo does not provision user databases.

## Motion and sculpture

    site Motif
    sculpt Helix | loop | vermilion | A curve in motion.
    sculpt Bloom | flower | cobalt | Six petals in orbit.
    sculpt Fold | knot | jade | One continuous strand.

Use up to three sculptures on a dedicated page. Each line gives a short name (up to ten characters), shape, color and caption. Mix the three shapes and colors above. Drag horizontally to rotate. Play resumes from the current angle. Reduced motion starts playback paused.

    site Launch
    animate spring
    title Your next exhibition
    text A new collection arrives in May.

Use zoom, reveal, spring, slide, rise, fade or none on ordinary pages. Motion is a browser feature. Native page renderers have a smaller set of components.

## Clustering points

    node cli.js add clustering

    use "packages/clustering.toki"
    centres = kmeans([[0,0],[2,2],[8,8],[10,10]], [[0,0],[10,10]], 3)
    say centres
    say clusterIndex([9,8], centres)

Each point has two coordinates. Supply initial centres and one to 100 iterations. An empty group keeps its previous centre. The example returns two centres and assigns the new point to group 1 using zero-based indexing.

## Compiler targets in RC12

    total = 0
    for i in range(5)
      total += i * i
    end
    say total

The numeric WebAssembly target accepts a single literal range bound from 0 to 100000. Indices start at 1. Nested loops remain unsupported. Seed accepts repeat 3 times say 42. Type reports propagate a shared result type when a multi-line function ends with an unconditional return and all observed returns agree.

## Focus timer

    app Interval
    timer 25 | 5 | Deep work

The first two numbers set the focus and break lengths in whole minutes from 1 to 60. The last field names the task and accepts up to 42 characters. Keep timer on its own page. Change the task by editing the text under the digits. Pause and resume preserve elapsed time. Reset and switching modes start a fresh countdown. Completed focus sessions stay in memory until you close, reload or rebuild the preview.

Export the app as HTML to use it offline. The timer checks the clock when you return to a background tab. It does not issue background alarms.
