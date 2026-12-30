"use strict"
const fs=require("node:fs"),path=require("node:path")
const {DatabaseSync,backup}=require("node:sqlite")
const {createHash}=require("node:crypto")
async function digest(file){
  const hash=createHash("sha256")
  for await(const chunk of fs.createReadStream(file))hash.update(chunk)
  return hash.digest("hex")
}
function inspect(file){
  const db=new DatabaseSync(file,{readOnly:true})
  try{
    db.exec("PRAGMA trusted_schema=OFF")
    const rows=db.prepare("PRAGMA integrity_check").all()
    if(rows.length!==1||rows[0].integrity_check!=="ok"||db.prepare("PRAGMA foreign_key_check").get())
      throw Error("Database integrity check failed")
    const tables=db.prepare("SELECT name FROM sqlite_schema WHERE type='table'").all().map(r=>r.name)
    if(!tables.includes("toki_store")&&!tables.includes("toki_releases"))throw Error("Missing Toki schema")
    for(const [name,columns] of Object.entries({
      toki_store:["bucket","id","payload"],toki_releases:["name","version","source","sha256"],
      toki_publishers:["owner","publisher"],toki_claims:["publisher","name","version","digest","withdrawn"]
    })){
      if(!tables.includes(name))continue
      const found=db.prepare("SELECT name FROM pragma_table_info(?)").all(name).map(r=>r.name)
      if(columns.some(column=>!found.includes(column)))throw Error("Incomplete Toki schema for "+name)
    }
    if(tables.includes("toki_releases")){
      for(const row of db.prepare("SELECT source,sha256 FROM toki_releases").iterate()){
        if(createHash("sha256").update(row.source).digest("hex")!==row.sha256)throw Error("Package checksum mismatch")
      }
    }
    return tables.sort()
  }finally{db.close()}
}
async function recover(action,source,out,expected){
  if(action==="drill"){
    if(!source||out)throw Error("Use drill SOURCE")
    const temp=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"toki-recovery-"))
    try{
      const copy=path.join(temp,"backup"),restored=path.join(temp,"restored")
      const start=performance.now(),snapshot=await recover("backup",source,copy)
      const checkpoint=performance.now()
      const result=await recover("restore",copy,restored,snapshot.sha256)
      const end=performance.now()
      if(result.sha256!==snapshot.sha256)throw Error("Restore mismatch")
      return {...result,backupMs:checkpoint-start,restoreMs:end-checkpoint,verified:true}
    }finally{fs.rmSync(temp,{recursive:true,force:true})}
  }
  if(!["backup","restore"].includes(action)||!source||!out)throw Error("Use backup SOURCE NEW or restore SNAPSHOT NEW SHA256")
  const dir=fs.mkdtempSync(path.join(path.dirname(out),".toki-"))
  const stage=path.join(dir,"snapshot.sqlite")
  try{
    if(action==="backup"){
      const db=new DatabaseSync(source,{readOnly:true})
      try{await backup(db,stage)}finally{db.close()}
    }else{
      fs.copyFileSync(source,stage,fs.constants.COPYFILE_EXCL)
      if(await digest(stage)!==expected)throw Error("Snapshot checksum mismatch")
    }
    fs.chmodSync(stage,0o600)
    const tables=inspect(stage),sha256=await digest(stage)
    for(const suffix of ["-wal","-shm","-journal"])if(fs.existsSync(out+suffix))throw Error("Destination has SQLite sidecars")
    const fd=fs.openSync(stage,"r")
    try{fs.fsyncSync(fd)}finally{fs.closeSync(fd)}
    fs.linkSync(stage,out)
    return {tables,sha256}
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
module.exports=recover
if(require.main===module)recover(...process.argv.slice(2)).then(console.log).catch(e=>{console.error(e.message);process.exitCode=1})
