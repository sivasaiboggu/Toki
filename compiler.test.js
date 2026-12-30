const assert=require("node:assert/strict")
const fs=require("node:fs")
const {execute,run,wasmProgram,compile}=require("./toki")
const {bootstrap,instantiate,translate,seed}=require("./compiler/bootstrap")
const read=name=>fs.readFileSync("examples/"+name+".toki","utf8")
const stage2=bootstrap()
assert.equal(stage2(seed),run(seed,{ask:()=>seed}))
for(const source of [read("seed"),'say "Hi # there"','x = 5\nwhile x > 1\n x -= 1\nend\nsay x',
 'fn fact(n)\nif n <= 1\nreturn 1\nend\nreturn n * fact(n - 1)\nend\nsay fact(7)']){
  assert.equal(instantiate(translate(source))(""),run(source))
}
assert.equal(instantiate(translate(read("typed")))(""),run(read("typed")))
assert.throws(()=>instantiate(translate('fn inc(x: number) = x + 1\nsay inc("x")'))(""),/Expected number/)
assert.throws(()=>translate('fn data(x: dict) = x'),/Seed/)
const moduleFor=s=>new WebAssembly.Instance(new WebAssembly.Module(wasmProgram(s))).exports
assert.equal(moduleFor(read("typed")).calculate(4,7),11)
assert.equal(moduleFor(read("loop")).run(),67666)
for(let i=1;i<=1000;i++){
 const s="fn scale(a: number, b: number)\n c = a * b\n c += 0.5\n return c\nend\nfn root(n) = sqrt(abs(n))\nx = scale("+i+", -2)\nsay root(x) / 3 + 8 * (x - 2)"
 assert.equal(moduleFor(s).run(),Number(run(s)))
}
for(const s of ['say "text" + 2','say 2\nsay 3','say [1]','fn bad(x) = bad(x)\nsay bad(1)','say unknown','say 2 % 3']){
 assert.throws(()=>wasmProgram(s))
}
async function test(){
 assert.equal((await execute(read("concurrent"))).output,"[4, 9, 16, 25]\n54\n")
 assert.equal((await execute("fn task(n) = delay(4-n,n)\nsay parallel(task,[1,2,3])")).output,"[1, 2, 3]\n")
 await assert.rejects(execute("say delay(-1, 1)"),/whole number/)
 await assert.rejects(execute("fn task(n) = n\nsay parallel(task,range(65))"),/64/)
 await assert.rejects(execute("say delay(10001, 1)"),/budget/)
 assert.throws(()=>compile("say parallel(unknown, [])","async"),/one parameter/)
 assert.equal(execute('say "delay(100,5)"').output,"delay(100,5)\n")
 console.log("Seed bootstrap, 1,000 numeric Wasm comparisons and async checks passed.")
}
test().catch(e=>{console.error(e);process.exitCode=1})
