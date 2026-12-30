"use strict"
const assert=require("node:assert/strict")
const fs=require("node:fs"),path=require("node:path"),os=require("node:os")
const {once}=require("node:events")
const {run,compile,wasmProgram}=require("./toki")
const {studio,web}=require("./studio")
const {routes,serve,workerSource}=require("./server")
const portable=require("./portable")
const read=f=>fs.readFileSync(f,"utf8")
const prism=read("examples/prism.toki")
const pages=studio(prism)
assert.equal(pages[0].letters,true)
assert.equal(pages[0].scroll,true)
assert.equal(pages[0].parts.find(p=>p.op==="button").arg,"Programme")
assert.equal(studio('website Test\nbackground black\nheading "Light"\nanimate everything smoothly')[0].theme,"ink")
assert.throws(()=>studio("site A\nshader arbitrary"))
assert.throws(()=>studio("site A\nshader aurora\nshader ember"))
const html=web(prism,read("paper.css"))
assert.match(html,/gl_FragColor/)
new Function(html.split("<script>")[1].split("</script>")[0])
assert.equal(run("ask first number\nask second number\ncalculate first + second",{ask:x=>x==="first"?"2":"5"}),"7\n")
const types=[]
compile('fn same<T>(x:T) = x\na={name:"Sai",scores:[3,4]}\nb=same(a.name)\nc=a.scores[0]',"js",types)
assert.match(types.join(" "),/b · text.*c · number/)
const wasm=s=>new WebAssembly.Instance(new WebAssembly.Module(wasmProgram(s))).exports.run()
for(let n=0;n<100;n++){
 const s="i=0\nx=0\nwhile i < "+n+"\ni+=1\nx+=i\nend\na=[x, i, -2.5]\nsay len(a)+sum(a)+mean(a)+max(a)+min(a)+a[0]"
 assert.equal(wasm(s),Number(run(s)))
}
assert.throws(()=>wasm("x=0\nwhile x==0\nx+=0\nend\nsay x"),WebAssembly.RuntimeError)
assert.throws(()=>wasm("a=[1]\nsay a[1]"))
assert.equal(wasm("fn f(a)\nx=[a,a*2]\nreturn sum(x)\nend\nsay f(4)"),12)
assert.equal(run(read("registry/neural.toki")+"say forward([1,0], [[[1,-1,0],[-1,1,0]],[[1,1,0]]])\nsay argmax([2,8,1])"),"[1]\n1\n")
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"toki-alpha-"))
async function check(){
 for(const target of ["ios","macos","pwa"]){
   const out=path.join(dir,target)
   portable(target,prism,out)
   assert.match(read(path.join(out,"index.html")),/Prism/)
   if(target==="pwa"){
     new Function(read(path.join(out,"sw.js")))
     assert.equal(JSON.parse(read(path.join(out,"manifest.webmanifest"))).name,"Prism")
   }else assert.match(read(path.join(out,"App.swift")),/WKWebView/)
   assert.throws(()=>portable(target,prism,out))
 }
 const table=routes(read("examples/tickets.toki"))
 const worker=(await import("data:text/javascript;base64,"+Buffer.from(workerSource(table)).toString("base64"))).default
 const db=new (require("node:sqlite").DatabaseSync)(":memory:")
 db.exec(read("store.sql"))
 const DB={prepare:sql=>({bind:(...args)=>({first:()=>db.prepare(sql).get(...args),run:()=>({meta:db.prepare(sql).run(...args)})})})}
 process.env.TOKI_TOKEN="alpha-test";process.env.TOKI_DB=path.join(dir,"test.sqlite")
 const server=serve(table,0)
 try{
   await once(server,"listening")
   const base="http://127.0.0.1:"+server.address().port
   for(const send of [r=>worker.fetch(r,{DB,TOKI_TOKEN:"alpha-test"}),r=>fetch(r)]){
     const request=(method,body,route="/tickets/1")=>send(new Request(base+route,{method,body,headers:{Authorization:"Bearer alpha-test"}}))
     assert.equal(await (await request("GET",undefined,"/hello")).text(),"Hello from Toki")
     assert.equal((await request("POST",'{"title":4,"priority":1,"open":true}')).status,422)
     assert.equal((await request("POST",'{"title":"ok","priority":1,"open":true}')).status,200)
     assert.equal((await (await request("GET")).json()).title,"ok")
     assert.equal((await request("DELETE")).status,200)
     assert.equal((await request("GET")).status,404)
     assert.equal((await request("DELETE")).status,404)
   }
 }finally{server.close();db.close()}
 console.log("2.5 alpha motion, types, neural inference, 100 Wasm comparisons, portable projects and typed stores passed.")
}
check().finally(()=>fs.rmSync(dir,{recursive:true,force:true})).catch(e=>{console.error(e);process.exitCode=1})
async function checkHub(){
 const hub=require("./hub")(":memory:")
 const key="a".repeat(32),server=hub.server({test:key})
 server.listen(0,"127.0.0.1")
 await once(server,"listening")
 try{
   const base="http://127.0.0.1:"+server.address().port
   const submit=token=>fetch(base+"/submit",{method:"POST",headers:{Authorization:"Bearer "+token},body:JSON.stringify({name:"demo",version:"1.0.0",source:"fn twice(x) = x * 2"})})
   assert.equal((await submit("wrong")).status,401)
   const {digest}=await (await submit(key)).json()
   assert.equal(hub.pending()[0].digest,digest)
   const get=()=>fetch(base+"/test/demo@1.0.0")
   assert.equal((await get()).status,404)
   assert.equal((await submit(key)).status,409)
   hub.review(digest,"approve")
   const blob=await (await get()).text()
   assert.equal(require("node:crypto").createHash("sha256").update(blob).digest("hex"),digest)
   hub.review(digest,"revoke")
   assert.equal((await get()).status,404)
   assert.throws(()=>hub.review(digest,"approve"))
   console.log("Publisher authentication, review, immutable versions and revocation passed.")
 }finally{server.close();hub.close()}
}
checkHub().catch(e=>{console.error(e);process.exitCode=1})
const ball={x:400,y:407,vx:0,vy:240,score:0}
const {volleyStep}=require("./studio")
volleyStep(ball,400,1/120)
assert.equal(ball.score,1)
assert(ball.vy<0)
Object.assign(ball,{y:407,vy:240})
for(let n=0;n<55;n++)volleyStep(ball,100,1/120)
assert(ball.over)
assert.equal(studio(read("examples/volley.toki"))[0].parts.at(-1).goal,5)
const drift=studio(read("examples/drift.toki"))[0].parts[0]
assert.deepEqual(drift.fields,["sphere","coral"])
assert(drift.follow&&drift.speed<1)
assert.throws(()=>studio("create ring\ncolor pink"))
assert.equal(wasm("a=[10,20,30]\ns=0\nfor i in range(3)\ns+=a[i-1]\nend\nsay s"),60)
for(const index of ["-1","2","0.5"])assert.throws(()=>wasm("a=[1,2]\ni="+index+"\nsay a[i]"),WebAssembly.RuntimeError)
assert.equal(run("ask first number\nask second number\nshow first + second",{ask:()=>"3"}),"6\n")
async function pools(){
 const {execute}=require("./toki")
 assert.equal((await execute("fn inc(x) = x+1\nsay sum(parallel(inc,range(100),3))")).output,"5150\n")
 await assert.rejects(execute("fn inc(x)=x+1\nsay parallel(inc,[1],0)"),/parallel workers/)
 const controller=new AbortController()
 const waiting=execute("say delay(5000,1)",{signal:controller.signal})
 controller.abort()
 await assert.rejects(waiting,{name:"AbortError"})
}
pools().catch(e=>{console.error(e);process.exitCode=1})
const publish=require("./publish")
assert.throws(()=>publish(prism,"--invalid"))
let staged
publish(prism,"test-site",(cmd,args,opts)=>{
  assert.equal(cmd,"wrangler")
  assert.deepEqual(args,["pages","deploy","public","--project-name","test-site"])
  staged=opts.cwd
  assert.deepEqual(fs.readdirSync(path.join(staged,"public")).sort(),["icon.svg","index.html","manifest.webmanifest","sw.js"])
  return {status:0}
})
assert(!fs.existsSync(staged))
