const assert=require("node:assert/strict")
const fs=require("node:fs"),path=require("node:path"),os=require("node:os")
const {spawnSync}=require("node:child_process")
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"toki-check-"))
function cli(args,input="",expect=0){
  const r=spawnSync(process.execPath,["cli.js",...args],{input,encoding:"utf8",timeout:60000})
  assert.equal(r.status,expect,r.stderr)
  return r.stdout
}
try{
  const file=path.join(dir,"hello.toki"),bin=path.join(dir,process.platform==="win32"?"loop.exe":"loop")
  fs.writeFileSync(file,'name = ask "Name?"\nsay name')
  assert.equal(cli([file],"Sai\n"),"Sai\n")
  cli(["check",file])
  cli(["test","examples/tests.toki"])
  cli(["wasm",file,bin],"",1)
  cli(["wasm","examples/loop.toki",bin+".wasm"])
  const instance=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(bin+".wasm")))
  assert.equal(instance.exports.run(),67666)
  if(process.argv.includes("--native")){
    const general=path.join(dir,process.platform==="win32"?"general.exe":"general")
    cli(["build","examples/native.toki",general])
    const reference=cli(["run","examples/native.toki"],"Sai\n")
    assert.equal(spawnSync(general,[],{input:"Sai\n",encoding:"utf8",timeout:5000}).stdout,reference)
    cli(["build","examples/loop.toki",bin])
    assert.equal(spawnSync(bin,[],{encoding:"utf8"}).stdout.trim(),"67666")
    cli(["build","examples/loop.toki",bin],"",1)
  }
  const html=fs.readFileSync("dist/index.html","utf8")
  assert.ok(html.includes(fs.readFileSync("toki.js","utf8")))
  assert.ok(html.includes(fs.readFileSync("app.js","utf8")))
  for(const file of fs.readdirSync("editor/toki"))JSON.parse(fs.readFileSync("editor/toki/"+file,"utf8"))
  console.log("CLI, imports, exports, editor metadata and playground bundle passed.")
}finally{fs.rmSync(dir,{recursive:true,force:true})}
const webdir=fs.mkdtempSync(path.join(os.tmpdir(),"toki-web-"))
try{
 const output=path.join(webdir,"index.html")
 cli(["web","examples/pocket-pet.toki",output])
 const html=fs.readFileSync(output,"utf8")
 assert.ok(html.includes("Mochi"))
 cli(["web","examples/pocket-pet.toki",output],"",1)
 const bundle=fs.readFileSync("dist/index.html","utf8")
 for(const path of ["studio.js","samples.js","style.css","paper.css","icons.js"])assert.ok(bundle.includes(fs.readFileSync(path,"utf8")))
}finally{fs.rmSync(webdir,{recursive:true,force:true})}
