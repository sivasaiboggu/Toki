"use strict"
const fs=require("node:fs"),os=require("node:os"),path=require("node:path")
const portable=require("./portable")
const {spawnSync}=require("node:child_process")
// Export to a fresh folder so unrelated files cannot be included in an upload.
module.exports=function publish(source,project,spawn=spawnSync){
  if(!project||!/^[a-z0-9][a-z0-9-]{0,56}[a-z0-9]$/.test(project))throw Error("Supply the target Cloudflare Pages project name.")
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),"toki-pages-"))
  try{
    portable("pwa",source,path.join(temp,"public"))
    const result=spawn("wrangler",["pages","deploy","public","--project-name",project],{cwd:temp,stdio:"inherit"})
    if(result.error?.code==="ENOENT")throw Error("Install Wrangler and sign in before publishing.")
    if(result.status!==0)throw Error("Cloudflare deployment failed.")
  }finally{fs.rmSync(temp,{recursive:true,force:true})}
}
