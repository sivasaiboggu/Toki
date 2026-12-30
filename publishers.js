"use strict"
// Only mount behind Sites authenticated identity dispatch. Never trust identity supplied by a form.
async function publishers(request,db){
  const url=new URL(request.url),method=request.method
  const send=(status,body)=>Response.json(body,{status,headers:{"cache-control":"no-store","x-content-type-options":"nosniff"}})
  const error=(status,message)=>send(status,{error:message})
  if(!db)return error(503,"Catalog database unavailable")
  try{
    if(url.pathname==="/health"){
      if(method!=="GET")return error(405,"Use GET")
      await db.prepare("SELECT publisher FROM toki_publishers LIMIT 1").first()
      await db.prepare("SELECT digest FROM toki_claims LIMIT 1").first()
      await db.prepare("SELECT name FROM toki_releases LIMIT 1").first()
      return send(200,{status:"ok",version:"2.5.0-alpha.2",database:"ready"})
    }
    const match=url.pathname.match(/^\/publishers\/verify\/([0-9a-f]{64})$/)
    if(match&&method==="GET"){
      const row=await db.prepare("SELECT publisher,name,version,digest,withdrawn FROM toki_claims WHERE digest=?").bind(match[1]).first()
      return row?send(200,row):error(404,"Unknown digest")
    }
    const owner=request.headers.get("oai-authenticated-user-id")
    if(!owner)return error(401,"Sign in to manage a publisher account")
    const path=url.pathname
    if(method!=="GET"){
      if(method!=="POST")return error(405,"Use POST")
      if(request.headers.get("Origin")!==url.origin||request.headers.get("X-Toki-Publisher")!=="1")return error(403,"Use Studio to submit")
      if(path==="/publishers/enroll"){
        await db.prepare("INSERT OR IGNORE INTO toki_publishers(owner,publisher) VALUES(?,?)").bind(owner,"pub-"+crypto.randomUUID()).run()
      }
    }
    const profile=await db.prepare("SELECT publisher FROM toki_publishers WHERE owner=?").bind(owner).first()
    if(!profile)return path==="/publishers/me"&&method==="GET"?send(200,{publisher:null}):error(403,"Enroll first")
    const id=profile.publisher
    if(method==="POST"&&["/publishers/claim","/publishers/withdraw"].includes(path)){
      if(!/^\d{1,4}$/.test(request.headers.get("content-length")||"")||Number(request.headers.get("content-length"))>512)return error(413,"Expected a small JSON record")
      const body=await request.json().catch(()=>null)
      if(typeof body?.digest!=="string"||!/^[0-9a-f]{64}$/.test(body.digest))return error(400,"Expected a SHA-256 digest")
      if(path.endsWith("/withdraw")){
        const r=await db.prepare("UPDATE toki_claims SET withdrawn=1 WHERE publisher=? AND digest=? AND withdrawn=0").bind(id,body.digest).run()
        if(!r.meta.changes)return error(404,"No active release")
      }else{
        if(typeof body.name!=="string"||!/^[a-z][a-z0-9-]{0,47}$/.test(body.name)||typeof body.version!=="string"||!/^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(body.version))return error(400,"Use a lowercase package name and numeric x.y.z version")
        const r=await db.prepare("INSERT OR IGNORE INTO toki_claims(publisher,name,version,digest) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM toki_claims WHERE publisher=?)<100").bind(id,body.name,body.version,body.digest,id).run()
        if(!r.meta.changes)return error(409,"Version or digest already registered, or account limit reached")
      }
    }else if(!(method==="GET"&&path==="/publishers/me"||method==="POST"&&path==="/publishers/enroll"))return error(404,"Unknown route")
    const {results}=await db.prepare("SELECT name,version,digest,withdrawn FROM toki_claims WHERE publisher=? ORDER BY rowid DESC LIMIT 100").bind(id).all()
    return send(200,{publisher:id,claims:results})
  }catch{return error(503,"Catalog database unavailable")}
}
module.exports=publishers
