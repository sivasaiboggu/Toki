"use strict"
const assert=require("node:assert/strict")
const fs=require("node:fs"),path=require("node:path"),os=require("node:os")
const {DatabaseSync}=require("node:sqlite")
const {compile,run,lexScript}=require("./toki")
const wasm=require("./compiler/managed"),recover=require("./recovery")
const {studio,particleField,web}=require("./studio")
const read=file=>fs.readFileSync(file,"utf8")
async function parity(source){
  const output=run(source)
  assert.equal(await wasm.link(wasm.managed(source)).execute(),output)
  return output
}
async function main(){
  assert.equal(studio("create knot\nmorph bloom every 4")[0].parts[0].interval,4)
  assert.throws(()=>studio("create knot\nmorph bloom every 0"))
  const scan=wasm.link(wasm.rebuild()).exported["fn:scan"]
  for(const row of ['say "x # y" # abc','n -= 0.25','if a != b and c >= 1','p = {a: [3,4]}','say p.a[1]','say "a\\"b"'])
    assert.deepEqual(scan(row,true),lexScript(row).slice(0,-1).map(t=>t[0]))
  for(const program of ['count to 4','show Hello!','say "సాయి"','say 12 # '+ "x".repeat(9000),'say 2\n'+"\n".repeat(530)])await parity(program)
  const report=[]
  const recursion=`fn down(n:number)
if n == 0
return 0
end
return down(n-1)
end
fn pick(flag:bool)
a = 10
if flag
a = "unused"
return 1
end
return a
end
num=down(4)
answer=pick(false)
say num, answer`
  compile(recursion,"js",report)
  for(const v of ["num","answer"])assert(report.some(line=>line.endsWith(v+" · number")))
  assert.equal(await parity(recursion),"0 10\n")
  await parity(read("registry/regression.toki")+`
xs=[[0,0],[1,0],[0,1],[1,1]]
ys=[1,3,4,6]
weights=trainLinear(xs,ys,0.12,100)
assert rmse(weights,xs,ys) < 0.001
assert abs(forecast(weights,[2,2])-11) < 0.01
say 1`)
  await parity(read("registry/mesh.toki")+`
n=normal3([0,0,0],[1,0,0],[0,1,0])
assert diffuse3(n,[0,0,-1]) == 0
assert diffuse3(n,[0,0,1]) == 1
say n`)
  for(const [index,name] of ["knot","bloom"].entries()){
    const source=read("examples/"+name+".toki")
    assert.equal(studio(source)[0].parts[0].fields[0],name)
    assert.match(web(source,""),/function particleField/)
    let dots=0
    const ctx={beginPath(){},moveTo(){},fill(){},arc(x,y){assert(Number.isFinite(x+y));dots++}}
    const weights=[0,0,0,0,1-index,index]
    particleField(ctx,.5,weights,"gold")
    assert.equal(dots,4232)
  }
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"toki-a4-"))
  try{
    const file=path.join(dir,"data")
    const db=new DatabaseSync(file)
    db.exec("CREATE TABLE toki_store(bucket TEXT)")
    db.close()
    await assert.rejects(recover("drill",file),/Incomplete/)
    const db2=new DatabaseSync(file)
    db2.exec("DROP TABLE toki_store;"+read("store.sql"))
    db2.exec("INSERT INTO toki_store VALUES ('test','1','{}')")
    db2.close()
    const before=fs.readFileSync(file)
    const result=await recover("drill",file)
    assert(result.verified&&result.restoreMs>=0)
    assert.deepEqual(fs.readFileSync(file),before)
    console.log("Isolated recovery in",result.restoreMs.toFixed(2),"ms")
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
  console.log("Scanner, inference, hosted libraries and particle geometry passed.")
}
main().catch(e=>{console.error(e);process.exitCode=1})
