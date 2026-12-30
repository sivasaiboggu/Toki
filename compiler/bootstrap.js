"use strict"
const fs = require("node:fs")
const path = require("node:path")
const {run,compile,validateSeed,simplify} = require("../toki")
const seed = fs.readFileSync(path.join(__dirname,"seed.toki"),"utf8")

// Only instantiate the compiler generated from our own bundled seed.
function instantiate(js){
  const host = {
    len:x=>Array.from(x).length,
    split:(x,y)=>y?x.split(y):Array.from(x),
    join:(x,y)=>x.join(y),
    contains:(x,y)=>x.includes(y),
    drop:(x,n)=>x.slice(n),
    append:(x,y)=>[...x,y],
    assert:x=>{if(!x)throw Error("Unsupported Seed syntax.")}
  }
  const fn = new Function(...Object.keys(host).map(k=>"t_"+k),"t_ask","t_say",'"use strict";\n'+js)
  return source=>{
    let output=""
    fn(...Object.values(host),()=>source,(...args)=>{output+=args.join(" ")+"\n"})
    return output
  }
}
function bootstrap(){
  const first = run(seed,{ask:()=>seed})
  const second = instantiate(first)(seed)
  if(!first || first!==second)throw Error("Seed compiler failed to reproduce itself.")
  return instantiate(second)
}
function translate(source){
  source=simplify(source)
  compile(source)
  validateSeed(source)
  return bootstrap()(source)
}
module.exports={bootstrap,translate,instantiate,seed}
if(require.main===module){
  bootstrap()
  console.log("Seed reproduced its compiler byte for byte.")
}
