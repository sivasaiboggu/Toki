"use strict"
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),vm=require("node:vm")
const assert=require("node:assert/strict")
const {DatabaseSync}=require("node:sqlite")
const t=require("./toki"),m=require("./compiler/managed"),{seed}=require("./compiler/bootstrap")
const recover=require("./recovery")
const read=file=>fs.readFileSync(file,"utf8")
const hosted=(source,options)=>m.link(m.managed(source),options).execute()
async function drill(records,fixtures=true){
  const folder=fs.mkdtempSync(path.join(os.tmpdir(),"toki-drill-"))
  const [dbfile,snapshot,restore]=["db","backup","restore"].map(f=>path.join(folder,f))
  let db
  try{
    db=new DatabaseSync(dbfile)
    db.exec("PRAGMA journal_mode=WAL")
    for(const file of fs.readdirSync("drizzle").filter(f=>f.endsWith(".sql")).sort())db.exec(read("drizzle/"+file))
    const insert=db.prepare("INSERT INTO toki_releases VALUES (?,?,?,?)")
    for(const row of records)insert.run(row.name,row.version,row.sha256,row.source)
    if(fixtures){
      db.exec(read("store.sql"))
      db.exec("INSERT INTO toki_publishers VALUES ('owner','pub'); INSERT INTO toki_claims VALUES ('pub','demo','1.0.0','digest',1); INSERT INTO toki_store VALUES ('cart','1','{}')")
    }
    const rows=()=>["toki_publishers","toki_claims","toki_releases",...fixtures?["toki_store"]:[]].map(table=>db.prepare("SELECT * FROM "+table+" ORDER BY rowid").all())
    const before=rows()
    const {sha256}=await recover("backup",dbfile,snapshot)
    db.exec("DELETE FROM toki_releases")
    assert.equal(rows()[2].length,0)
    db.close();db=null
    await assert.rejects(recover("restore",snapshot,restore,"0".repeat(64)),/checksum/)
    assert(!fs.existsSync(restore))
    await recover("restore",snapshot,restore,sha256)
    await assert.rejects(recover("restore",snapshot,restore,sha256),/EEXIST/)
    db=new DatabaseSync(restore)
    assert.deepEqual(rows(),before)
    db.exec("UPDATE toki_releases SET source='corrupted'")
    await assert.rejects(recover("backup",restore,restore+"-bad"),/Package checksum/)
    fs.truncateSync(snapshot,64)
    await assert.rejects(recover("restore",snapshot,restore+"-broken",sha256),/checksum/)
    console.log("Verified isolated recovery of",records.length,"releases")
  }finally{db?.close();fs.rmSync(folder,{force:true,recursive:true})}
}
async function main(){
  const scan=require("./compiler/bootstrap").bootstrap().scanRows
  for(const source of [read("compiler/frontend.toki"),seed,'a += 3.5 # comment\r\nif true and name != "A # B"\nend']){
    const rows=[]
    let row=[]
    for(const [word] of t.lexScript(source)){
      if(word==="\n"){rows.push(row.concat("","",""));row=[]}
      else row.push(word)
    }
    assert.deepEqual(scan(source),rows)
  }
  const parser=m.rebuild()
  assert(WebAssembly.validate(parser))
  assert.equal(await hosted(seed,{ask:()=>seed}),read("compiler/stage0.txt"))
  for(const name of "branch chase classes concurrent easy loop math native predict records seed sets stats typed".split(" ")){
    const source=read("examples/"+name+".toki"),options={ask:()=>"5"}
    if(t.usesAsync(source)&&!WebAssembly.Suspending){
      assert.throws(()=>m.link(m.managed(source)),/JSPI/)
      continue
    }
    assert.equal(await hosted(source,options),(await t.execute(source,options)).output,name)
  }
  for(let i=0;i<128;i++){
    const source=`fn twice(n:number)=n*2
box={items:[${i},${i+3}],name:"సాయి"}
total=0
for v in box.items
  if v % 2 == 0
    total += twice(v)
  else
    total -= v
  end
end
repeat ${i%9}
  total += 3
end
say box.name, total, (total < 20, total % 3)`
    assert.equal(await hosted(source),t.run(source))
  }
  for(const source of [
    'fn num(x:number)\nx="a" + "b"\nreturn x\nend\ntry\nsay num(1)\ncatch e\nsay e\nend',
    'say false and 1/0, true or 2/0',
    'say "🌙", "పదం", 11 / 4',
    'class Box\nx:number\nend\ntry\nsay Box("hi")\ncatch e\nsay e\nend',
    'fn two<T>(a:T,b:T)=a\ntry\nsay two("a",1)\ncatch e\nsay e\nend'
  ])assert.equal(await hosted(source),t.run(source))
  const classifier=read("registry/classification.toki")+`
model = centroids([[0,0],[2,2],[9,8],[4,4]], ["a","a","b","c"])
assert category(model,[0,1]) == "a"
matrix = confusion(model,[[0,1],[8,8],[4,4]],["a","a","c"])
assert matrix[0][1] == 1 and matrix[2][2] == 1
say category(model,[4,5])`
  const graphics=read("registry/transform.toki")+`
m = compose([1,0,0,1,8,3],[0,1,-1,0,0,0])
p = transform(m,[[3,4]])
assert p[0][0] == 4 and p[0][1] == 6
assert transform(inverse(m),p)[0][0] == 3
assert project([[1,2,4]],8)[0][1] == 4
say cubicPath([[0,0],[0,4],[4,4],[4,0]],2)[1][1]`
  for(const [source,output] of [[classifier,"c\n"],[graphics,"3\n"]]){
    assert.equal(t.run(source),output)
    assert.equal(await hosted(source),output)
  }
  const report=[]
  const sample=read("examples/classes.toki")+`
fn choose(x)
  if x
    return 1
  else
    return 2
  end
end
fn wrap<T>(x:T)={data:(x, true)}
numField = wrap(4).data[0]
textField = wrap("x").data[0]
label = student.name
passed = student.passed()
both = choose(true)
repeat 0
  both = "maybe"
end
after = both`
  t.compile(sample,"js",report)
  for(const s of ["numField · number","textField · text","label · text","passed · bool","both · number","after · unknown"])assert(report.some(row=>row.endsWith(s)),s)
  for(const bad of ['student.wrong()','student.passed(1)','Student(1,2)','"s" * 3'])assert.throws(()=>t.compile(sample+"\nsay "+bad,"js",[]),/Unknown method|needs|expects/)
  let result
  const context={onmessage:null,atob,TextEncoder,TextDecoder,performance,WebAssembly,setTimeout,clearTimeout,postMessage:x=>{result=x}}
  vm.runInNewContext(read("toki.js")+m.browserCompiler(),context)
  const source='say "Hello", 20 + 22'
  await context.onmessage({data:{source,input:[],useManaged:true}})
  assert.equal(result.output,"Hello 42\n",result.error)
  await context.onmessage({data:{source,wasm:"managed"}})
  assert.equal(await m.link(result.bytes).execute(),"Hello 42\n")
  await drill(require("./registry").registry())
  console.log("Hosted compiler, inference, library and worker tests passed")
}
module.exports=drill
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
