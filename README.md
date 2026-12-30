# Toki 2.5 alpha 4

## Animate a shape

Open Knot in Examples or type these four lines. Try dragging the shape, pausing it or changing the tint in Scene.

    create knot
    color gold
    morph bloom every 4
    rotate slowly

The preview changes between the starting shape and the target at intervals of 2 to 60 seconds of playback. Choose sphere, ring, wave, helix, knot or bloom. Use gold, coral, ice or lime. Remove the morph line to keep one shape. Reduced motion starts scenes paused. Studio updates the create line when you select a shape in the preview. Export HTML to keep the animation and its controls.

## Training a linear model

Install the module with node cli.js add regression in a project folder. Use small, normalized inputs. Each training pass updates the intercept and one coefficient per feature. Scores on training data alone cannot establish accuracy on new cases.

    use "packages/regression.toki"
    xs = [[0,0],[1,0],[0,1],[1,1]]
    ys = [1,3,4,6]
    model = trainLinear(xs,ys,0.12,100)
    say forecast(model,[2,2])
    say rmse(model,xs,ys)

The prediction should be close to 11. rmse returns the root mean square error. A smaller rate can help when the predictions grow too large.

## Surface lighting

Run node cli.js add mesh to install three-dimensional vector operations. Vertex order sets the face direction. Identical or collinear points cannot define a surface normal.

    use "packages/mesh.toki"
    face = normal3([0,0,0],[1,0,0],[0,1,0])
    say diffuse3(face,[0,0,1])
    say diffuse3(face,[0,0,-1])

These lines print 1 and 0. Use cross3 for a cross product and unit3 for a unit vector.

## Recovery drill

Run node cli.js drill catalog.sqlite to take a snapshot and restore it in a temporary folder. The command checks the schema, SQLite integrity, package digests and file checksum, then reports backup and restore times in milliseconds. Temporary copies are removed. This checks local recovery only. Keep a separate durable backup.

Write a first program with plain words. Grow it into a script, an app, or an HTTP service.

[Language reference](docs/guide.md) · [Example projects](examples) · [Release checklist](ROADMAP.md)

