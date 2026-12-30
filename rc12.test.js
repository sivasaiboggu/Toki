const assert=require("node:assert/strict")
const fs=require("node:fs")
const {compile,wasmProgram,run}=require("./toki")
const {translate,instantiate}=require("./compiler/bootstrap")
const {studio,web}=require("./studio")
const {registry}=require("./registry")
const catalogStore=require("./catalog-store")
const read=file=>fs.readFileSync(file,"utf8")
const src=read("examples/motif.toki")
assert.equal(studio(src)[0].parts.length,3)
assert.match(web(src,read("paper.css")),/function sculpture/)
assert.throws(()=>studio(src+"title A"))
assert.throws(()=>studio(src.replace("vermilion","red")))
for(const motion of ["spring","reveal","zoom"])assert.equal(studio("app A\nanimate "+motion+"\ntitle A")[0].motion,motion)
for(const s of ['repeat 3 times say "hey"','2 times say 4','repeat 2 times\nsay 5\nend'])assert.equal(instantiate(translate(s))(""),run(s))
const report=[]
compile("fn scale(a:number)\ntotal=a+a\nreturn total\nend\nanswer=scale(4)","js",report)
assert.match(report.at(-1),/answer · number/)
for(let n=0;n<128;n++){
 const s="s = 0\nfor i in range("+n+")\n s += i*i\nend\nsay s"
 assert.equal(new WebAssembly.Instance(new WebAssembly.Module(wasmProgram(s))).exports.run(),Number(run(s)))
}
assert.throws(()=>wasmProgram("s=0\nfor i in range(1+2)\ns+=i\nend\nsay s"))
const training=read("registry/clustering.toki")
assert.equal(run(training+"say kmeans([[0,0],[2,2],[8,8],[10,10]],[[0,0],[10,10]],3)"),"[[1, 1], [9, 9]]\n")
assert.equal(run(training+"say kmeans([[1,1]],[[1,1],[4,5]],2)"),"[[1, 1], [4, 5]]\n")
async function check(){
 const db=new (require("node:sqlite").DatabaseSync)(":memory:")
 db.exec(read("drizzle/0000_catalog.sql"))
 const adapter={prepare:sql=>({bind:(...args)=>({all:()=>({results:db.prepare(sql).all(...args)}),run:()=>db.prepare(sql).run(...args)})}),batch:statements=>statements.map(s=>s.run())}
 const records=registry()
 for(let i=0;i<2;i++)assert.deepEqual((await catalogStore(adapter,records)).map(row=>({...row})),records)
 assert.equal(db.prepare("SELECT count(*) AS n FROM toki_releases").get().n,records.length)
 records[0].source="say 999"
 await assert.rejects(catalogStore(adapter,records),/conflict/)
 db.close()
 console.log("Motif, Seed, 128 range programs, type reports, clustering and database checks passed.")
}
check().catch(e=>{console.error(e);process.exitCode=1})
