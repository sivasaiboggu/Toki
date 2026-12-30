const assert=require("node:assert/strict")
const {run,compile}=require("./toki")
const {studio,web}=require("./studio")
const fs=require("node:fs")
const read=name=>fs.readFileSync("examples/"+name+".toki","utf8")
assert.match(run(read("records")),/^Siva 92\n.*JavaScript.*\nLine 5/)
assert.equal(run('x={a: {b: [2]}, "__proto__": 1}\nsay x.a.b[0], x["__proto__"], len(x), has(x,"a")'),"2 1 2 true\n")
assert.equal(run('say keys({a:1}), values({b:2}), set([1,1]), intersection([1,2],[2]), difference([1,2],[2])'),"[a] [2] [1] [2] [1]\n")
assert.throws(()=>compile("x={a:1,a:2}"),/Duplicate/)
assert.throws(()=>compile("x={a:1}","cpp"),/JavaScript/)
assert.throws(()=>run("try\n repeat 5000001\n end\ncatch msg\n say msg\nend"),/five million/)
assert.equal(run('try\nsay 1/0\ncatch e\nsay 42\nend'),"42\n")
for(const bad of ["hero Missing","art bad","layout two","nav Go open Missing","nav Go visit javascript:bad"])assert.throws(()=>studio("site Test\n"+bad))
for(const name of ["atlas","folio"]){
 const html=web(read(name),fs.readFileSync("paper.css","utf8"))
 const node=(tag)=>({tag,children:[],append(child){this.children.push(child)},replaceChildren(){this.children=[]},setAttribute(){}})
 const root=node("main"),doc={createElement:node,querySelector:()=>root,body:{classList:{contains:()=>false}}}
 new Function("document","matchMedia",html.split("<script>")[1].split("</script>")[0])(doc,()=>({matches:true}))
 const all=n=>[n,...n.children.flatMap(all)]
 assert.ok(all(root).some(n=>n.tag==="h1"))
 all(root).find(n=>n.tag==="button"&&["About","Projects"].includes(n.textContent)).onclick()
 assert.ok(all(root).some(n=>n.tag==="h1"||n.tag==="h2"))
}
console.log("Collections, recovery and exported site navigation passed in a DOM fixture.")
assert.equal(run(read("classes")),"Siva true\n(92, 97)\n")
assert.equal(run('fn first(x: tuple) = x[0]\nsay first(("hello", 2))'),"hello\n")
assert.throws(()=>run('fn same<T>(a:T,b:T) = a\nsay same(1,"1")'),/Expected number/)
assert.throws(()=>run(read("classes").replace("bonus(5)","bonus()")),/needs 1/)
assert.throws(()=>run(read("classes").replace("return marks >= 40","marks = 0")),/read-only/)
assert.throws(()=>compile(read("classes"),"cpp"),/JavaScript/)
assert.equal(run('x: dict = {ok:true}\nsay x.ok'),"true\n")
const appSource=fs.readFileSync("app.js","utf8")
const restore=new Function(appSource.slice(appSource.indexOf("function readBackup("))+";return readBackup")()
const backup={version:1,current:"main.toki",files:[["main.toki","say 1"]]}
assert.equal(restore(backup).get("main.toki"),"say 1")
assert.throws(()=>restore({...backup,files:[...backup.files,...backup.files]}))
assert.throws(()=>restore({...backup,files:[...backup.files,["../bad.toki",""]] }))
const vm=require("node:vm")
async function debug(){
 let result
 const context={postMessage:r=>{result=r},performance,setTimeout}
 vm.runInNewContext("let onmessage;"+fs.readFileSync("toki.js","utf8")+";this.worker=onmessage",context)
 await context.worker({data:{source:read("concurrent"),debug:true,start:1,until:5,input:[]}})
 assert.equal(result.frame?.line,5,result.error)
 await context.worker({data:{source:read("classes"),debug:true,start:1,until:14,input:[]}})
 assert.equal(result.frame?.line,14,result.error)
 console.log("Classes, generic checks, tuples, backup validation and worker replay passed.")
}
debug().catch(err=>{console.error(err);process.exitCode=1})
const {wasmProgram}=require("./toki")
const wasmRun=s=>new WebAssembly.Instance(new WebAssembly.Module(wasmProgram(s))).exports.run()
assert.equal(wasmRun(read("branch")),198)
for(const op of ["<","<=",">",">=","==","!="]){
 for(const count of [0,1,5,17]){
   const s="x = 0.5\nrepeat "+count+" times\nif x "+op+" 0.5\nx += 1\nelse\nx -= 2\nend\nend\nsay x"
   assert.equal(wasmRun(s),Number(run(s)))
 }
}
assert.throws(()=>wasmProgram("x=0.5\nrepeat 100001\nx+=1\nend\nsay x"))
assert.equal(studio(read("forma"))[0].parts.filter(x=>x.op==="poster").length,6)
assert.throws(()=>studio("site Home\nposter Bad | X | unknown | Bad"))
const photo="data:image/png;base64,AAAA"
assert.ok(web("site Gallery\nimage cover.png | A tree","",new Map([["cover.png",photo]])).includes(photo))
assert.throws(()=>studio("site Home\nimage ../cover.jpg | Tree"))
assert.ok(!web('site Gallery\ndescription A "quote" <tag>',"").includes("<tag>"))
console.log("Wasm branches, repeat blocks, gallery and photo exports passed.")
const withPhoto={...backup,version:2,images:[["main.toki",[["cover.png",photo]]]]}
assert.equal(restore(withPhoto).size,1)
assert.throws(()=>restore({...withPhoto,images:[["main.toki",[["cover.png","invalid"]]]]}))
assert.ok(web(read("forma"),"").includes("<h1>Shape studies.</h1>"))
