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
