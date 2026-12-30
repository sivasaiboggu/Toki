"use strict"
const fs=require("node:fs"),path=require("node:path")
async function data(file,args){
 const lines=fs.readFileSync(file,"utf8").split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!x.startsWith("#"))
 const name=lines.shift()?.match(/^database ([A-Za-z]\w{0,39})$/)?.[1]
 if(!name)throw Error("Start with database Students")
 const pg=args.includes("--postgres")
 let db,query
 if(pg){
   if(!process.env.DATABASE_URL)throw Error("Set DATABASE_URL for PostgreSQL.")
   const {Client}=require("pg")
   db=new Client({connectionString:process.env.DATABASE_URL});await db.connect()
   query=async(sql,params)=>(await db.query(sql,params)).rows
 }else{
   const {DatabaseSync}=require("node:sqlite")
   db=new DatabaseSync(path.resolve(path.dirname(file),name+".sqlite"))
   query=(sql,params=[])=>db.prepare(sql).all(...params)
 }
 try{
   await query("BEGIN")
   await query("CREATE TABLE IF NOT EXISTS toki_records (collection TEXT, payload TEXT)")
   for(const line of lines){
     if(line==="show all "+name){
       for(const row of await query("SELECT payload FROM toki_records WHERE collection="+(pg?"$1":"?"),[name]))console.log(row.payload)
       continue
     }
     if(!line.startsWith("save "))throw Error("Try save name, age")
     const values=line.slice(5).split(",").map(k=>k.trim()).map(k=>{
       const value=args.find(v=>v.startsWith(k+"="))
       if(!/^[a-zA-Z_]\w*$/.test(k)||!value)throw Error("Provide "+k+"=value")
       return [k,value.slice(k.length+1)]
     })
     await query("INSERT INTO toki_records VALUES ("+(pg?"$1,$2":"?,?")+")",[name,JSON.stringify(Object.fromEntries(values))])
   }
   await query("COMMIT")
 }catch(e){await query("ROLLBACK");throw e}finally{if(pg)await db.end();else db.close()}
}
module.exports=async function services(cmd,[file,...args]){
 if(cmd==="data")return data(file,args)
 if(cmd==="pack"){
   if(!/^[\w-]+\.toki$/.test(path.basename(file)))throw Error("Choose a .toki module.")
   const dir=path.resolve("packages")
   if(!fs.existsSync(dir))fs.mkdirSync(dir)
   if(fs.realpathSync(dir)!==dir)throw Error("Use a local packages directory.")
   const bytes=fs.readFileSync(file)
   require("./toki").compile(bytes.toString())
   fs.writeFileSync(path.join(dir,path.basename(file)),bytes,{flag:"wx"})
   console.log('use "packages/'+path.basename(file)+'"');return
 }
 const url=new URL(cmd==="ai"?"http://127.0.0.1:11434/api/generate":file)
 if(!args.includes("--allow="+url.origin))throw Error("Grant this origin explicitly with --allow="+url.origin)
 if(cmd==="socket"){
   if(!["ws:","wss:"].includes(url.protocol))throw Error("Use ws or wss")
   return new Promise((resolve,reject)=>{
     const ws=new WebSocket(url)
     const timer=setTimeout(()=>{ws.close();reject(Error("Timed out"))},10000)
     ws.onmessage=e=>{console.log(e.data);clearTimeout(timer);ws.close();resolve()}
     ws.onerror=()=>{clearTimeout(timer);reject(Error("Connection failed"))}
     ws.onclose=()=>{clearTimeout(timer);reject(Error("Socket closed"))}
   })
 }
 if(!["https:","http:"].includes(url.protocol))throw Error("Use HTTP or HTTPS")
 const opts={signal:AbortSignal.timeout(30000),redirect:"error"}
 if(cmd==="ai"){
   if(!process.env.TOKI_MODEL)throw Error("Set TOKI_MODEL to an installed local model.")
   Object.assign(opts,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:process.env.TOKI_MODEL,prompt:file,stream:false})})
 }
 const response=await fetch(url,opts)
 if(!response.ok)throw Error("HTTP "+response.status)
 let size=0,chunks=[]
 for await(const part of response.body||[]){if((size+=part.length)>1048576)throw Error("Response exceeds 1 MiB");chunks.push(part)}
 const text=Buffer.concat(chunks).toString()
 console.log(cmd==="ai"?JSON.parse(text).response:text)
}
