const fs=require("node:fs")
const {routes,respond}=require("./server")
require("./build")
const page=name=>fs.readFileSync("dist/"+name+".html").toString("base64")
const api=routes(fs.readFileSync("examples/server.toki","utf8"))
const showcase=Object.fromEntries(["forma","atlas","folio"].map(name=>{
  const html=require("./studio").web(fs.readFileSync("examples/"+name+".toki","utf8"),fs.readFileSync("paper.css","utf8"))
  return ["/"+name,Buffer.from(html).toString("base64")]
}))
const source=`
const showcase=${JSON.stringify(showcase)}
const index="${page("index")}",docs="${page("docs")}"
const api=${JSON.stringify(api)}
${respond.toString()}
export default {
  async fetch(request){
    const path=new URL(request.url).pathname
    if(path.startsWith("/api/"))return respond(api,request)
    if(!["GET","HEAD"].includes(request.method))return new Response("Method not allowed",{status:405,headers:{Allow:"GET, HEAD"}})
    const data=["/","/index.html"].includes(path)?index:["/docs","/docs/","/docs.html"].includes(path)?docs:showcase[path]
    if(!data)return new Response("Not found",{status:404})
    return new Response(request.method==="HEAD"?null:Uint8Array.from(atob(data),c=>c.charCodeAt(0)),{headers:{"Content-Type":"text/html; charset=utf-8","X-Content-Type-Options":"nosniff"}})
  }
}`
fs.mkdirSync("dist/server",{recursive:true})
fs.writeFileSync("dist/server/index.js",source)
if(process.argv.includes("--site")){
  fs.mkdirSync("dist/.openai",{recursive:true})
  fs.copyFileSync(".openai/hosting.json","dist/.openai/hosting.json")
  for(const name of ["index","docs"])fs.unlinkSync("dist/"+name+".html")
}
