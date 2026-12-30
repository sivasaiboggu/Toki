# Toki 1.0 RC4

Write a first program with plain words. Grow it into a script, an app, or an HTTP service.

[Language reference](docs/guide.md) · [Example projects](examples) · [Release checklist](ROADMAP.md)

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

Use Node.js 22.13 or later. The CLI and web build use only Node built-ins. Run commands from the repository root. Use a new output name for each build.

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

The script compiler emits C or C++17 for a system compiler. Desktop page programs use FLTK. Android page programs use Java platform widgets and DEX with a temporary test signature. Servers run in Node or Workers. The WebAssembly target is limited to bounded integer loops.

## Verify a change

```sh
npm test
node verify.js --full
node integration.js --native
```

The last command needs C and C++ compilers. It checks both a numeric loop and a general script against expected output. Verify Android and desktop builds separately on target devices. To install the local VS Code grammar and snippets, copy editor/toki into your VS Code extensions directory and reload the editor.
