"use strict"
const fs=require("node:fs")
const path=require("node:path")
const {createHash}=require("node:crypto")
const {compile,usesAsync}=require("./toki")
const digest=data=>createHash("sha256").update(data).digest("hex")
const root=path.resolve("packages")
function checkRoot(){
  if(fs.realpathSync(root)!==root)throw Error("Use a local packages directory.")
}
function list(){
  checkRoot()
  return fs.readdirSync(root).filter(f=>/^[\w-]+\.toki$/.test(f)).sort().map(name=>{
    const file=path.join(root,name)
    if(!fs.lstatSync(file).isFile())throw Error("Expected a regular module file.")
    const data=fs.readFileSync(file)
    const code=data.toString()
    compile(code,usesAsync(code)?"async":"js")
    return {name,sha256:digest(data)}
  })
}
module.exports=cmd=>{
  const modules=list()
  const body=JSON.stringify({version:1,modules},null,2)+"\n"
  if(cmd==="packages")return console.log(modules.map(m=>m.name).join("\n"))
  if(cmd==="lock"){
    fs.writeFileSync("toki.lock",body,{flag:"wx"})
    return console.log("Locked "+modules.length+" local modules.")
  }
  if(fs.readFileSync("toki.lock","utf8")!==body)throw Error("Local packages changed. Review against toki.lock.")
  console.log("Verified "+modules.length+" local modules.")
}
