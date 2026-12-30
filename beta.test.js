"use strict"
const fs=require("node:fs"),assert=require("node:assert/strict")
const read=f=>fs.readFileSync(f,"utf8")
const seed=require("./compiler/bootstrap")
seed.bootstrap()
assert(!require.cache[require.resolve("./toki")])
const {compile,wasmProgram,run}=require("./toki")
assert.equal(run(seed.seed,{ask:()=>seed.seed}),read("compiler/stage0.txt"))
const {studio,web,particleField}=require("./studio")
assert.equal(studio(read("examples/helix.toki"))[0].parts[0].fields[0],"helix")
assert.match(web(read("examples/helix.toki"),""),/root.updateScene/)
let dots=0
particleField({beginPath(){},moveTo(){},arc(x,y){assert(Number.isFinite(x+y));dots++},fill(){}},.8,[0,0,0,1],"ice")
assert(dots>4000)
for(const count of [0,1,2,17,80]){
 const s='x="🌱 # " + "Toki"\nrepeat '+count+'\nsay x + "!"\nend\nsay "సాయి"'
 const e=new WebAssembly.Instance(new WebAssembly.Module(wasmProgram(s))).exports
 for(let trial=0;trial<2;trial++)assert.equal(new TextDecoder().decode(new Uint8Array(e.memory.buffer,0,e.run())),run(s))
}
assert.throws(()=>new WebAssembly.Instance(new WebAssembly.Module(wasmProgram('repeat 65000\nsay "x"\nend'))).exports.run(),WebAssembly.RuntimeError)
const report=[]
compile('fn point(x:number)={x:x}\na=point(2).x\nb=(1,"ok")\nc=b[1]\nif true\na="hi"\nend\nd=a\nfor z in [1,2]\nv=z\nend',"js",report)
for(const row of ["a · number","c · text","d · unknown","v · number"])assert(report.some(r=>r.endsWith(row)),row)
const network=read("registry/backprop.toki")+'model=learn([[1,0,0],[-1,0,0]],[-1,0,1],[1,0,1],0.08,120)\nsay estimate(model,1)'
assert(Math.abs(Number(run(network))-1)<.001)
async function check(){
 const db=new (require("node:sqlite").DatabaseSync)(":memory:")
 for(const file of fs.readdirSync("drizzle").filter(n=>n.endsWith(".sql")).sort())db.exec(read("drizzle/"+file))
 const adapter={prepare(sql){
   const st=(...args)=>({first:()=>db.prepare(sql).get(...args),all:()=>({results:db.prepare(sql).all(...args)}),run:()=>({meta:db.prepare(sql).run(...args)})})
   return {...st(),bind:st}
 }}
 const handler=require("./publishers")
 const call=(path,user,payload,origin="https://test.invalid")=>{
   const body=JSON.stringify(payload),headers=user?{"oai-authenticated-user-id":user}:{}
   if(body)Object.assign(headers,{Origin:origin,"X-Toki-Publisher":"1","Content-Length":String(Buffer.byteLength(body))})
   return handler(new Request("https://test.invalid/"+path,{method:body?"POST":"GET",body,headers}),adapter)
 }
 assert.equal((await call("health")).status,200)
 assert.equal((await call("publishers/me")).status,401)
 assert.equal((await call("publishers/enroll","A",{},"https://other.invalid")).status,403)
 const enroll=async user=>(await (await call("publishers/enroll",user,{})).json()).publisher
 const id=await enroll("A")
 assert(id&&id===await enroll("A")&&id!==await enroll("B"))
 const entry={name:"alpha",version:"1.0.0",digest:"a".repeat(64)}
 assert.equal((await call("publishers/claim","A",entry)).status,200)
 assert.equal((await call("publishers/claim","A",entry)).status,409)
 const verify=async()=> (await call("publishers/verify/"+entry.digest)).json()
 assert.deepEqual(await verify(),{...entry,publisher:id,withdrawn:0})
 assert.equal((await call("publishers/withdraw","B",entry)).status,404)
 assert.equal((await call("publishers/withdraw","A",entry)).status,200)
 assert.equal((await verify()).withdrawn,1)
 db.close()
 console.log("Seed bootstrap, Wasm UTF-8, inference, particles, training and publisher isolation passed.")
}
check().catch(e=>{console.error(e);process.exitCode=1})
const device=require("./device-check")
const env={ANDROID_HOME:"test-sdk",TOKI_APP_ID:"dev.toki.test",TOKI_CERT_SHA256:"a".repeat(64)}
const fingerprint=require("node:crypto").createHash("sha256").update(fs.readFileSync(__filename)).digest("hex")
function mock(cmd,args){
 if(cmd==="java")return "Signer #1 certificate SHA-256 digest: "+env.TOKI_CERT_SHA256
 return ({"get-state":"device","shell getprop ro.kernel.qemu":"0","shell pm path dev.toki.test":"package:/app/base.apk","shell sha256sum /app/base.apk":fingerprint,"shell am start -W -n dev.toki.test/dev.toki.generated.MainActivity":"Status: ok","shell pidof dev.toki.test":"101","shell sleep 3":"","shell dumpsys activity activities":"mResumedActivity: ActivityRecord{abc u0 dev.toki.test/dev.toki.generated.MainActivity t8}","shell getprop ro.product.model":"fixture"})[args.slice(2).join(" ")]
}
assert.equal(device(__filename,"device-id",env,mock).startup,"passed")
assert.throws(()=>device(__filename,"emulator-5554",env,mock),/physical/)
assert.throws(()=>device(__filename,"device-id",{...env,TOKI_CERT_SHA256:"b".repeat(64)},mock),/certificate/)
assert.throws(()=>device(__filename,"device-id",env,(cmd,args)=>args.includes("dumpsys")?"other":mock(cmd,args)),/foreground/)
let checks=0
assert.throws(()=>device(__filename,"device-id",env,(cmd,args)=>args.includes("pidof")&&checks++?"102":mock(cmd,args)),/restarted/)
