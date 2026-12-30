const assert=require("node:assert/strict")
const fs=require("node:fs")
const {run,compile,wasmProgram}=require("./toki")
const {translate,instantiate}=require("./compiler/bootstrap")
const {studio}=require("./studio")
const {routes,workerSource}=require("./server")
const read=p=>fs.readFileSync(p,"utf8")
const src=read("examples/flux.toki")
assert.equal(studio(src)[0].parts[0].fields[0],"Afterglow")
for(const bad of ["ember | NaN | 50","ocean | 121 | 0","unknown | 12 | 0","iris | 12 | 10\ntitle Test"])
  assert.throws(()=>studio("site Sample\nweave Test | "+bad),/weave/)
const classifier=read("registry/perceptron.toki")
assert.equal(run(classifier+'w=train([[-1,0],[1,0]],[-1,1],10)\nsay classify(w, [3,0]), classify(w, [-2,0])'),"1 -1\n")
for(const s of ["print 1.25 + 4.75","fn half(x) = x * 0.5\nsay half(3)"])
  assert.equal(instantiate(translate(s))(""),run(s))
const report=[]
compile('fn greeting(x:text) = "Hi " + x\nmessage = greeting("there") + "!"',"js",report)
assert.match(report.join(" "),/text/)
assert.throws(()=>compile('x = 1 + "hi"',"js",[]),/Cannot add/)
for(const expr of ["1 / x","sqrt(x - 1)","0 / x"]){
  const module=new WebAssembly.Instance(new WebAssembly.Module(wasmProgram("fn checked(x) = "+expr+"\nsay checked(2)")))
  assert.throws(()=>module.exports.checked(0),WebAssembly.RuntimeError)
}
async function users(){
  const code=workerSource(routes(read("examples/notes-api.toki")))
  const worker=(await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"))).default
  const a="a".repeat(32),b="b".repeat(32),db=new Map()
  const env={TOKI_USERS:JSON.stringify({alice:a,bob:b}),DB:{prepare:()=>({bind:(bucket,id,value)=>({
    run:()=>db.set(bucket+id,{payload:value}),first:()=>db.get(bucket+id)
  })})}}
  const send=async(key,body)=>worker.fetch(new Request("https://example.org/notes/x",{method:body?"POST":"GET",body,headers:{Authorization:"Bearer "+key}}),env)
  assert.equal((await send("unknown")).status,401)
  assert.equal((await send(a,'{"a":1}')).status,200)
  assert.equal((await send(b)).status,404)
  assert.deepEqual(await (await send(a)).json(),{a:1})
  env.TOKI_LIMITER={limit:({key})=>({success:key!=="alice"})}
  assert.equal((await send(a)).status,429)
  env.TOKI_USERS="{}"
  assert.equal((await send(b)).status,503)
}
users().then(()=>console.log("RC11 checks passed"))
const {execFileSync}=require("node:child_process")
const tmp=fs.mkdtempSync(require("node:path").join(require("node:os").tmpdir(),"toki-share-"))
try{
  const cli=(...args)=>execFileSync(process.execPath,[__dirname+"/cli.js",...args],{cwd:tmp,encoding:"utf8",stdio:"pipe"})
  const [name,pin]=cli("bundle",__dirname+"/registry/perceptron.toki","1.0.0").trim().split(" ")
  assert.throws(()=>cli("unbundle",name,"bad"),/digest/)
  cli("unbundle",name,pin)
  assert.equal(read(tmp+"/packages/perceptron.toki"),classifier)
  assert.throws(()=>cli("unbundle",name,pin),/EEXIST/)
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
