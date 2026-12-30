"use strict"
const fs=require("node:fs"),path=require("node:path"),{createHash}=require("node:crypto")
const {compile}=require("./toki")
function registry(){
  const modules=fs.readFileSync(path.join(__dirname,"release-files.txt"),"utf8").split(/\r?\n/).filter(f=>f.startsWith("registry/")&&f.endsWith(".toki")).map(f=>f.slice(9)).sort()
  return modules.map(file=>{
    const name=file.slice(0,-5)
    if(!/^[a-z][a-z0-9-]{0,47}$/.test(name))throw Error("Invalid module name")
    const source=fs.readFileSync(path.join(__dirname,"registry",name+".toki"),"utf8")
    compile(source)
    return {name,version:"1.0.0",source,sha256:createHash("sha256").update(source).digest("hex")}
  })
}
function install(spec){
  const entry=registry().find(x=>spec===x.name||spec===x.name+"@"+x.version)
  if(!entry)throw Error("Unknown package or version. Use toki registry.")
  return writePackage(entry)
}
function writePackage(entry){
  const dir=path.resolve("packages")
  if(!fs.existsSync(dir))fs.mkdirSync(dir)
  if(fs.realpathSync(dir)!==dir)throw Error("Use a local packages directory.")
  fs.writeFileSync(path.join(dir,entry.name+".toki"),entry.source,{flag:"wx"})
  console.log('use "packages/'+entry.name+'.toki"')
}
module.exports={registry,install}

// A publisher may host this single file anywhere. Install only after comparing an independent digest.
function validate(entry){
  if(!entry||typeof entry.name!=="string"||!/^[a-z][a-z0-9-]{0,47}$/.test(entry.name)||
     typeof entry.version!=="string"||!/^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(entry.version)||
     typeof entry.source!=="string"||!entry.source.trim()||entry.source.length>60000)
    throw Error("Expected a Toki package with a lowercase name and a numeric x.y.z version.")
  compile(entry.source)
}
function bundle(file,version){
  const entry={name:path.basename(file,".toki"),version,source:fs.readFileSync(file,"utf8")}
  validate(entry)
  const data=JSON.stringify(entry),name=entry.name+"@"+entry.version+".toki.json"
  fs.writeFileSync(name,data,{flag:"wx"})
  console.log(name,createHash("sha256").update(data).digest("hex"))
}
function unbundle(file,pin){
  if(!fs.statSync(file).isFile()||fs.statSync(file).size>400000)throw Error("Invalid package file.")
  const data=fs.readFileSync(file)
  if(createHash("sha256").update(data).digest("hex")!==pin)throw Error("Supply the trusted SHA-256 digest for this package.")
  const entry=JSON.parse(data)
  validate(entry)
  writePackage(entry)
}
module.exports.bundle=bundle
module.exports.unbundle=unbundle
module.exports.validate=validate
