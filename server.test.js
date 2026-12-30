"use strict"
const assert=require("node:assert/strict")
const {routes,serve,workerSource}=require("./server")
const fs=require("node:fs")
async function main(){
  const source=fs.readFileSync("examples/server.toki","utf8")
  const table=routes(source)
  for(const invalid of ["get /a json bad","get /:a/:a text x","get / text a\nget / text b","delete / text bye"])assert.throws(()=>routes("server Demo\n"+invalid))
  const handler=(await import("data:text/javascript;base64,"+Buffer.from(workerSource(table)).toString("base64"))).default
  const server=serve(table,0)
  await require("node:events").once(server,"listening")
  try{
    const root="http://127.0.0.1:"+server.address().port
    for(const request of [req=>handler.fetch(req),req=>fetch(req)]){
      const get=path=>request(new Request(root+path))
      const post=(path,body)=>request(new Request(root+path,{method:"POST",body}))
      assert.equal(await (await get("/api/hello/Sai")).text(),"Hello, Sai!")
      assert.deepEqual(await (await get("/api/search?q=%22Hi%22")).json(),{term:'"Hi"'})
      assert.equal((await get("/missing")).status,404)
      assert.equal((await get("/api/greet")).status,405)
      assert.equal((await post("/api/greet","no")).status,400)
      assert.equal((await post("/api/greet","x".repeat(17000))).status,413)
      assert.deepEqual(await (await post("/api/greet",'{"name":"Sai"}')).json(),{message:"Welcome, Sai!"})
      assert.equal((await get("/api/health")).status,200)
    }
  }finally{server.close();server.closeAllConnections()}
  console.log("Node HTTP and Worker route tests passed.")
}
main().catch(e=>{console.error(e);process.exitCode=1})
