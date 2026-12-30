#!/usr/bin/env node
"use strict"
const fs=require("node:fs"),path=require("node:path"),os=require("node:os")
const {compile,format,kernel,emitC,wasm,execute}=require("./toki")
const {spawnSync}=require("node:child_process")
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
function main(){
  if(args[0]==="--version")return console.log(require("./package.json").version)
  const cmd=args[0]?.endsWith(".toki")?"run":args.shift(),file=args[0]
  if(!file||cmd==="--help")return console.log("toki run|check|test|fmt|web|build|wasm file.toki [output]")
  if(cmd==="fmt")return process.stdout.write(format(fs.readFileSync(file,"utf8")))
  const source=load(file,fs.realpathSync(path.dirname(file)))
  if(cmd==="web"){
    const html=web(source,fs.readFileSync(path.join(__dirname,"paper.css"),"utf8"))
    return fs.writeFileSync(args[1]||file+".html",html,{flag:"wx"})
  }
  if(cmd==="check"){if(!studio(source))compile(source);return console.log("Syntax OK")}
  if(cmd==="run"||cmd==="test"){
    if(studio(source))throw Error("Use toki web "+file+" to export your page.")
    const result=execute(source,{ask})
    process.stdout.write(result.output)
    if(cmd==="test")console.log("Completed without assertion failures.")
    return
  }
  if(!["wasm","build"].includes(cmd))throw Error("Unknown command. Try toki --help")
  const ir=kernel(source)
  if(!ir)throw Error("This build target accepts bounded integer loops only. Use toki run for the full language.")
  const out=path.resolve(args[1]||file.replace(/\.toki$/,"")+(cmd==="wasm"?".wasm":process.platform==="win32"?".exe":".bin"))
  if(cmd==="wasm")return fs.writeFileSync(out,wasm(ir),{flag:"wx"})
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"toki-"))
  try{
    const bin=path.join(dir,"program"+(process.platform==="win32"?".exe":""))
    const r=spawnSync(process.env.CC||"cc",["-O3","-x","c","-","-o",bin],{input:emitC(ir),encoding:"utf8"})
    if(r.status!==0)throw r.error||Error(r.stderr)
    fs.copyFileSync(bin,out,fs.constants.COPYFILE_EXCL)
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
try{main()}catch(e){console.error(e.message);process.exitCode=1}
