"use strict"
// Moderated registry for teams. Only the local operator can approve or revoke.
const {DatabaseSync}=require("node:sqlite")
const {createHash}=require("node:crypto")
const http=require("node:http")
const {validate}=require("./registry")
function hub(file){
  const db=new DatabaseSync(file)
  db.exec(`CREATE TABLE IF NOT EXISTS bundles(
    publisher TEXT NOT NULL, name TEXT NOT NULL, version TEXT NOT NULL,
    body TEXT NOT NULL, digest TEXT NOT NULL UNIQUE,
    state TEXT NOT NULL DEFAULT 'pending',
    PRIMARY KEY(publisher,name,version))`)
  const find=db.prepare("SELECT body,digest,state FROM bundles WHERE publisher=? AND name=? AND version=?")
  const list=db.prepare("SELECT publisher,name,version,digest FROM bundles WHERE state=? ORDER BY publisher,name,version")
  function review(digest,action){
    const record=db.prepare("SELECT publisher,body,state FROM bundles WHERE digest=?").get(digest)
    if(!record)throw Error("Unknown bundle.")
    if(action==="inspect")return record
    if(action==="approve"&&record.state==="pending"||action==="revoke"&&record.state!=="revoked"){
      const result=db.prepare("UPDATE bundles SET state=? WHERE digest=? AND state=?").run(action==="approve"?"public":"revoked",digest,record.state)
      if(result.changes)return {digest,action}
    }
    throw Error("Invalid review transition.")
  }
  function server(accounts){
    const entries=Object.entries(accounts)
    if(!entries.length||entries.some(([id,key])=>!/^[a-z][a-z0-9-]{0,47}$/.test(id)||typeof key!=="string"||!/^[!-~]{32,256}$/.test(key))||
      new Set(entries.map(([,key])=>key)).size!==entries.length)throw Error("Provide a unique publisher token of at least 32 characters for each publisher.")
    return http.createServer(async(req,res)=>{
      function send(status,data){
        res.writeHead(status,{"content-type":"application/json","cache-control":"no-store","x-content-type-options":"nosniff"})
        res.end(JSON.stringify(data))
      }
      try{
        if(req.method==="GET"){
          if(req.url==="/registry.json")return send(200,list.all("public"))
          const m=req.url.match(/^\/([a-z0-9-]+)\/([a-z0-9-]+)@(\d+\.\d+\.\d+)$/)
          const row=m&&find.get(...m.slice(1))
          if(row?.state!=="public")return send(404,"Not found")
          return send(200,JSON.parse(row.body))
        }
        if(req.method!=="POST"||req.url!=="/submit")return send(405,"Use POST /submit")
        const user=entries.find(([,key])=>req.headers.authorization==="Bearer "+key)?.[0]
        if(!user)return send(401,"Unauthorized")
        let size=0,parts=[]
        for await(const part of req){
          if((size+=part.length)>400000)return send(413,"Too large")
          parts.push(part)
        }
        const {name,version,source}=JSON.parse(Buffer.concat(parts).toString("utf8"))
        const entry={name,version,source}
        validate(entry)
        if(find.get(user,name,version))return send(409,"Version already submitted")
        if(db.prepare("SELECT COUNT(*) AS n FROM bundles WHERE publisher=? AND state='pending'").get(user).n>=20)return send(429,"Review queue full")
        const body=JSON.stringify(entry),digest=createHash("sha256").update(body).digest("hex")
        if(db.prepare("SELECT 1 FROM bundles WHERE digest=?").get(digest))return send(409,"Duplicate bundle")
        db.prepare("INSERT INTO bundles(publisher,name,version,body,digest) VALUES(?,?,?,?,?)").run(user,name,version,body,digest)
        send(202,{digest,state:"pending"})
      }catch{send(400,"Invalid submission")}
    })
  }
  return {server,review,pending:()=>list.all("pending"),close:()=>db.close()}
}
module.exports=hub
