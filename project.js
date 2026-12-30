"use strict"
const fs=require("node:fs"), path=require("node:path")
const {spawnSync}=require("node:child_process")
function createProject(name,template="atlas"){
  if(!/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(name))throw Error("Choose a simple project name.")
  if(!["helix","prism","volley","drift","pulse","interval","motif","flux","forma","atlas","folio","calculator","records","arcade"].includes(template))throw Error("Choose helix, prism, volley, drift, pulse, interval, motif, flux, forma, atlas, folio, calculator, records or arcade.")
  const source=fs.readFileSync(path.join(__dirname,"examples",template+".toki"))
  fs.mkdirSync(name)
  fs.writeFileSync(path.join(name,"main.toki"),source,{flag:"wx"})
  console.log("Created "+name+"/main.toki")
}
function doctor(){
  console.log("Node",process.version,"• Toki",require("./package.json").version)
  console.log("WebAssembly",typeof WebAssembly==="object"?"available":"unavailable")
  for(const tool of ["cc","c++","clang++","java","git"]){
    const r=spawnSync(tool,["--version"],{encoding:"utf8",timeout:3000})
    console.log(tool,r.status===0?r.stdout.split("\n")[0]:"unavailable")
  }
}
module.exports={createProject,doctor}
