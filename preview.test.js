const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os")
const {execFileSync}=require("node:child_process")
const {run}=require("./toki"),{studio}=require("./studio"),{routes,serve}=require("./server")
const read=n=>fs.readFileSync("examples/"+n+".toki","utf8")
const trace=[]
assert.equal(run(read("typed"),{trace:(n,a)=>trace.push([n,a])}),"30\n")
assert.deepEqual(trace.at(-1),[2,[["a",10],["b",20]]])
assert.throws(()=>run(read("typed").replace("10",'"x"')),/Expected number/)
assert.equal(studio(read("calculator"))[0].parts.find(p=>p.action==="show").arg,"a + b")
assert.equal(studio(read("arcade"))[0].motion,"rise")
assert.throws(()=>studio("app Home\nimage ../a.png"))
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"toki-data-"))
const cli=(...args)=>execFileSync(process.execPath,[path.resolve("cli.js"),...args],{cwd:dir,encoding:"utf8",stdio:"pipe"})
try{
 fs.writeFileSync(path.join(dir,"students.toki"),read("students"))
 assert.equal(JSON.parse(cli("data","students.toki","name=Sai","age=22")).name,"Sai")
 assert.equal(cli("data","students.toki","name=Sam","age=19").trim().split("\n").length,2)
 cli("pack",path.resolve("examples/math.toki"))
 assert.equal(fs.readFileSync(path.join(dir,"packages/math.toki"),"utf8"),read("math"))
 assert.throws(()=>cli("http","https://example.org"),/Grant this origin/)
}finally{fs.rmSync(dir,{force:true,recursive:true})}
async function test(){
 process.env.TOKI_TOKEN="local-test"
 const server=serve(routes(read("server")),0)
 await require("node:events").once(server,"listening")
 try{
   const url="http://127.0.0.1:"+server.address().port+"/api/health"
   assert.equal((await fetch(url)).status,401)
   assert.equal((await fetch(url,{headers:{authorization:"Bearer local-test"}})).status,200)
 }finally{server.close()}
 console.log("Preview language, data, packages and server access checks passed.")
}
test().catch(e=>{console.error(e);process.exitCode=1})
