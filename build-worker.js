const fs=require("node:fs")
const {routes,respond}=require("./server")
require("./build")
const page=name=>fs.readFileSync("dist/"+name+".html").toString("base64")
const api=routes(fs.readFileSync("examples/server.toki","utf8"))
const showcase=Object.fromEntries(["knot","bloom","helix","prism","volley","drift","pulse","interval","motif","flux","surface","forma","atlas","folio"].map(name=>{
  const html=require("./studio").web(fs.readFileSync("examples/"+name+".toki","utf8"),fs.readFileSync("paper.css","utf8"))
  return ["/"+name,Buffer.from(html).toString("base64")]
}))
const release=process.argv.includes("--site")||process.argv.includes("--release")
if(release)require("node:child_process").execFileSync("python3",["release.py"])
const source=`
const zip="${release?fs.readFileSync("dist/source.zip").toString("base64"):""}"
const resources=${JSON.stringify(Object.fromEntries(["LICENSE","CONTRIBUTING.md","ROADMAP.md","results.txt"].map(file=>["/"+file,fs.readFileSync(file,"utf8")])))}

${require("./catalog-store").toString()}
${require("./publishers").toString()}
const manifest=${JSON.stringify(require("./registry").registry())}
const showcase=${JSON.stringify(showcase)}
const index="${page("index")}",docs="${page("docs")}"
const api=${JSON.stringify(api)}
${respond.toString()}
export default {
  async fetch(request,env={}){
    const path=new URL(request.url).pathname
    if(path==="/health"||path.startsWith("/publishers/"))return publishers(request,env.DB)
    if(path==="/registry.json"||path.startsWith("/registry/")){
      if(!["GET","HEAD"].includes(request.method))return new Response(null,{status:405})
      let catalog=manifest
      if(env.DB){
        try{catalog=await catalogStore(env.DB,manifest)}
        catch{return new Response("Catalog unavailable",{status:503})}
      }
      const entry=catalog.find(x=>path==="/registry/"+x.name+"@"+x.version+".toki")
      if(!entry&&path!=="/registry.json")return new Response(null,{status:404})
      const body=entry?entry.source:JSON.stringify(catalog.map(({name,version,sha256})=>({name,version,sha256,storage:env.DB?"d1":"bundled",path:"/registry/"+name+"@"+version+".toki"})))
      return new Response(request.method==="HEAD"?null:body,{headers:{"Content-Type":entry?"text/plain; charset=utf-8":"application/json","X-Content-Type-Options":"nosniff","Cache-Control":"no-cache"}})
    }
    if(path.startsWith("/api/"))return respond(api,request)
    if(!["GET","HEAD"].includes(request.method))return new Response("Method not allowed",{status:405,headers:{Allow:"GET, HEAD"}})
    if(Object.hasOwn(resources,path))return new Response(request.method==="HEAD"?null:resources[path],{headers:{"Content-Type":"text/plain; charset=utf-8","X-Content-Type-Options":"nosniff"}})
    if(path==="/offline.html"||path==="/toki-source.zip"&&zip){
      const offline=path==="/offline.html"
      return new Response(request.method==="HEAD"?null:Uint8Array.from(atob(offline?index:zip),c=>c.charCodeAt(0)),{headers:{"Content-Type":offline?"text/html; charset=utf-8":"application/zip","Content-Disposition":offline?"attachment; filename=Toki-Studio.html":"attachment; filename=Toki-source.zip","X-Content-Type-Options":"nosniff"}})
    }
    const data=["/","/index.html"].includes(path)?index:["/docs","/docs/","/docs.html"].includes(path)?docs:showcase[path]
    if(!data)return new Response("Not found",{status:404})
    return new Response(request.method==="HEAD"?null:Uint8Array.from(atob(data),c=>c.charCodeAt(0)),{headers:{"Content-Type":"text/html; charset=utf-8","X-Content-Type-Options":"nosniff"}})
  }
}`
fs.mkdirSync("dist/server",{recursive:true})
fs.writeFileSync("dist/server/index.js",source)
if(process.argv.includes("--site")){
  fs.unlinkSync("dist/source.zip")
  fs.mkdirSync("dist/.openai",{recursive:true})
  fs.cpSync("drizzle","dist/drizzle",{recursive:true})
  fs.copyFileSync(".openai/hosting.json","dist/.openai/hosting.json")
  for(const name of ["index","docs"])fs.unlinkSync("dist/"+name+".html")
}
