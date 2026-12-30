"use strict"
const fs = require("node:fs")
const path = require("node:path")
const seed = fs.readFileSync(path.join(__dirname,"seed.toki"),"utf8")

// Only instantiate the compiler generated from our own bundled seed.
function instantiate(js,frontend=false){
  const host = {
    len:x=>Array.from(x).length,
    range:n=>{if(!Number.isInteger(n)||n<0||n>100000)throw Error("Invalid range.");return Array.from({length:n},(_,i)=>i+1)},
    sum:xs=>xs.reduce((a,b)=>a+b,0),
    abs:Math.abs,round:Math.round,ceil:Math.ceil,floor:Math.floor,sqrt:Math.sqrt,
    upper:x=>x.toUpperCase(),lower:x=>x.toLowerCase(),
    take:(xs,n)=>xs.slice(0,n),
    split:(x,y)=>y?x.split(y):Array.from(x),
    join:(x,y)=>x.join(y),
    contains:(x,y)=>x.includes(y),
    drop:(x,n)=>x.slice(n),
    append:(x,y)=>[...x,y],
    assert:x=>{if(!x)throw Error("Unsupported Seed syntax.")}
  }
  const checks={number:x=>typeof x==="number",text:x=>typeof x==="string",list:Array.isArray,bool:x=>typeof x==="boolean"}
  const validators=Object.entries(checks).map(([type,test])=>value=>{if(!test(value))throw Error("Expected "+type+".")})
  if(frontend==="scanner")js="return t_scan;\n"+js
  else if(frontend)js+="\nreturn [t_lower,t_unsigned,t_assemble];"
  const fn = new Function(...Object.keys(checks).map(k=>"check_t_"+k),...Object.keys(host).map(k=>"t_"+k),"t_ask","t_say",'"use strict";\n'+js)
  if(frontend)return fn(...validators,...Object.values(host),null,null)
  return source=>{
    let output=""
    fn(...validators,...Object.values(host),()=>source,(...args)=>{output+=args.join(" ")+"\n"})
    return output
  }
}
function bootstrap(){
  const initial = fs.readFileSync(path.join(__dirname,"stage0.txt"),"utf8")
  const first = instantiate(initial)(seed)
  const second = instantiate(first)(seed)
  if(!first || initial!==first || first!==second)throw Error("Seed compiler failed to reproduce itself.")
  const translate=instantiate(second)
  const scan=instantiate(second,"scanner")
  // Trusted Seed-subset compiler sources only. Keep identifiers intact for lower().
  translate.scanRows=source=>source.split(/\r?\n/).map(line=>scan(line,true).concat("","",""))
  return translate
}
function translate(source){
  const {simplify,compile,validateSeed}=require("../toki")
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
