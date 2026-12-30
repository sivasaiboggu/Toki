"use strict"
// Native Wasm control flow and locals. Values cross the runtime ABI as externref.
// Import names encode immutable operation parameters, never executable source.
const fs=require("node:fs"),path=require("node:path")
const toki=require("../toki")
const {bootstrap,instantiate}=require("./bootstrap")
// Compile the same scanner that lexes Seed into the hosted parser.
const seedText=require("./bootstrap").seed
const scannerEnd=seedText.indexOf("\nfn emit(tokens)")
if(scannerEnd<0)throw Error("Missing Seed scanner boundary")
const front=seedText.slice(0,scannerEnd)+fs.readFileSync(path.join(__dirname,"frontend.toki"),"utf8")
function bootstrapFrontend(emit,link){
  const seedCompiler=bootstrap()
  const [parse,u,assemble]=instantiate(seedCompiler(front),true),rows=seedCompiler.scanRows(front)
  const first=emit(parse(rows,0)[0],u,assemble)
  const stage=link(first).exported
  const second=emit(stage["fn:lower"](rows,0)[0],stage["fn:unsigned"],stage["fn:assemble"])
  if(!Buffer.from(first).equals(Buffer.from(second)))throw Error("Wasm parser stages differ")
  return second
}

function compiler({lexScript,simplify,compile,usesAsync,run},parserModule,bootstrap){
  function rebuild(){
    return parserModule=bootstrap(emit,link)
  }
  function tokenize(source,stage){
    // Bound scanner work because Seed uses immutable list append.
    const scan=stage["fn:scan"]
    const lines=source.split(/\r?\n/)
    if(scan&&source.length<=8192&&lines.length<=512&&lines.every(row=>
      row.length<=240&&/^[\t\r -~]*$/.test(row)&&!/^\s*(count\s+to|(?:repeat\s+\d+\s+(?:times\s+)?)?show)\s/i.test(row)
    )){
      return lines.map(row=>scan(row,true).concat("","",""))
    }
    const rows=[]
    let row=[]
    for(const [word] of lexScript(source)){
      if(word==="\n"){row.push("","","");rows.push(row);row=[]}
      else row.push(word)
    }
    return rows
  }
  function emit(nodes,unsigned,assemble){
    const cache=new Map()
    const u=n=>{
      if(!cache.has(n))cache.set(n,unsigned(n))
      return cache.get(n)
    }
    const sized=a=>u(a.length).concat(a)
    const str=s=>sized([...new TextEncoder().encode(s)])
    const ref=111,i32=127
    const imports=[],types=[],defs=[],functions=new Map(),classes=new Map(),importIds=new Map(),typeIds=new Map()
    const type=(arity,result=ref)=>{
      if(arity>512)throw Error("Use at most 512 arguments per Wasm call.")
      const key=arity+"/"+result
      if(!typeIds.has(key)){
        typeIds.set(key,types.length)
        types.push([96,...sized(Array(arity).fill(ref)),1,result])
      }
      return typeIds.get(key)
    }
    function define(name,params,body,line,generic="",fields=[]){
      const fn={name,line,params:[...fields,...params],body,generic,idx:defs.length,code:[]}
      defs.push(fn);functions.set(name,fn)
    }
    for(const [op,line,name,args,generic,body] of nodes){
      if(op==="fn")define(name,args,body,line,generic)
      if(op==="class"){
        const fields=args.filter(x=>x[0]==="property").map(a=>a.slice(2))
        const methods=[]
        for(const m of args.filter(x=>x[0]==="fn")){
          const id=name+"."+m[2]
          define(id,m[3],m[5],m[1],"",fields)
          methods.push([m[2],m[3].length,id])
        }
        classes.set(name,{fields,methods,line})
      }
    }
    define("@main",[],nodes,1)
    for(const fn of defs){
      const code=fn.code,env=new Map(),tags=new Map()
      let line=fn.line,locals=0
      const put=(...a)=>code.push(...a)
      const local=()=>locals++
      const get=i=>{if(i===undefined)throw Error("Missing local at line "+line);put(32,...u(i))}
      const set=i=>put(33,...u(i))
      function call(op,arg,count,result=ref){
        const key=JSON.stringify([op,arg,line,count])
        if(!importIds.has(key)){
          importIds.set(key,imports.length)
          imports.push([...str("toki"),...str(key),0,...u(type(count,result))])
        }
        put(16,...u(importIds.get(key)))
      }
      const discard=(...args)=>{call(...args);put(26)}
      const constant=v=>call("literal",v,0)
      const test=()=>call("truth",null,1,i32)
      function expression(tree,scope){
        const [kind,a,b,c]=tree
        const visit=v=>expression(v,scope)
        if(kind==="key")return constant(a.startsWith('"')?JSON.parse(a):a)
        if(kind==="atom"){
          if(a.startsWith('"')){
            const text=JSON.parse(a),parts=text.split(/\$\{([\p{L}_][\p{L}\p{M}_0-9]*)\}/gu)
            if(parts.length===1)return constant(text)
            parts.forEach((v,i)=>i%2?get(scope.get(v)):constant(v))
            return call("interpolate",null,parts.length)
          }
          if(/^\d/.test(a))return constant(Number(a))
          if(a==="true"||a==="false")return constant(a==="true")
          return get(scope.get(a))
        }
        if(kind==="binary"){
          visit(b)
          if(a==="and"||a==="or"){
            const tmp=local()
            put(34,...u(tmp));test()
            put(4,ref)
            if(a==="and")visit(c);else get(tmp)
            put(5)
            if(a==="or")visit(c);else get(tmp)
            put(11);return
          }
          visit(c);return call("binary",a,2)
        }
        if(kind==="unary"){visit(b);return call("unary",a,1)}
        if(kind==="group"){
          b.forEach(visit)
          return call("group",a,b.length)
        }
        if(kind==="index"||kind==="field"){
          visit(a)
          if(kind==="index")visit(b);else constant(b)
          return call("at",null,2)
        }
        if(kind==="call"){
          if(a[0]==="field"){
            visit(a[1]);b.forEach(visit);return call("invoke",a[2],b.length+1)
          }
          const name=a[1]
          if(functions.has(name)){
            b.forEach(visit);put(16,{target:functions.get(name).idx});return
          }
          if(classes.has(name)){
            b.forEach(visit);return call("class",[name,classes.get(name)],b.length)
          }
          if(name==="parallel"){
            b.slice(1).forEach(visit);return call("parallel",b[0][1],b.length-1)
          }
          b.forEach(visit)
          return call(name==="delay"?"delay":"builtin",name,b.length)
        }
        throw Error("Unhandled expression "+kind)
      }
      function block(rows,scope){
        for(const [op,n,a,b,c,d] of rows){
          line=n
          const visit=v=>expression(v,scope)
          if(op==="fn"||op==="class")continue
          if(op==="store"){
            if(c!=="=")get(scope.get(a))
            visit(d)
            if(c!=="=")call("binary",c[0],2)
            if(!scope.has(a))scope.set(a,local())
            const slot=scope.get(a)
            if(b)tags.set(slot,b)
            if(tags.has(slot))call("typed",tags.get(slot),1)
            set(slot)
          }else if(op==="return"){visit(a[0]);put(15)}
          else if(["say","print","chart","assert"].includes(op)){
            a.forEach(visit);discard(op,null,a.length)
          }else if(op==="if"){
            visit(a);test();put(4,64);block(b,new Map(scope))
            if(c.length){put(5);block(c,new Map(scope))}
            put(11)
          }else if(op==="try"){
            const slot=local()
            put(6,64);block(a,new Map(scope));put(7,0);set(slot)
            block(c,new Map(scope).set(b,slot));put(11)
          }else if(["repeat","while","for"].includes(op)){
            const inner=new Map(scope),iter=local()
            if(op!=="while"){visit(a);call("iterator",op,1);set(iter)}
            put(2,64,3,64)
            if(op==="while"){visit(a);test()}
            else{get(iter);call("more",null,1,i32)}
            put(69,13,1);discard("tick",null,0)
            if(op==="for"){
              const index=local();inner.set(d,index)
              get(iter);call("item",null,1);set(index)
            }
            block(b,inner);put(12,0,11,11)
          }else throw Error("Unhandled statement "+op)
        }
      }
      let genericSlot
      for(const [name,tag] of fn.params){
        const slot=local();env.set(name,slot)
        if(!tag)continue
        if(tag!==fn.generic)tags.set(slot,tag)
        if(tag===fn.generic){
          if(genericSlot===undefined)genericSlot=slot
          else{get(slot);get(genericSlot);discard("same",null,2)}
        }else{get(slot);discard("typed",tag,1)}
      }
      discard("tick",null,0)
      block(fn.body,env)
      put(208,ref,11)
      fn.extra=locals-fn.params.length
      fn.type=type(fn.params.length)
    }
    const tagType=types.length
    types.push([96,1,ref,0])
    const offset=imports.length
    imports.push([...str("toki"),...str("error"),4,0,...u(tagType)])
    const bodies=defs.map(f=>sized([1,...u(f.extra),ref].concat(f.code.flatMap(v=>typeof v==="number"?[v]:u(v.target+offset)))))
    const exports=defs.map(f=>[...str(f.name==="@main"?"run":"fn:"+f.name),0,...u(offset+f.idx)])
    return Uint8Array.from(assemble(types,imports,defs.map(f=>u(f.type)),exports,bodies).flat(3))
  }

  function link(bytes,options={}){
    const mod=new WebAssembly.Module(bytes)
    const operations=WebAssembly.Module.imports(mod)
    const asyncMode=operations.some(o=>/^\["(delay|parallel)"/.test(o.name))
    if(asyncMode&&typeof WebAssembly.Suspending!=="function")throw Error("Async Wasm requires JSPI support.")
    const {api,output}=run("",{...options,runtime:true})
    const error=new WebAssembly.Tag({parameters:["externref"]})
    const toki=Object.assign(Object.create(null),{error})
    const exported=Object.create(null)
    const trap=e=>{if(e instanceof WebAssembly.Exception)throw e;throw new WebAssembly.Exception(error,[api.recover(e)])}
    for(const op of operations){
      if(op.name==="error")continue
      const [kind,key,n]=JSON.parse(op.name)
      const implementation=(...args)=>{
        const [x,y]=args
        switch(kind){
          case "literal":return key
          case "truth":return +!!x
          case "tick":return api.tick()
          case "binary":return api.binary(key,x,y,n)
          case "unary":return key==="not"?!x:api.num(-api.numeric(x,n),n)
          case "group":
            if(key==="(")return api.tuple(args,n)
            if(key==="[")return api.array(args,n)
            return api.dictionary(Array.from({length:args.length/2},(_,i)=>[args[2*i],args[2*i+1]]),n)
          case "interpolate":return api.interpolate(args,n)
          case "typed":return api.typed(x,key,n)
          case "same":return api.typed(x,api.kind(y),n)
          case "at":return api.at(x,y,n)
          case "print":case "say":return api.say(...args)
          case "chart":return api.chart(x,n)
          case "assert":return api.check(x,n,"Assertion failed.")
          case "iterator":return {i:0,size:key==="for"?api.list(x,n).length:api.count(x,n),data:x}
          case "more":return +(x.i++<x.size)
          case "item":return x.data[x.i-1]
          case "builtin":return api.builtin(key,x,n,y??null)
          case "delay":return api.delay(x,y,n)
          case "parallel":return api.parallel(exported["fn:"+key],x,n,y)
          case "class":{
            const [name,{fields,methods,line}]=key
            const data=fields.map(([field,type],i)=>[field,api.typed(args[i],type,line)])
            const bound=methods.map(([method,count,id])=>{
              const f=(...rest)=>exported["fn:"+id](...args,...rest)
              Object.defineProperty(f,"length",{value:count})
              return [method,f]
            })
            return api.instance(name,data,bound,n)
          }
          case "invoke":return api.invoke(x,key,args.slice(1),n)
          default:throw Error("Unknown runtime operation")
        }
      }
      const guarded=(...args)=>{
        try{
          const value=implementation(...args)
          return value instanceof Promise?value.catch(trap):value
        }catch(e){return trap(e)}
      }
      toki[op.name]=asyncMode&&["delay","parallel","invoke"].includes(kind)?new WebAssembly.Suspending(guarded):guarded
    }
    const instance=new WebAssembly.Instance(mod,{toki})
    for(const [name,f] of Object.entries(instance.exports))exported[name]=asyncMode?WebAssembly.promising(f):f
    function rethrow(e){if(e instanceof WebAssembly.Exception&&e.is(error))throw Error(e.getArg(error,0));throw e}
    return {output,exported,execute:async()=>{try{await exported.run();return output()}catch(e){rethrow(e)}}}
  }

  function managed(source){
    compile(source,usesAsync(source)?"async":"js")
    source=simplify(source)
    const stage=link(parserModule||rebuild()).exported
    const rows=tokenize(source,stage)
    const [nodes,stop]=stage["fn:lower"](rows,0)
    if(stop!==rows.length)throw Error("Incomplete script parse")
    return emit(nodes,stage["fn:unsigned"],stage["fn:assemble"])
  }
  return {managed,link,rebuild}
}
const backend=compiler(toki,null,bootstrapFrontend)
function browserCompiler(){
  const bytes=Buffer.from(backend.rebuild()).toString("base64")
  return '\n;const managedCompiler=('+compiler+')({lexScript,simplify,compile,usesAsync,run},Uint8Array.from(atob("'+bytes+'"),c=>c.charCodeAt(0)))\n'
}
module.exports={...backend,browserCompiler}
