const assert=require("node:assert/strict")
const fs=require("node:fs"),os=require("node:os"),path=require("node:path")
const {once}=require("node:events")
const {run,compile,wasmProgram}=require("./toki")
const {instantiate,translate}=require("./compiler/bootstrap")
const {routes,serve,workerSource}=require("./server")
const {registry}=require("./registry")
const read=file=>fs.readFileSync(file,"utf8")
for(const s of [read("examples/easy.toki"),"fn twice(x) = x * 2\nsay twice(4)"])assert.equal(instantiate(translate(s))(""),run(s))
for(const op of ["mean","sum","min","max"]){
 const s="fn calc(a: number) = "+op+"([a, -1, 5, 10])\nsay calc(2)"
 assert.equal(new WebAssembly.Instance(new WebAssembly.Module(wasmProgram(s))).exports.run(),Number(run(s)))
}
assert.throws(()=>compile('fn twice(a:number) = a*2\nx = twice("hi")',"js",[]),/expects number/)
const report=[]
compile("fn twice(a:number) = a*2\nx = twice(2)","js",report)
assert.match(report[0],/number/)
const modules=Object.fromEntries(registry().map(x=>[x.name,x.source]))
assert.equal(run(modules.learning+'say nearest([[0,1],[9,8]],["near","far"],[1,2])\nsay cosine([1,0],[0,1])'),"near\n0\n")
assert.equal(run(modules.geometry+"say bezier(0,8,0,0.5)"),"4\n")
assert.equal(run(modules.scaling+"say normalize([5,10,15])"),"[0, 0.5, 1]\n")
async function test(){
 const table=routes(read("examples/notes-api.toki"))
 const worker=(await import("data:text/javascript;base64,"+Buffer.from(workerSource(table)).toString("base64"))).default
 assert.equal((await worker.fetch(new Request("https://example.org/notes/a"))).status,503)
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"toki-db-"))
 process.env.TOKI_DB=path.join(tmp,"notes.sqlite")
 process.env.TOKI_TOKEN="test-only"
 try{
   for(const first of [true,false]){
     const server=serve(table,0)
     await once(server,"listening")
     try{
       const url="http://127.0.0.1:"+server.address().port+"/notes/item"
       const headers={Authorization:"Bearer test-only"}
       assert.equal((await fetch(url)).status,401)
       if(first){
         assert.equal((await fetch(url,{headers})).status,404)
         assert.equal((await fetch(url,{headers,method:"POST",body:'{"ok":true}'})).status,200)
       }
       assert.deepEqual(await (await fetch(url,{headers})).json(),{ok:true})
     }finally{await new Promise(resolve=>server.close(resolve))}
   }
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
 console.log("Seed, Wasm reductions, types, library and persistent API tests passed.")
}
test().catch(e=>{console.error(e.message.slice(0,300));process.exitCode=1})
