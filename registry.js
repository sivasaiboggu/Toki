"use strict"
const fs=require("node:fs"),path=require("node:path"),{createHash}=require("node:crypto")
const {compile}=require("./toki")
function registry(){
  return ["learning","geometry","scaling"].map(name=>{
    const source=fs.readFileSync(path.join(__dirname,"registry",name+".toki"),"utf8")
    compile(source)
    return {name,version:"1.0.0",source,sha256:createHash("sha256").update(source).digest("hex")}
  })
}
function install(spec){
  const entry=registry().find(x=>spec===x.name||spec===x.name+"@"+x.version)
  if(!entry)throw Error("Unknown package or version. Use toki registry.")
  const dir=path.resolve("packages")
  if(!fs.existsSync(dir))fs.mkdirSync(dir)
  if(fs.realpathSync(dir)!==dir)throw Error("Use a local packages directory.")
  fs.writeFileSync(path.join(dir,entry.name+".toki"),entry.source,{flag:"wx"})
  console.log('use "packages/'+entry.name+'.toki"')
}
module.exports={registry,install}