[Open Studio](https://toki-studio.idealnook65.chatgpt.site) · [Download the offline IDE](https://toki-studio.idealnook65.chatgpt.site/offline.html)

## Run a script in hosted WebAssembly

Open **Workshop → Compiler lab → Run script in WebAssembly** or use Node 24 locally.

```sh
node cli.js run-wasm examples/classes.toki
node cli.js wasm-hosted examples/classes.toki classes.wasm
node cli.js types examples/classes.toki
node parity.test.js
```

The [parser and binary assembler](compiler/frontend.toki) are written in Toki. The bootstrap rebuilds their Wasm module and checks byte equality. The [hosted target](docs/guide.md#hosted-webassembly) uses a matching Toki runtime. Seed scans the compiler frontend and bounded ASCII scripts. JavaScript still handles fallback scanning, validation, instruction selection and runtime services. Async programs need JSPI.

Alpha 3 also adds class and generic type inference, [multiclass classification and graphics transforms](docs/guide.md#classification-and-graphics), [SQLite recovery](docs/guide.md#database-recovery) and a foreground check for signed Android builds. See the [remaining release checks](ROADMAP.md) before using this preview in production.

## Live scene editing

[Try Helix](https://toki-studio.idealnook65.chatgpt.site/helix) · [Publisher accounts](https://toki-studio.idealnook65.chatgpt.site/?publisher=1) · [Database health](https://toki-studio.idealnook65.chatgpt.site/health)

Open **Helix** in Studio and change the shape, color and speed below the editor. The scene morphs as its source changes. Reset restores the last run.

```toki
create helix
color ice
rotate slowly
follow mouse
```

Alpha 2 adds text-only UTF-8 WebAssembly modules, branch-aware type reporting, a reproducible Seed bootstrap, a small trainable neural network and an Android device check. Publishers can register an ID and publish bundle digests. Catalog additions remain reviewed. See the [guide](docs/guide.md) for supported syntax and limits.

## 2.5 alpha 1

[Prism](https://toki-studio.idealnook65.chatgpt.site/prism) · [Drift](https://toki-studio.idealnook65.chatgpt.site/drift) · [Volley](https://toki-studio.idealnook65.chatgpt.site/volley) · [Source archive](https://toki-studio.idealnook65.chatgpt.site/toki-source.zip)

This preview adds visual editing, script and server syntax, compiler improvements and portable exports. Stable 2.5 is still in development. Check the [release checklist](ROADMAP.md) before choosing a target.

Open **Prism** in Studio. Under **Workshop → Motion timeline**, choose a page, adjust its entrance, drag the playhead and apply the change back to the source. Use **Export** to capture a PNG or record six seconds of a canvas in a compatible browser. Recording includes only that canvas and has no audio.

```toki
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
```

A short program can also start directly with a shape.

```toki
create sphere
color coral
rotate slowly
follow mouse
```

Use Node.js 22.16 or later for the CLI. These commands create fresh output directories.

```sh
node cli.js new demo prism
node cli.js pwa demo/main.toki site-output
node cli.js ios demo/main.toki ios-project
node cli.js macos demo/main.toki mac-project
```

The Apple targets generate SwiftUI and WebKit projects for XcodeGen. Build and sign on macOS. The web export includes an offline service worker. See the [guide](docs/guide.md) for deployment, async workers, typed APIs, the moderated registry and neural inference.

## Motion in one line

    particles

[Open Pulse](https://toki-studio.idealnook65.chatgpt.site/pulse) and drag to rotate. Switch between Sphere, Ring and Wave or pause playback. Try `particles ring ice` or `particles wave coral`. The default is a lime sphere. The longer form `particles sphere | lime` still works. Give particles a page of their own.

Start a regular page with its title. Studio uses it as the page name.

    title Hello
    animate flip 700 90
    text Welcome to my page.

The optional numbers set the animation duration (100–3000 ms) and delay between elements (0–400 ms). Try `animate bounce` or `animate sweep`. Reduced motion skips entrances and starts Pulse paused.

## Build a focus timer

[Open Interval](https://toki-studio.idealnook65.chatgpt.site/interval) · [View source](examples/interval.toki)

```toki
app Interval
timer 25 | 5 | Deep work
```

Choose **Interval** in Studio and edit the task under the digits. The dial shows the remaining time. The session log lasts for the current page. Use **Export → Save website or app as HTML** to run it offline.

## Build an animated gallery

[Open Motif](https://toki-studio.idealnook65.chatgpt.site/motif) · [Open the example source](examples/motif.toki)

```toki
site Motif
sculpt Helix | loop | vermilion | A curve in motion.
sculpt Bloom | flower | cobalt | Six petals in orbit.
sculpt Fold | knot | jade | One continuous strand.
```

Choose **Motif** in Studio. Drag the artwork to turn it, switch sculptures or pause playback. Export the page as standalone HTML. On the command line, run `node cli.js new gallery motif` and then `node cli.js web gallery/main.toki gallery.html`.

RC12 adds spring, zoom and reveal entrances for ordinary pages, inline repetition in Seed, bounded numeric range loops in WebAssembly, type reports for explicit function returns, and [two-dimensional clustering](registry/clustering.toki). The [package index](https://toki-studio.idealnook65.chatgpt.site/registry.json) lists reviewed modules. See [release scope](ROADMAP.md#rc12-verification-scope).

## Make a print with RC11

[Open Flux](https://toki-studio.idealnook65.chatgpt.site/flux) · [View the Toki source](examples/flux.toki)

```toki
site Flux
weave Afterglow | ember | 72 | 48
```

Choose **Flux** in Studio. Change `ember` to `ocean`, drag the sliders, then choose **Export PNG** to preview the current frame. The generated page works offline.

RC11 adds a trainable [perceptron](registry/perceptron.toki), shareable package bundles, per-account storage in exported Workers, stricter numeric WebAssembly checks and improved type reports. See the [guide](docs/guide.md) and [verification limits](ROADMAP.md#rc11-verification-scope).

## RC10 developer preview

[Download source](https://toki-studio.idealnook65.chatgpt.site/toki-source.zip) · [Surface Lab](https://toki-studio.idealnook65.chatgpt.site/surface) · [Package index](https://toki-studio.idealnook65.chatgpt.site/registry.json) · [Contributing](CONTRIBUTING.md) · [MIT license](LICENSE)

Open **Workshop → Package library** to run a module example in the browser. Use **Surface Lab** to rotate a mesh. The CLI installs the same modules offline.

```sh
node cli.js registry
node cli.js add learning@1.0.0
node cli.js lock
node cli.js verify
```

RC10 also adds a [persistent records API](docs/guide.md#persistent-records), numeric WebAssembly reductions on literal lists, Seed repeat blocks and expression functions, and type reports for typed calls and simple expression functions. See [remaining limitations](ROADMAP.md).

## Start a project in RC9

Choose **Start a project → Easy math** in Studio and press Run. Change 5 to 10 to see the result change from 23 to 38.

```toki
let points be 10
3 times
  add 5 to points
end
subtract 2 from points
calculate points
```

For a quick calculation, enter just `2 + 3 * 4`. In **Workshop → Compiler lab**, inspect the expanded syntax or get a preliminary type report without running the script. **Commands → Reduce motion** disables Studio animations.

The [prediction example](examples/predict.toki) fits a line locally in JavaScript. Native builds now support [set operations](examples/sets.toki). The [CLI guide](docs/guide.md#local-package-checks) explains local module checks.

## Build an interactive gallery with RC8

[Open Forma](https://toki-studio.idealnook65.chatgpt.site/forma) · [View source](examples/forma.toki)

In Studio, choose **Forma prints**, select a category and open a print. Each poster has an 800 × 960 PNG download. The exported gallery runs offline.

```toki
site Forma
layout gallery
description A collection of geometric prints.
brand Forma
hero Print archive | Shape studies. | Explore the collection.
poster Motion | Signal | wave | A single frequency folds back into itself.
poster Geometry | Noon | sun | A study of shadows.
footer Independent print studio
```

Choose **Workshop → Website images** to embed your own photos. Add an image after a hero to create a split layout on wide screens. Export HTML before reloading the tab. Project backups include photos up to a total backup size of 64 MB.

```sh
node cli.js new prints forma
node cli.js web prints/main.toki gallery.html
node cli.js wasm examples/branch.toki fare.wasm
```

[Gallery and image limits](docs/guide.md#gallery-and-images) · [Numeric control flow](docs/guide.md#wasm-control-flow)

## New in RC7

Choose **Student class** in Studio or run `node cli.js run examples/classes.toki`. The example prints `Siva true` and `(92, 97)`.

```toki
class Student
  name: text
  marks: number
  fn passed() = marks >= 40
end

fn pair<T>(a: T, b: T) = (a, b)
student = Student("Siva", 92)
say student.name, student.passed()
say pair(student.marks, 97)
```

Classes have read-only typed fields and positional methods. Tuples and single-parameter generics use runtime checks. These features target JavaScript in Studio and Node. [Read the language limits](docs/guide.md#classes-and-tuples).

In **Workshop**, search across files, download a project backup or restore one into a separate folder. The debugger now expands imports and replays async programs. **Step back** reruns the script to the previous step. [Project guide](docs/guide.md#managing-studio-projects).


## Build a website with RC6

[Preview Atlas](https://toki-studio.idealnook65.chatgpt.site/atlas) · [Preview portfolio](https://toki-studio.idealnook65.chatgpt.site/folio)

Open **Atlas journal** or **Developer portfolio** in Studio. Change the text in the editor or reorder sections in Workshop → Visual page builder. Choose Export → Save website or app as HTML. The included artwork works offline.

```toki
site Home
layout editorial
theme peach
brand Atlas
hero Field notes | Above the tide | Stories from the coast.
art coast
section Latest
card 01 | Island walks | Three trails along the cliffs.
faq When is the next issue? | In spring.
footer Made with Toki
```

```sh
node cli.js doctor
node cli.js new journal atlas
node cli.js web journal/main.toki journal.html
node cli.js run examples/records.toki
```

RC6 adds [dictionaries and error handling](docs/guide.md#records-and-recovery), list-based set operations and local Studio imports. These collection and recovery features run on the JavaScript backend. See [website commands](docs/guide.md#responsive-websites) and [portfolio source](examples/folio.toki).

## Compiler lab and concurrency in RC5

In **Workshop → Compiler lab**, open **Seed sum**. It prints 11. Reopen the lab and choose **Inspect Seed** to see the JavaScript generated by a compiler written in Toki. The [Seed source](compiler/seed.toki) can compile itself. The standard compiler still handles the full language.

Open **Concurrent squares** to run four tasks. Results keep their input order.

```toki
fn square(n: number)
  return delay(100, n * n)
end
values = parallel(square, [2, 3, 4, 5])
say values
say sum(values)
```

The output is `[4, 9, 16, 25]` followed by `54`. Async scripts run in Studio and the Node CLI. For WebAssembly, open **Numeric functions** and use **Export → Save WebAssembly module**.

```sh
node compiler/bootstrap.js
node cli.js seed examples/seed.toki
node cli.js run examples/concurrent.toki
node cli.js wasm examples/typed.toki calculate.wasm
node -e "WebAssembly.instantiate(require('fs').readFileSync('calculate.wasm')).then(({instance})=>console.log(instance.exports.calculate(10,20)))"
```

The bootstrap check compares two compiler generations byte for byte. The seed command prints a JavaScript listing that depends on the [host library](compiler/bootstrap.js). See the [RC5 limitations](docs/guide.md#compiler-lab) before choosing a target.

**Workshop → Local coding assistant** sends the selected context and your question to Ollama on your device only when you press Ask. It requires a locally installed model and permission for the Studio origin. Model replies are displayed for review.

## Start in Studio

Open dist/index.html offline or run `node build.js` to regenerate it. Choose First words and press Run.

```toki
show Hello, world!
count to 5
repeat 2 show Go!
```

Create a second file to try an interactive app. Select Preview, then press Six twice.

```toki
app Cricket
title Practice
score Runs
button Six +6
button Restart reset
```

Open Guide → Reference and build instructions to search the manual. Select My API to try requests entirely in the browser. Download a backup of your source before clearing browser storage.

## Develop locally

Use Node.js 22.16 or later. The CLI and web build use only Node built-ins. Run commands from the repository root. Use a new output name for each build.

```sh
node cli.js run examples/native.toki
node cli.js web examples/pocket-pet.toki pet.html
node cli.js serve examples/server.toki 3000
```

Visit http://127.0.0.1:3000/api/hello/Sai while the server runs. Stop it with Ctrl+C. To generate a standalone Worker, run `node cli.js worker examples/server.toki api.mjs`. To bundle the IDE, docs and sample API together, run `node build-worker.js`. The resulting ES module is dist/server/index.js.

## Compile locally

Read the [toolchain requirements](docs/guide.md#native-compilation) before building. Only run trusted code.

```sh
node cli.js build examples/native.toki demo
node cli.js desktop examples/pocket-pet.toki pet
node cli.js android examples/pocket-pet.toki pet.apk
```

The script compiler emits C or C++17 for a system compiler. Desktop page programs use FLTK. Android page programs use Java platform widgets and DEX with a temporary test signature. Servers run in Node or Workers. The WebAssembly target supports bounded integer loops and straight-line numeric functions.

## Verify a change

```sh
npm test
node verify.js --full
node integration.js --native
```

The last command needs C and C++ compilers. It checks both a numeric loop and a general script against expected output. Verify Android and desktop builds separately on target devices. To install the local VS Code grammar and snippets, copy editor/toki into your VS Code extensions directory and reload the editor.
