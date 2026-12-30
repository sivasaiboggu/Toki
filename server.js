"use strict"
// Shared route compiler and request handler for Node, Studio and Workers.
function routes(source){
  const rows=source.split(/\r?\n/).map((s,i)=>[s.trim(),i+1]).filter(([line])=>line&&!line.startsWith("#"))
  if(!/^server(?:\s+[^=:(]|$)/i.test(rows[0]?.[0]||""))return null
  if(source.length>60000)throw Error("Keep programs under 60,000 characters.")
  rows.shift()
  const table=[]
  for(const [line,n] of rows){
    const fail=s=>{throw Error("Line "+n+" · "+s)}
    const m=line.match(/^(get|post)\s+(\/[A-Za-z0-9_/:.-]*)\s+(text|json)\s+(.+)$/i)
    if(!m)fail("Try get /hello text Hello!")
    let [,method,path,kind,body]=m
    method=method.toUpperCase();kind=kind.toLowerCase()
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
async function respond(table,request){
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
function workerSource(table){
  return respond.toString()+"\nconst table="+JSON.stringify(table)+";\nexport default {fetch(request){return respond(table,request)}};\n"
}
function serve(table,port=3000){
  const http=require("node:http")
  const server=http.createServer(async(req,res)=>{
    try{
      const token=process.env.TOKI_TOKEN
      if(token&&req.headers.authorization!=="Bearer "+token){res.writeHead(401,{"WWW-Authenticate":"Bearer"});res.end("Unauthorized");return}
      const options={method:req.method}
      if(req.method==="POST"){options.body=req;options.duplex="half"}
      const request=new Request("http://127.0.0.1"+req.url,options)
      const response=await respond(table,request)
      res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text())
    }catch{res.writeHead(400);res.end("Bad request")}
  })
  server.requestTimeout=15000
  return server.listen(port,"127.0.0.1")
}
if(typeof module!=="undefined")module.exports={routes,respond,serve,workerSource}
