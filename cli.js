#!/usr/bin/env node
"use strict"
const fs=require("node:fs"),path=require("node:path"),os=require("node:os")
const {compile,format,usesAsync,wasmProgram,execute}=require("./toki")
const {native}=require("./native")
const {android,desktop}=require("./platforms")
const {serve,routes,workerSource}=require("./server")
const {studio,web}=require("./studio")
const args=process.argv.slice(2)
function load(file,root,seen=new Set()){
  const real=fs.realpathSync(file)
  if(!real.startsWith(root+path.sep))throw Error("Imports must stay in the program directory.")
  if(seen.has(real))return ""
  if(seen.size>=50)throw Error("Too many modules.")
  seen.add(real)
  return fs.readFileSync(real,"utf8").replace(/^use "([\w/-]+\.toki)"[ \t]*\r?$/gm,
    (_,name)=>load(path.resolve(path.dirname(real),name),root,seen))
}
function ask(prompt){
  process.stderr.write(prompt+" ")
  const b=Buffer.alloc(1),bytes=[]
  while(fs.readSync(0,b,0,1,null)){
    if(b[0]===10)return Buffer.from(bytes).toString().replace(/\r$/,"")
    if(bytes.push(b[0])>60000)throw Error("Input too long.")
  }
  return bytes.length?Buffer.from(bytes).toString():undefined
}
async function main(){
  if(args[0]==="--version")return console.log(require("./package.json").version)
  const cmd=args[0]?.endsWith(".toki")?"run":args.shift(),file=args[0]
  if(cmd==="--help"||!cmd)return console.log("toki drill|hub|registry|bundle|unbundle|add|packages|lock|verify|types|new|doctor|seed|pack|data|http|socket|ai|llvm|run|check|test|fmt|web|build|wasm|wasm-hosted|run-wasm|publish|pwa|ios|macos|android|desktop|serve|worker file.toki [output or port]")
  if(["packages","lock","verify"].includes(cmd))return require("./catalog")(cmd)
  if(cmd==="drill")return require("./recovery")("drill",file).then(r=>console.log(JSON.stringify(r,null,2)))
  if(cmd==="hub"){
    const hub=require("./hub")(process.env.TOKI_HUB_DB||"hub.sqlite")
    if(file==="serve"){
      const server=hub.server(JSON.parse(process.env.TOKI_PUBLISHERS||"{}"))
      server.requestTimeout=15000
      server.once("close",hub.close)
      return server.listen(Number(args[1]||3030),"127.0.0.1",()=>console.log("Hub listening on localhost:"+server.address().port))
    }
    try{console.log(JSON.stringify(file==="pending"?hub.pending():hub.review(args[1],file),null,2))}
    finally{hub.close()}
    return
  }
  if(cmd==="registry")return console.log(require("./registry").registry().map(x=>x.name+"@"+x.version).join("\n"))
  if(cmd==="add")return require("./registry").install(file)
  if(cmd==="bundle"||cmd==="unbundle")return require("./registry")[cmd](file,args[1])
  if(cmd==="doctor")return require("./project").doctor()
  if(cmd==="new"&&file)return require("./project").createProject(file,args[1])
  if(!file)throw Error("Choose a .toki file. Try toki --help.")
  if(["pack","data","ai","http","socket"].includes(cmd))return require("./services")(cmd,args)
  if(cmd==="fmt")return process.stdout.write(format(fs.readFileSync(file,"utf8")))
  const source=load(file,fs.realpathSync(path.dirname(file)))
  if(cmd==="publish")return require("./publish")(source,args[1])
  if(["ios","macos","pwa"].includes(cmd))return require("./portable")(cmd,source,args[1]||file+"-"+cmd)
  const table=routes(source)
  if(table){
    if(cmd==="check")return console.log("Routes OK")
    if(cmd==="worker")return fs.writeFileSync(args[1]||file+".mjs",workerSource(table),{flag:"wx"})
    if(!["serve","run"].includes(cmd))throw Error("Use serve for a local API or worker for Cloudflare.")
    const port=Number(args[1]??source.match(/^\s*server\s+(\d+)\s*$/im)?.[1]??3000)
    if(!Number.isInteger(port)||port<0||port>65535)throw Error("Choose a valid port.")
    const server=serve(table,port)
    server.on("listening",()=>console.log("Toki listening at http://127.0.0.1:"+server.address().port))
    server.on("error",e=>{console.error(e.message);process.exitCode=1})
    return
  }
  if(cmd==="web"){
    const html=web(source,fs.readFileSync(path.join(__dirname,"paper.css"),"utf8"))
    return fs.writeFileSync(args[1]||file+".html",html,{flag:"wx"})
  }
  if(cmd==="run-wasm"||cmd==="wasm-hosted"){
    const {managed,link}=require("./compiler/managed")
    const bytes=managed(source)
    if(cmd==="run-wasm")return process.stdout.write(await link(bytes,{ask}).execute())
    return fs.writeFileSync(args[1]||file+".wasm",bytes,{flag:"wx"})
  }
  if(cmd==="types"){
    const report=[]
    compile(source,usesAsync(source)?"async":"js",report)
    return console.log(report.join("\n")||"No variable assignments.")
  }
  if(cmd==="seed"){
    const program=require("./compiler/bootstrap").translate(source)
    return process.stdout.write(program)
  }
  if(cmd==="check"){if(!studio(source))compile(source,usesAsync(source)?"async":"js");return console.log("Syntax OK")}
  if(cmd==="run"||cmd==="test"){
    if(studio(source))throw Error("Use toki web "+file+" to export your page.")
    const result=await execute(source,{ask})
    process.stdout.write(result.output)
    if(cmd==="test")console.log("Completed without assertion failures.")
    return
  }
  if(!["llvm","wasm","build","android","desktop"].includes(cmd))throw Error("Unknown command. Try toki --help")
  const win=process.platform==="win32"||process.env.CXX?.includes("mingw")
  if(cmd==="llvm"&&studio(source))throw Error("LLVM supports scripts only.")
  const ext=cmd==="llvm"?".ll":cmd==="wasm"?".wasm":cmd==="android"?".apk":win?".exe":".bin"
  const out=path.resolve((args[1]==="--release"?null:args[1])||file.replace(/\.toki$/i,"")+ext)
  if(fs.existsSync(out))throw Error("Output already exists. Choose a new name.")
  if(cmd==="wasm"){
    return fs.writeFileSync(out,wasmProgram(source),{flag:"wx"})
  }
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"toki-"))
  try{
    const bin=path.join(dir,"program"+ext)
    if(cmd==="android")android(source,dir,bin,args.includes("--release"))
    else if(cmd==="desktop"||studio(source))desktop(source,bin)
    else native(source,bin,cmd==="llvm")
    fs.copyFileSync(bin,out,fs.constants.COPYFILE_EXCL)
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
Promise.resolve().then(main).catch(e=>{console.error(e.message);process.exitCode=1})
