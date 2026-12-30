"use strict"
// Shared route compiler and request handler for Node, Studio and Workers.
function routes(source){
  const rows=source.split(/\r?\n/).map((s,i)=>[s.trim(),i+1]).filter(([line])=>line&&!line.startsWith("#"))
  if(!/^server(?:\s+[^=:(]|$)/i.test(rows[0]?.[0]||""))return null
  if(source.length>60000)throw Error("Keep programs under 60,000 characters.")
  const header=rows.shift()[0]
  const port=header.match(/^server\s+(\d+)$/i)
  if(port&&+port[1]>65535)throw Error("Choose a valid port.")
  for(let i=0;i<rows.length;i++){
    const match=rows[i][0].match(/^(get|post)\s+"(\/[a-zA-Z0-9_/:.-]*)"$/i)
    if(!match)continue
    const result=rows[i+1]?.[0].match(/^return\s+(.+)$/)
    if(!result||rows[i+2]?.[0]!=="end")throw Error("Line "+rows[i][1]+" · Expected return and end.")
    let value
    try{value=JSON.parse(result[1])}catch{throw Error("Line "+rows[i+1][1]+" · Return quoted text or JSON.")}
    if(typeof value==="string"&&(!value.trim()||/[\r\n]/.test(value)))throw Error("Return one line of text.")
    rows[i][0]=match[1]+" "+match[2]+(typeof value==="string"?" text "+value:" json "+result[1])
    rows.splice(i+1,2)
  }
  const table=[]
  for(const [line,n] of rows){
    const fail=s=>{throw Error("Line "+n+" · "+s)}
    const resource=line.match(/^store (\/[a-zA-Z][a-zA-Z0-9_-]*)(?:\s+(.+))?$/)
    if(resource){
      const base=resource[1]
      if(table.some(r=>r.path===base||r.path.startsWith(base+"/")))fail("Choose a separate store path.")
      const schema=[]
      for(const field of resource[2]?.split(/\s+/)||[]){
        const pair=field.match(/^([a-zA-Z_]\w*):(text|number|bool)$/)
        if(!pair||schema.some(([key])=>key===pair[1]))fail("Try store /notes title:text done:bool")
        schema.push(pair.slice(1))
      }
      for(const method of ["GET","POST","DELETE"]){
        const path=base+"/:id"
        table.push({method,path,segments:path.slice(1).split("/"),kind:"store",body:base,schema})
      }
      if(table.length>100)fail("Use up to 100 routes.")
      continue
    }
    const m=line.match(/^(get|post)\s+(\/[A-Za-z0-9_/:.-]*)\s+(text|json)\s+(.+)$/i)
    if(!m)fail("Try get /hello text Hello!")
    let [,method,path,kind,body]=m
    method=method.toUpperCase();kind=kind.toLowerCase()
    if(table.some(r=>r.kind==="store"&&(path===r.body||path.startsWith(r.body+"/"))))fail("Choose a separate store path.")
    const segments=path.split("/").slice(1)
    if(segments.some(s=>s.includes(":")&&!/^:[A-Za-z_]\w*$/.test(s)||s==="."||s===".."))fail("Use a path like /hello/:name.")
    const names=segments.filter(s=>s.startsWith(":"))
    if(new Set(names).size!==names.length)fail("Give each parameter a different name.")
    if(table.some(r=>r.method===method&&r.segments.length===segments.length&&r.segments.every((s,i)=>s===segments[i]||s.startsWith(":")&&segments[i].startsWith(":"))))fail("This route already exists.")
    if(kind==="json"){
      try{body=JSON.parse(body)}catch{fail('Use valid JSON, like {"ok":true}.')}
    }
    table.push({method,path,segments,kind,body})
    if(table.length>100)fail("Use up to 100 routes.")
  }
  if(!table.length)throw Error("Line 1 · Add a route like get / text Hello!")
  return table.sort((a,b)=>a.segments.filter(s=>s.startsWith(":")).length-b.segments.filter(s=>s.startsWith(":")).length)
}
async function respond(table,request,storage){
  function send(body,status=200,json=false){
    return new Response(json?JSON.stringify(body):body,{status,headers:{"Content-Type":(json?"application/json":"text/plain")+"; charset=utf-8","X-Content-Type-Options":"nosniff","Cache-Control":"no-store"}})
  }
  const url=new URL(request.url)
  if(request.url.length>8192)return send("Address too long",414)
  let parts
  try{parts=url.pathname.split("/").slice(1).map(decodeURIComponent)}catch{return send("Invalid address",400)}
  let found=false
  for(const r of table){
    if(r.segments.length!==parts.length)continue
    const values=Object.create(null)
    if(!r.segments.every((s,i)=>{
      if(!s.startsWith(":"))return s===parts[i]
      values[s.slice(1)]=parts[i];return !!parts[i]
    }))continue
    found=true
    if(request.method!==r.method)continue
    let data={}
    if(r.method==="POST"){
      const reader=request.body?.getReader(),decoder=new TextDecoder()
      let raw="",size=0
      if(reader)while(true){
        const {done,value}=await reader.read()
        if(done)break
        size+=value.length
        if(size>16384){reader.cancel().catch(()=>{});return send("Body too large",413)}
        raw+=decoder.decode(value,{stream:true})
      }
      raw+=decoder.decode()
      try{data=JSON.parse(raw)}catch{return send("Expected a JSON object",400)}
      if(!data||typeof data!=="object"||Array.isArray(data))return send("Expected a JSON object",400)
    }
    if(r.kind==="store"){
      if(!storage)return send("Configure authenticated storage.",503)
      if(!/^[a-zA-Z0-9_-]{1,96}$/.test(values.id))return send("Invalid record ID",400)
      try{
        if(r.method==="POST"&&r.schema?.length){
          if(Object.keys(data).length!==r.schema.length)return send("Unexpected or missing fields",422)
          for(const [key,kind] of r.schema){
            if(!Object.hasOwn(data,key)||typeof data[key]!==({text:"string",number:"number",bool:"boolean"})[kind]||kind==="number"&&!Number.isFinite(data[key]))
              return send("Expected "+kind+" for "+key,422)
          }
        }
        const result=await storage(r.body,values.id,r.method==="POST"?JSON.stringify(data):r.method==="DELETE"?null:undefined)
        return result===null?send("Record not found",404):send(JSON.parse(result),200,true)
      }catch{return send("Storage unavailable",503)}
    }
    let remaining=131072
    function fill(v,depth=0){
      if(depth>30)throw Error()
      if(Array.isArray(v))return v.map(a=>fill(a,depth+1))
      if(v&&typeof v==="object")return Object.fromEntries(Object.entries(v).map(([k,a])=>[k,fill(a,depth+1)]))
      if(typeof v!=="string")return v
      return v.replace(/\{(?:(query|body)\.)?(\w+)\}/g,(_,group,key)=>{
        const value=group==="query"?url.searchParams.get(key):group==="body"?Object.hasOwn(data,key)?data[key]:"":values[key]
        const text=value==null||typeof value==="object"?"":String(value)
        remaining-=text.length;if(remaining<0)throw Error()
        return text
      })
    }
    try{return send(fill(r.body),200,r.kind==="json")}catch{return send("Response too large",413)}
  }
  return found?send("Method not allowed",405):send("Not found",404)
}
async function handleWorker(table,request,env={}){
  const persistent=table.some(r=>r.kind==="store")
  const unavailable=()=>new Response("Storage not configured",{status:503})
  const unauthorized=()=>new Response("Unauthorized",{status:401,headers:{"WWW-Authenticate":"Bearer"}})
  if(persistent&&!env.DB)return unavailable()
  const header=request.headers.get("Authorization")
  let owner=""
  if(env.TOKI_USERS!==undefined){
    // Secrets map stable account IDs to distinct bearer tokens. Never fall back to shared storage.
    let entries
    try{
      const accounts=JSON.parse(env.TOKI_USERS)
      if(!accounts||Array.isArray(accounts)||typeof accounts!=="object")return unavailable()
      entries=Object.entries(accounts)
    }catch{return unavailable()}
    if(!entries.length||entries.some(([id,key])=>!/^[a-zA-Z0-9_-]{1,64}$/.test(id)||typeof key!=="string"||!/^[!-~]{32,256}$/.test(key))||
       new Set(entries.map(([,key])=>key)).size!==entries.length)return unavailable()
    const account=entries.find(([,key])=>header==="Bearer "+key)
    if(!account)return unauthorized()
    owner=account[0]
  }else{
    if(persistent&&!env.TOKI_TOKEN)return unavailable()
    if(env.TOKI_TOKEN&&header!=="Bearer "+env.TOKI_TOKEN)return unauthorized()
  }
  if(env.TOKI_LIMITER){
    try{
      const result=await env.TOKI_LIMITER.limit({key:owner||"shared"})
      if(!result.success)return new Response("Too many requests",{status:429})
    }catch{return unavailable()}
  }
  return respond(table,request,async(bucket,id,value)=>{
    if(owner)bucket=owner+":"+bucket
    if(value===null){
      const deleted=await env.DB.prepare("DELETE FROM toki_store WHERE bucket=? AND id=?").bind(bucket,id).run()
      return deleted.meta.changes?'{"deleted":true}':null
    }
    if(value===undefined){
      const row=await env.DB.prepare("SELECT payload FROM toki_store WHERE bucket=? AND id=?").bind(bucket,id).first()
      return row?.payload??null
    }
    await env.DB.prepare("INSERT INTO toki_store(bucket,id,payload) VALUES(?,?,?) ON CONFLICT(bucket,id) DO UPDATE SET payload=excluded.payload").bind(bucket,id,value).run()
    return value
  })
}
function workerSource(table){
  return [respond,handleWorker].join("\n")+"\nconst table="+JSON.stringify(table)+";\nexport default {fetch(request,env){return handleWorker(table,request,env)}};\n"
}
function serve(table,port=3000){
  const http=require("node:http")
  let db,storage
  const token=process.env.TOKI_TOKEN
  if(table.some(r=>r.kind==="store")){
    if(!token||!process.env.TOKI_DB)throw Error("Set TOKI_TOKEN and TOKI_DB before serving a store.")
    db=new (require("node:sqlite").DatabaseSync)(process.env.TOKI_DB)
    db.exec("CREATE TABLE IF NOT EXISTS toki_store(bucket TEXT,id TEXT,payload TEXT NOT NULL,PRIMARY KEY(bucket,id))")
    const read=db.prepare("SELECT payload FROM toki_store WHERE bucket=? AND id=?")
    const write=db.prepare("INSERT INTO toki_store VALUES(?,?,?) ON CONFLICT(bucket,id) DO UPDATE SET payload=excluded.payload")
    const remove=db.prepare("DELETE FROM toki_store WHERE bucket=? AND id=?")
    storage=(bucket,id,value)=>{
      if(value===null)return remove.run(bucket,id).changes?'{"deleted":true}':null
      if(value===undefined)return read.get(bucket,id)?.payload??null
      write.run(bucket,id,value);return value
    }
  }
  const server=http.createServer(async(req,res)=>{
    try{
      if(token&&req.headers.authorization!=="Bearer "+token){res.writeHead(401,{"WWW-Authenticate":"Bearer"});res.end("Unauthorized");return}
      const options={method:req.method}
      if(req.method==="POST"){options.body=req;options.duplex="half"}
      const request=new Request("http://127.0.0.1"+req.url,options)
      const response=await respond(table,request,storage)
      res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text())
    }catch{res.writeHead(400);res.end("Bad request")}
  })
  server.once("close",()=>db?.close())
  server.requestTimeout=15000
  return server.listen(port,"127.0.0.1")
}
if(typeof module!=="undefined")module.exports={routes,respond,serve,workerSource}
