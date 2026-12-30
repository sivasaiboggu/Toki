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
    if(tables.includes("toki_releases")){
      for(const row of db.prepare("SELECT source,sha256 FROM toki_releases").iterate()){
        if(createHash("sha256").update(row.source).digest("hex")!==row.sha256)throw Error("Package checksum mismatch")
      }
    }
    return tables.sort()
  }finally{db.close()}
}
async function recover(action,source,out,expected){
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
