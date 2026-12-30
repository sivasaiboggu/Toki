const assert=require("node:assert/strict")
const fs=require("node:fs")
require("./build-worker")
async function test(){
 const worker=(await import("data:text/javascript;base64,"+fs.readFileSync("dist/server/index.js").toString("base64"))).default
 const get=(path,options)=>worker.fetch(new Request("https://example.org"+path,options))
 for(const [path,name] of [["/","index"],["/docs","docs"]])
   assert.equal(await (await get(path)).text(),fs.readFileSync("dist/"+name+".html","utf8"))
 for(const path of ["/forma","/atlas","/folio"])assert.match(await (await get(path)).text(),/className="paper /)
 assert.equal((await get("/missing")).status,404)
 assert.equal((await get("/",{method:"POST"})).status,405)
 assert.equal(await (await get("/api/hello/Sai")).text(),"Hello, Sai!")
 assert.deepEqual(await (await get("/api/health")).json(),{ok:true,language:"Toki"})
 assert.deepEqual(await (await get("/api/greet",{method:"POST",headers:{"Content-Type":"application/json"},body:'{"name":"Sai"}'})).json(),{message:"Welcome, Sai!"})
 console.log("Studio, documentation and API Worker passed.")
}
test().catch(e=>{console.error(e.message.slice(0,600));process.exitCode=1})
