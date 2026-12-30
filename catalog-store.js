"use strict"
// Only the build's reviewed manifest supplies records. Request data cannot add packages.
async function catalogStore(db,manifest){
  const select=()=>db.prepare("SELECT name, version, sha256, source FROM toki_releases WHERE (name, version) IN ("+manifest.map(()=>"(?,?)").join(",")+")").bind(...manifest.flatMap(x=>[x.name,x.version])).all()
  let {results}=await select()
  if(results.length<manifest.length){
    await db.batch(manifest.map(x=>db.prepare("INSERT OR IGNORE INTO toki_releases(name,version,sha256,source) VALUES(?,?,?,?)").bind(x.name,x.version,x.sha256,x.source)))
    results=(await select()).results
  }
  return manifest.map(entry=>{
    const record=results.find(x=>x.name===entry.name&&x.version===entry.version)
    if(!record||record.sha256!==entry.sha256||record.source!==entry.source)throw Error("Package version conflict")
    return record
  })
}
module.exports=catalogStore
