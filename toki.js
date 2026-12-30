"use strict";
// Toki 1.0 candidate. Compile only parsed tokens to JS. Names are mapped to fresh slots.
// Keep one output line per input line so errors and breakpoints stay aligned.
function simplify(source){
  if(source.length>60000)throw Error("Keep programs under 60,000 characters.")
  const inputs=new Set()
  return source.split(/\r?\n/).map(row=>{
    const input=row.match(/^\s*ask\s+([a-zA-Z_]\w*)\s+(number|text)\s*$/)
    if(input)inputs.add(input[1])
    const calculation=row.match(/^\s*show\s+(\w+)\s*([+*/-])\s*(\w+)\s*$/)
    if(calculation&&inputs.has(calculation[1])&&inputs.has(calculation[3]))return "say "+calculation.slice(1).join(" ")
    if(input)return input[1]+" = "+input[2]+"(ask("+JSON.stringify(input[1])+"))"
    const bind=row.match(/^\s*let\s+([\p{L}_][\p{L}\p{M}\d_]*)\s+(?:be|=)\s+(.+)$/u)
    if(bind)return bind[1]+" = "+bind[2]
    const update=row.match(/^\s*(add|subtract)\s+(.+?)\s+(to|from)\s+([\p{L}_][\p{L}\p{M}\d_]*)\s*$/u)
    if(update&&((update[1]==="add")===(update[3]==="to")))
      return update[4]+(update[1]==="add"?" += ":" -= ")+update[2]
    const times=row.match(/^\s*(\d+)\s+times(?:\s+(.+))?$/)
    if(times)return "repeat "+times[1]+(times[2]?" "+times[2]:"")
    const calc=row.match(/^\s*(?:calculate\s+|=\s*)(.+)$/)
    if(calc&&!/^\s*=/.test(calc[1])&&!/^\s*calculate\s*[+*-]=/.test(row))return "say "+calc[1]
    if(/^\s*\d[\d .+*/%()-]*$/.test(row))return "say "+row.trim()
    return row
  }).join("\n")
}

function lexScript(source){
  const tokens=[]
  source.split(/\r?\n/).forEach((row,i)=>{
    const simple=row.match(/^\s*count\s+to\s+(\d+)\s*$/i)
    if(simple)row="say range("+simple[1]+")"
    const plain=row.match(/^(\s*(?:repeat\s+\d+\s+(?:times\s+)?)?)show\s+(.+)$/)
    if(plain&&!/^[=:(]/.test(plain[2].trim()))row=plain[1]+"say "+JSON.stringify(plain[2].trim())
    for(const [s] of row.matchAll(/#[^\n]*|"(?:\\.|[^"\\])*"|\d+(?:\.\d+)?|[\p{L}_][\p{L}\p{M}_0-9]*|\+=|-=|\*=|==|!=|<=|>=|\S/gu)){
      if(s.startsWith("#"))break
      tokens.push([s,i+1])
    }
    tokens.push(["\n",i+1])
  })
  return tokens
}

function compile(source,target="js",report=null) {
  source=simplify(source)
  const cpp=target==="cpp",asyncMode=target==="async"||target==="asyncTrace"
  const literal=text=>cpp?"V(std::string("+Array.from(new TextEncoder().encode(text),v=>"char("+v+")").join(",").replace(/^(.+)$/,"{$1}")+"))":JSON.stringify(text)
  const values=parts=>cpp?"List{"+parts.join(",")+"}":"["+parts.join(",")+"]"
  if(source.length>60000) throw Error("Keep programs under 60,000 characters.")
  const tokens=lexScript(source)
  let p=0,serial=0
  const peek=()=>tokens[p]?.[0], line=()=>tokens[p]?.[1]||tokens.at(-1)[1]
  function fail(msg,n=line()){throw Error("Line "+n+" · "+msg)}
  function eat(s){if(peek()===s){p++;return true}return false}
  function need(s){if(!eat(s))fail(s==="\n"?"Start the next instruction on a new line.":"Expected "+s+".")}
  const ops=new Map([["or",1],["and",2],["==",3],["!=",3],["<",4],[">",4],["<=",4],[">=",4],["+",5],["-",5],["*",6],["/",6],["%",6]])
  const reserved="say if else end repeat times for in fn return true false and or not".split(" ")
  const built="sum len max min round abs upper lower mean median sorted unique reverse sqrt floor ceil text number range join split contains append take drop ask keys values has set union intersection difference fit predict".split(" ")
  function suggestion(key){
    const matches=[...scope.keys()].filter(x=>x.length===key.length&&[...x].filter((c,i)=>c!==key[i]).length===1)
    return matches.length===1?" Did you mean "+matches[0]+"?":" Try "+key+" = 1"
  }
  let returns=null,childReturns=false,activeId=null
  const selfCalls=new Set()
  const inferred=new Map(),expressions=new Map(),shapes=new Map()
  function infer(value){
    if(expressions.has(value))return expressions.get(value)
    const plus=value.match(/^binary\("\+",(v\d+|\d+(?:\.\d+)?),(v\d+|\d+(?:\.\d+)?),\d+\)$/)
    if(plus&&infer(plus[1])==="number"&&infer(plus[2])==="number")return "number"
    if(types.has(value))return types.get(value)
    if(inferred.has(value))return inferred.get(value)
    if(/^\d|^num\(|^builtin\("(len|sum|min|max|mean|median|sqrt|abs|round|floor|ceil|number|predict)"/.test(value))return "number"
    if(/^"|^interpolate\(|^builtin\("(text|upper|lower|join|ask)"/.test(value))return "text"
    if(/^(true|false)$|^binary\("(==|!=|<|>|<=|>=)"|^builtin\("(has|contains)"/.test(value))return "bool"
    if(/^array\(|^builtin\("(range|split|sorted|reverse|take|drop|unique|append|keys|values|set|union|intersection|difference)"/.test(value))return "list"
    if(/^dictionary\(|^builtin\("fit"/.test(value))return "dict"
    if(value.startsWith("tuple("))return "tuple"
    if(/^binary\("[-*/%]"/.test(value))return "number"
    return "unknown"
  }
  // Specialize nested return types per call without mutating the generic declaration.
  function specialize(shape,generic,actual){
    if(!shape||!generic||shape.methods)return shape
    const field=f=>({kind:f.kind===generic?(actual||"unknown"):f.kind,shape:specialize(f.shape,generic,actual)})
    return Array.isArray(shape)?shape.map(field):new Map([...shape].map(([k,v])=>[k,field(v)]))
  }
  const functions=new Map(),types=new Map(),readonly=new Set()
  let scope=new Map()
  function name(){
    let s=peek()
    if(!s||!/^[_\p{L}]/u.test(s)||reserved.includes(s))fail("Choose a name like score or player.")
    p++;return s
  }
  function items(close,parse){
    let a=[]
    if(!eat(close)){do{a.push(parse())}while(eat(","));need(close)}
    return a
  }
  function expr(min=0){
    const s=peek(),n=line()
    let x
    if(eat("(")){
      x=expr()
      if(eat(",")){
        if(cpp)fail("Tuples require the JavaScript runtime.")
        const parts=[x]
        do{parts.push(expr())}while(eat(","))
        x="tuple("+values(parts)+","+n+")"
        if(report)shapes.set(x,parts.map(value=>({kind:infer(value),shape:shapes.get(value)})))
      }
      need(")")
    }
    else if(eat("{")){
      if(cpp)fail("Use the JavaScript runtime for dictionaries.")
      const seen=new Set()
      const fields=new Map()
      const entries=items("}",()=>{
        let key
        if(peek()?.startsWith('"')){
          try{key=JSON.parse(tokens[p++][0])}catch{fail("Invalid dictionary key.")}
        }else key=name()
        if(seen.has(key))fail("Duplicate dictionary key "+key+".")
        seen.add(key);need(":")
        const value=expr()
        if(report)fields.set(key,{kind:infer(value),shape:shapes.get(value)})
        return "["+JSON.stringify(key)+","+value+"]"
      })
      x="dictionary(["+entries.join(",")+"],"+n+")"
      if(report)shapes.set(x,fields)
    }
    else if(eat("[")){
      const elements=items("]",()=>expr())
      x="array("+values(elements)+","+n+")"
      if(report)shapes.set(x,elements.map(value=>({kind:infer(value),shape:shapes.get(value)})))
    }
    else if(eat("not")){
      x=(cpp?"V(!":"(!")+expr(7)+")"
      if(report)expressions.set(x,"bool")
    }
    else if(eat("-"))x="num(-numeric("+expr(7)+","+n+"),"+n+")"
    else if(eat("true")||eat("false"))x=cpp?"V("+s+")":s
    else if(/^\d/.test(s)){p++;if(!Number.isFinite(+s))fail("Number too large.",n);x=cpp?"V("+Number(s).toExponential()+")":String(+s)}
    else if(s?.startsWith('"')){
      try{x=JSON.stringify(JSON.parse(s))}catch{fail('Check the closing quote and escapes.')}
      if(x.includes("${")){
        const parts=JSON.parse(s).split(/\$\{([\p{L}_][\p{L}\p{M}_0-9]*)\}/gu)
        x="interpolate("+values(parts.map((v,i)=>{
          if(i%2===0)return literal(v)
          if(!scope.has(v))fail("Set "+v+" first."+suggestion(v))
          return scope.get(v)
        })) +","+n+")"
      }else if(cpp)x=literal(JSON.parse(s))
      p++
    }else if(s && /^[_\p{L}]/u.test(s)){
      p++
      if(eat("(")){
        if(s==="parallel"&&!functions.has(s)){
          if(!asyncMode)fail("Use the async runtime for parallel.",n)
          const key=name(),fn=functions.get(key)
          if(!fn||fn.count!==1)fail("Choose a function with one parameter.",n)
          need(",")
          const collection=expr(),limit=eat(",")?expr():"undefined"
          x="(await parallel("+fn.id+","+collection+","+n+","+limit+"))"
          if(report)expressions.set(x,"list")
          need(")")
        }else{
        const args=items(")",()=>expr())
        if(s==="delay"&&!functions.has(s)){
          if(!asyncMode)fail("Use the async runtime for delay.",n)
          if(args.length!==2)fail("delay needs milliseconds and a value.",n)
          x="(await delay("+args.join(",")+","+n+"))"
          if(report)expressions.set(x,infer(args[1]))
        }else if(built.includes(s)&&!functions.has(s)){
          if(cpp&&["keys","values","has","fit","predict"].includes(s))fail("Use the JavaScript runtime for collections.",n)
          const arity=["join","split","append","contains","take","drop","has","union","intersection","difference","fit","predict"].includes(s)?2:1
          if(args.length!==arity)fail(s+" needs "+arity+" argument(s).",n)
          x=cpp?'call("'+s+'",'+values(args)+','+n+')':'builtin("'+s+'",'+args[0]+','+n+','+(args[1]??'null')+')'
        }else{
          const f=functions.get(s)
          if(!f)fail("Define "+s+" with fn before calling it.",n)
          if(f.count!==args.length)fail(s+" needs "+f.count+" arguments.",n)
          let shared
          if(report&&f.signature){
            f.signature.forEach((type,i)=>{
              const actual=infer(args[i])
              if(!type||actual==="unknown")return
              if(type===f.generic){shared??=actual;type=shared}
              if(type!==actual)fail(s+" argument "+(i+1)+" expects "+type+", got "+actual+".",n)
            })
          }
          x=f.id+"("+(cpp?values(args):args.join(","))+")"
          if(asyncMode)x="(await "+x+")"
          if(report&&activeId===f.id)selfCalls.add(x)
          if(report&&f.result){
            expressions.set(x,f.returnArg>=0?infer(args[f.returnArg]):f.result===f.generic?(shared||"unknown"):f.result)
            const shape=f.returnArg>=0?shapes.get(args[f.returnArg]):specialize(f.shape,f.generic,shared)
            if(shape)shapes.set(x,shape)
          }
        }
        }
      }else{
        if(!scope.has(s))fail("Set "+s+" first."+suggestion(s),n)
        x=scope.get(s)
      }
    }else fail("Expected a number, text, name or list.")
    while(peek()==="["||peek()==="."){
      const dot=eat(".")
      if(dot&&cpp)fail("Use the JavaScript runtime for dictionary fields.")
      if(!dot)need("[")
      const index=dot?JSON.stringify(name()):expr()
      if(dot&&eat("(")){
        const args=items(")",()=>expr())
        const methods=report&&shapes.get(x)?.methods
        const key=JSON.parse(index),method=methods?.get(key)
        if(methods&&!method)fail("Unknown method "+key+".",n)
        if(method&&method.count!==args.length)fail(key+" needs "+method.count+" arguments.",n)
        x="invoke("+x+","+index+","+values(args)+","+n+")"
        if(asyncMode)x="(await "+x+")"
        if(method){
          const arg=args[method.arg]
          expressions.set(x,arg?infer(arg):method.result)
          const resultShape=arg?shapes.get(arg):method.shape
          if(resultShape)shapes.set(x,resultShape)
        }
        continue
      }
      const shape=report&&shapes.get(x)
      x=cpp?"item("+values([x,index])+","+n+")":"at("+x+","+index+","+n+")";if(!dot)need("]")
      if(shape){
        let field
        if(Array.isArray(shape)){
          if(/^\d+$/.test(index))field=shape[Number(index)]
          else if(shape.length&&shape.every(v=>v.kind===shape[0].kind))field={kind:shape[0].kind}
        }else if(index.startsWith('"'))field=shape.get(JSON.parse(index))
        if(field){expressions.set(x,field.kind);if(field.shape)shapes.set(x,field.shape)}
      }
    }
    while(ops.get(peek())>min){
      const op=peek();p++
      const left=x
      const y=expr(ops.get(op))
      if(cpp&&(op==="and"||op==="or"))x="([&](){V result="+x+";return "+(op==="and"?"!":"")+"result?result:"+y+";}())"
      else if(cpp)x='binary("'+op+'",'+values([x,y])+','+n+')'
      else if(op==="and"||op==="or")x="("+x+(op==="and"?"&&":"||")+y+")"
      else x='binary("'+op+'",'+x+','+y+','+n+')'
      if(report&&["-","*","/","%","<",">","<=",">="].includes(op)){
        for(const kind of [infer(left),infer(y)]){
          if(!["unknown","number"].includes(kind)&&!/^[A-Z]$/.test(kind))fail(op+" expects numbers, got "+kind+".",n)
        }
      }
      if(report&&["+", "and", "or"].includes(op)){
        const a=infer(left),b=infer(y)
        if(op==="+"&&a!=="unknown"&&b!=="unknown"&&(a!==b||!["number","text"].includes(a)))
          fail("Cannot add "+a+" and "+b+".",n)
        if(a===b)expressions.set(x,a)
        else if(op==="+"&&[a,b].includes("unknown")){
          const known=a==="unknown"?b:a
          if(["text","number"].includes(known))expressions.set(x,known)
        }
      }
    }
    return x
  }
  function block(depth=0,inFn=false){
    if(depth>100)fail("Use fewer nested blocks.")
    let code="",guaranteed=false
    while(peek()){
      if(eat("\n"))continue
      if((["else","end"].includes(peek())||(peek()==="catch"&&tokens[p+1]?.[0]!=="="))){
        if(!depth)fail("No open block for "+peek()+".")
        break
      }
      const n=line(),outer=scope
      if(target==="trace"||target==="asyncTrace")code+="trace("+n+",["+Array.from(scope,([k,v])=>'["'+k+'",'+v+']').join(",")+"]);"

      const body=(inner=new Map(outer),fn=inFn)=>{
        need("\n");scope=inner
        const result=block(depth+1,fn);scope=outer;return result
      }
      // A loop may execute zero times. Merge assignments with the entry state.
      const loopBody=inner=>{
        const entry=report&&[...outer.values()].map(id=>[id,infer(id),shapes.get(id)])
        const text=body(inner)
        if(report)for(const [id,type,shape] of entry){
          if(type!==infer(id))inferred.set(id,"unknown")
          if(shape!==shapes.get(id))shapes.delete(id)
        }
        return text
      }
      if(peek()==="try"&&tokens[p+1]?.[0]==="\n"){
        if(cpp)fail("Use the JavaScript runtime for try.")
        p++
        code+="try{"+body()+"}catch(err){"
        need("catch")
        const key=name(),slot="v"+serial++
        code+="let "+slot+"=recover(err);"+body(new Map(outer).set(key,slot))+"}"
        need("end")
      }else if(peek()==="assert"&&tokens[p+1]?.[0]!=="="){
        p++;code+=cpp?"ensure(bool("+expr()+"),"+n+",\"Assertion failed.\");":"check("+expr()+","+n+",'Assertion failed.');"
      }else if(peek()==="chart"&&tokens[p+1]?.[0]!=="="){
        p++;code+="chart("+expr()+","+n+");"
      }else if(peek()==="while"&&tokens[p+1]?.[0]!=="="){
        p++;code+="while("+expr()+"){tick();"+loopBody()+"}"
        need("end")
      }else if(eat("say")||(peek()==="print"&&tokens[p+1]?.[0]!=="="&&eat("print"))){
        const parts=[expr()]
        while(eat(","))parts.push(expr())
        code+="say("+(cpp?values(parts):parts.join(","))+");"
      }else if(eat("if")){
        const condition=expr()
        if(eat("say")){code+="if("+condition+")say("+expr()+");";need("\n");continue}
        const before=report&&new Map(inferred),initialShapes=report&&new Map(shapes)
        code+="if("+condition+"){"+body()+"}"
        const thenReturns=childReturns,then=report&&new Map(inferred),leftShapes=report&&new Map(shapes)
        if(report)for(const slot of outer.values()){
          inferred.set(slot,before.get(slot)||"unknown")
          if(initialShapes.has(slot))shapes.set(slot,initialShapes.get(slot))
          else shapes.delete(slot)
        }
        const hasElse=eat("else")
        if(hasElse){
          code+="else{"+body()+"}"
          if(thenReturns&&childReturns)guaranteed=true
        }
        if(report)for(const slot of outer.values()){
          // Only paths which reach the next statement contribute to the join.
          if(thenReturns)continue
          if(hasElse&&childReturns){
            inferred.set(slot,then.get(slot)||"unknown")
            if(leftShapes.has(slot))shapes.set(slot,leftShapes.get(slot))
            else shapes.delete(slot)
            continue
          }
          if(then.get(slot)!==inferred.get(slot))inferred.set(slot,"unknown")
          if(leftShapes.get(slot)!==shapes.get(slot))shapes.delete(slot)
        }
        need("end")
      }else if(eat("repeat")){
        const count=expr(),id=serial++;eat("times")
        const inline=eat("say")
        code+=(cpp?"for(long long i":"for(let i")+id+"=0,r"+id+"=count("+count+","+n+");i"+id+"<r"+id+";i"+id+"++){tick();"+(inline?"say("+expr()+");":loopBody())+"}"
        if(!inline)need("end")
      }else if(eat("for")){
        const key=name(),id="v"+serial++;need("in")
        const seq=expr()
        if(report){
          const items=shapes.get(seq)
          if(Array.isArray(items)&&items.length&&items.every(v=>v.kind===items[0].kind))inferred.set(id,items[0].kind)
          else if(seq.startsWith('builtin("range",'))inferred.set(id,"number")
        }
        code+=(cpp?"for(V "+id+" : sequence("+seq+","+n+"))":"for(let "+id+" of list("+seq+","+n+"))")+"{tick();"+loopBody(new Map(outer).set(key,id))+"}"
        need("end")
      }else if(peek()==="class"&&tokens[p+1]?.[0]!=="="){
        if(depth||cpp)fail("Define classes at top level in JavaScript mode.")
        p++
        const key=name(),id="f"+serial++,fields=new Map(),methods=new Set()
        if(functions.has(key)||built.includes(key))fail("Choose a new class name.")
        need("\n")
        const skip=()=>{while(eat("\n")){}}
        skip()
        while(peek()&&!["fn","end"].includes(peek())){
          const field=name();need(":")
          if(fields.has(field))fail("Duplicate field "+field)
          const type=name()
          if(!["text","number","bool","list","tuple","dict"].includes(type))fail("Unknown field type "+type)
          fields.set(field,{type,slot:"v"+serial++});readonly.add(fields.get(field).slot)
          need("\n");skip()
        }
        const local=new Map([...fields].map(([k,v])=>[k,v.slot]))
        const shape=new Map()
        shape.methods=new Map()
        for(const [field,{slot,type}] of fields){
          shape.set(field,{kind:type})
          if(report)types.set(slot,type)
        }
        functions.set(key,{id,count:fields.size,result:"class "+key,shape,signature:[...fields.values()].map(f=>f.type)})
        code+="function "+id+"("+[...local.values()].join(",")+"){tick();"
        for(const {slot,type} of fields.values())code+='typed('+slot+',"'+type+'",'+n+');'
        code+="return instance("+JSON.stringify(key)+",["+[...local].map(([k,v])=>"["+JSON.stringify(k)+","+v+"]").join(",")+"],["
        while(eat("fn")){
          const method=name()
          if(fields.has(method)||methods.has(method))fail("Duplicate member "+method)
          methods.add(method);need("(")
          const inner=new Map(local)
          const args=items(")",()=>{
            const arg=name()
            if(inner.has(arg))fail("Choose a unique parameter name.")
            const slot="v"+serial++;inner.set(arg,slot);return slot
          })
          code+="["+JSON.stringify(method)+","+(asyncMode?"async ":"")+"("+args.join(",")+")=>{tick();"
          if(eat("=")){
            scope=inner
            const result=expr()
            if(report)shape.methods.set(method,{count:args.length,result:infer(result),shape:shapes.get(result),arg:args.indexOf(result)})
            code+="return "+result+";";scope=outer
          }else{
            returns=[]
            code+=body(inner,true)+"return null;";need("end")
            const result=childReturns&&returns.length&&returns.every(t=>t===returns[0])?returns[0]:"unknown"
            if(report)shape.methods.set(method,{count:args.length,result})
            returns=null;activeId=null;selfCalls.clear()
          }
          code+="}],";need("\n");skip()
        }
        need("end");code+="],"+n+");}"
      }else if(eat("fn")){
        if(depth)fail("Define functions at the top level.",n)
        const key=name(),id="f"+serial++
        if(functions.has(key))fail(key+" is already defined.",n)
        let generic
        if(eat("<")){
          if(cpp)fail("Generics require JavaScript mode.")
          generic=name();need(">")
          if(!/^[A-Z]$/.test(generic))fail("Use a type parameter like T.")
        }
        need("(");const annotations=new Map()
        const params=items(")",()=>{
          const k=name()
          if(eat(":")){
            if(!(cpp?["number","text","bool","list"]:["number","text","bool","list","tuple","dict",generic]).includes(peek())||!peek())fail("Choose number, text, bool or list.")
            annotations.set(k,peek());p++
          }
          return k
        })
        const local=new Map(params.map(k=>[k,"v"+serial++]))
        if(local.size!==params.length)fail("Use different parameter names.",n)
        functions.set(key,{id,count:params.length,signature:params.map(k=>annotations.get(k)),generic})
        let checks=""
        let first
        for(const [k,type] of annotations){
          if(type===generic){
            const slot=local.get(k)
            if(report)inferred.set(slot,type)
            if(first)checks+="typed("+slot+",kind("+first+"),"+n+");"
            first??=slot
            continue
          }
          const slot=local.get(k);types.set(slot,type)
          checks+='typed('+slot+',"'+type+'",'+n+');'
        }
        if(cpp){
          const decl=[...local.values()].map((v,i)=>"V "+v+"=args["+i+"];").join("")
          code+="std::function<V(List)> "+id+"=[&](List args)->V{Frame guard;tick();"+decl+checks
          if(eat("=")){
            scope=local;code+="return "+expr()+";};";scope=outer;need("\n");continue
          }
          code+=body(local,true)+"return V();};";need("end");need("\n");continue
        }
        if(eat("=")){
          scope=local
          const result=expr()
          if(report)Object.assign(functions.get(key),{result:infer(result),returnArg:[...local.values()].indexOf(result),shape:shapes.get(result)})
          code+=(asyncMode?"async ":"")+"function "+id+"("+[...local.values()].join(",")+"){tick();"+checks+"return "+result+";}"
          scope=outer;need("\n");continue
        }
        returns=[];activeId=id
        const compiledBody=body(new Map(local),true)
        if(report&&returns.length&&returns.every(t=>t===returns[0])&&childReturns)
          functions.get(key).result=returns[0]
        returns=null;activeId=null;selfCalls.clear()
        code+=(asyncMode?"async ":"")+"function "+id+"("+[...local.values()].join(",")+"){tick();"+checks+compiledBody+"return null;}"
        need("end")
      }else if(eat("return")){
        if(!inFn)fail("Use return inside a function.",n)
        const result=expr()
        if(report&&returns){if(!selfCalls.has(result))returns.push(infer(result));guaranteed=true}
        code+="return "+result+";"
      }else{
        const key=name()
        if(readonly.has(scope.get(key)))fail("Class fields are read-only.")
        let annotation
        if(eat(":")){
          annotation=peek()
          if(!(cpp?["number","text","bool","list"]:["number","text","bool","list","tuple","dict"]).includes(annotation))fail("Choose number, text, bool or list.")
          if(scope.has(key))fail("Add the type on the first assignment.")
          p++
        }
        const op=peek()
        let value
        if(["+=","-=","*="].includes(op)){
          if(!scope.has(key))fail("Set "+key+" before updating it.")
          p++;const pair=[scope.get(key),expr()]
          value='binary("'+op[0]+'",'+(cpp?values(pair):pair.join(","))+','+n+')'
        }else{
          need("=")
          if(peek()==="ask"&&tokens[p+1]?.[0]?.startsWith('"')){
            p++;value=cpp?'call("ask",'+values([expr()])+','+n+')':'builtin("ask",'+expr()+','+n+')'
          }else value=expr()
        }
        if(!scope.has(key)){scope.set(key,"v"+serial++);code+=cpp?"V ":"let "}
        const slot=scope.get(key)
        if(report){
          const actual=infer(value),expected=annotation||types.get(slot)
          if(expected&&actual!=="unknown"&&actual!==expected)fail(key+" expects "+expected+", got "+actual+".",n)
          if(shapes.has(value))shapes.set(slot,shapes.get(value))
          else shapes.delete(slot)
          inferred.set(slot,expected||actual)
          report.push("Line "+n+"   "+key+" · "+(expected||actual))
        }
        if(annotation)types.set(slot,annotation)
        if(types.has(slot)){
          const expected=types.get(slot)
          const literal=/^\d/.test(value)?"number":value.startsWith('"')?"text":value.startsWith("array(")?"list":/^(true|false)$/.test(value)?"bool":null
          if(literal&&literal!==expected)fail(key+" expects "+expected+", got "+literal+".",n)
          value='typed('+value+',"'+expected+'",'+n+')'
        }
        code+=slot+"="+value+";"
      }
      need("\n");code+="\n"
    }
    childReturns=guaranteed
    return code
  }
  return block()
}

function format(source){
  let depth=0
  return source.split(/\r?\n/).map(raw=>{
    const line=raw.trim()
    const head=line.replace(/"(?:\\.|[^"\\])*"|#.*/g,"").trim()
    if(/^(else|end|catch .+)$/.test(head))depth=Math.max(0,depth-1)
    const out=line?"  ".repeat(Math.min(depth,100))+line:""
    if(/^(get|post)\s+"[^"]+"$/i.test(line)||/^\d+\s+times$/.test(head)||(/^(for|if|while|repeat|class|fn|else|try|catch)\b/.test(head)&&!(/^(if|repeat)\b.*\b(?:say|show)\b/.test(head)||/^fn\b.*\)\s*=/.test(head))))depth++
    return out
  }).join("\n")
}
function run(source,opts={}){
  let allocation=2000000
  function spend(size,n){allocation-=size;check(allocation>=0,n,"Program created too much data.")}
  const objects=new WeakMap()
  function instance(name,fields,methods,n){
    const obj=dictionary(fields,n)
    objects.set(obj,{name,methods:new Map(methods)})
    return obj
  }
  function invoke(obj,key,args,n){
    const fn=objects.get(obj)?.methods.get(key)
    check(!!fn,n,"Unknown method "+key+".")
    check(fn.length===args.length,n,key+" needs "+fn.length+" arguments.")
    return fn(...args)
  }
  function tuple(items,n){return Object.freeze(array(items,n))}
  function kind(x){
    return (objects.has(x)?"class "+objects.get(x).name:null)??(x instanceof Map?"dict":Array.isArray(x)?(Object.isFrozen(x)?"tuple":"list"):typeof x==="boolean"?"bool":typeof x==="string"?"text":x===null?"null":typeof x)
  }
  function typed(x,type,n){
    const actual=kind(x)
    check(type===actual,n,"Expected "+type+", got "+actual+".")
    return x
  }
  const recoverable=new WeakSet()
  function recover(err){if(!recoverable.has(err))throw err;return err.message}
  function dictionary(entries,n){spend(entries.length+1,n);return new Map(entries)}
  function array(x,n){spend(x.length+1,n);return x}
  function interpolate(parts,n){
    let result=""
    for(const v of parts){
      check(!Array.isArray(v),n,"Print lists with say.")
      const s=String(v);spend(s.length,n);result+=s
    }
    return result
  }
  function chart(values,n){
    list(values,n);check(values.length>0&&values.length<=80,n,"Chart needs 1 to 80 numbers.")
    values.forEach(x=>numeric(x,n))
    if(opts.chart)opts.chart(values)
    else{
      const high=Math.max(1,...values.map(Math.abs))
      for(const v of values)say(v,"█".repeat(Math.round(Math.abs(v)/high*30)))
    }
  }
  let budget=5000000,output=""
  function tick(){if(--budget<0)throw Error("Stopped after five million loop steps or calls.")}
  function check(ok,n,msg){
    if(ok)return
    const err=Error("Line "+n+" · "+msg)
    if(allocation>=0)recoverable.add(err)
    throw err
  }
  function numeric(x,n){check(typeof x==="number",n,"Expected a number.");return x}
  function num(x,n){check(Number.isFinite(x),n,"Number too large.");return x}
  function count(x,n){check(Number.isSafeInteger(x)&&x>=0,n,"Repeat needs a whole number of zero or more.");return x}
  function list(x,n){check(Array.isArray(x),n,"Expected a list like [1, 2].");return x}
  function at(x,i,n){if(x instanceof Map){check(typeof i==="string"&&x.has(i),n,"Missing dictionary key.");return x.get(i)}check(count(i,n)<list(x,n).length,n,"Index outside list. Start counting at 0.");return x[i]}
  function binary(op,a,b,n){
    if(op==="==")return a===b
    if(op==="!=")return a!==b
    if(op==="+"&&typeof a==="string"&&typeof b==="string"){
      check(a.length+b.length<=65536,n,"Text too long.");return a+b
    }
    numeric(a,n);numeric(b,n)
    if(op==="/"||op==="%")check(b!==0,n,"Cannot divide by zero.")
    switch(op){
      case "+":return num(a+b,n)
      case "-":return num(a-b,n)
      case "*":return num(a*b,n)
      case "/":return num(a/b,n)
      case "%":return a%b
      case "<":return a<b
      case ">":return a>b
      case "<=":return a<=b
      case ">=":return a>=b
    }
  }
  function builtin(k,x,n,y){
    const str=v=>{check(typeof v==="string",n,"Expected text.");return v}
    if(k==="fit"){
      list(x,n);list(y,n)
      check(x.length===y.length&&x.length>=2,n,"Provide matching lists of at least two numbers.")
      const a=builtin("mean",x,n),b=builtin("mean",y,n)
      let xx=0,xy=0
      for(let i=0;i<x.length;i++){
        tick()
        xx+=(x[i]-a)**2
        xy+=(x[i]-a)*(y[i]-b)
      }
      check(xx>0,n,"Training inputs must vary.")
      const slope=num(xy/xx,n)
      return dictionary([["slope",slope],["intercept",num(b-a*slope,n)]],n)
    }
    if(k==="predict"){
      check(x instanceof Map,n,"Expected a fitted model.")
      return num(numeric(at(x,"slope",n),n)*numeric(y,n)+numeric(at(x,"intercept",n),n),n)
    }
    if(k==="set"){spend(list(x,n).length+1,n);return [...new Set(x)]}
    if(["union","intersection","difference"].includes(k)){
      list(x,n);list(y,n);spend(x.length+y.length+1,n)
      const a=new Set(x),b=new Set(y)
      return k==="union"?[...new Set([...a,...b])]:[...a].filter(v=>b.has(v)===(k==="intersection"))
    }
    if(["keys","values","has"].includes(k)){
      check(x instanceof Map,n,"Expected a dictionary.")
      if(k==="has")return x.has(str(y))
      spend(x.size+1,n);return [...x[k]()]
    }
    if(k==="len"&&x instanceof Map)return x.size
    if(k==="ask"){
      const answer=opts.ask?.(str(x))
      check(typeof answer==="string",n,"Add an input line for "+x)
      spend(answer.length,n);return answer
    }
    if(k==="number"){
      check(typeof x==="number"||typeof x==="string"&&x.trim()!==""&&Number.isFinite(+x),n,"Expected numeric text.")
      return +x
    }
    if(k==="text")return interpolate([x],n)
    if(k==="range"){
      count(x,n);check(x<=100000,n,"range accepts up to 100000.");spend(x,n)
      return Array.from({length:x},(_,i)=>i+1)
    }
    if(["sqrt","floor","ceil"].includes(k))return num(Math[k](numeric(x,n)),n)
    if(k==="split"){
      str(x);str(y);spend(x.length+1,n);return y?x.split(y):Array.from(x)
    }
    if(k==="contains")return typeof x==="string"?x.includes(str(y)):list(x,n).includes(y)
    if(k==="join"){
      list(x,n);str(y)
      let length=Math.max(0,x.length-1)*y.length
      for(const v of x){check(!Array.isArray(v),n,"Join a flat list.");length+=String(v).length}
      spend(length,n);return x.join(y)
    }
    if(["unique","sorted","reverse","median","append","take","drop"].includes(k)){
      list(x,n);spend(x.length+1,n)
      if(k==="unique")return [...new Set(x)]
      if(k==="reverse")return [...x].reverse()
      if(k==="append")return [...x,y]
      if(k==="take")return x.slice(0,count(y,n))
      if(k==="drop")return x.slice(count(y,n))
      const a=x.map(v=>numeric(v,n)).sort((a,b)=>a-b)
      if(k==="sorted")return a
      check(a.length,n,"List is empty.")
      const i=Math.floor(a.length/2)
      return a.length%2?a[i]:a[i-1]/2+a[i]/2
    }
    if(k==="mean"){check(list(x,n).length,n,"List is empty.");return builtin("sum",x,n)/x.length}
    if(k==="len")return typeof x==="string"?Array.from(x).length:list(x,n).length
    if(k==="upper"||k==="lower"){
      check(typeof x==="string",n,"Expected text.")
      spend(x.length,n);return k==="upper"?x.toUpperCase():x.toLowerCase()
    }
    if(k==="round"||k==="abs")return Math[k](numeric(x,n))
    list(x,n);check(k==="sum"||x.length,n,"List is empty.")
    return x.reduce((a,b)=>num(k==="sum"?a+numeric(b,n):Math[k](a,numeric(b,n)),n),k==="sum"?0:k==="max"?-Infinity:Infinity)
  }
  function write(x){
    if(output.length+x.length>64000)throw Error("Output full. Print fewer values.")
    output+=x
  }
  function show(x){
    if(x instanceof Map){
      write("{");let i=0
      for(const [key,value] of x){if(i++)write(", ");write(JSON.stringify(key)+": ");show(value)}
      return write("}")
    }
    if(!Array.isArray(x))return write(String(x))
    write(Object.isFrozen(x)?"(":"[");x.forEach((v,i)=>{if(i)write(", ");show(v)});write(Object.isFrozen(x)?")":"]")
  }
  function say(...args){args.forEach((a,i)=>{if(i)write(" ");show(a)});write("\n")}
  let pending=0,waitBudget=30000
  async function delay(ms,value,n){
    count(ms,n)
    check(ms<=10000&&(waitBudget-=ms)>=0,n,"Delay exceeds the time budget.")
    await new Promise((resolve,reject)=>{
      const signal=opts.signal
      if(signal?.aborted)return reject(signal.reason)
      const cancel=()=>{clearTimeout(timer);reject(signal.reason)}
      const timer=setTimeout(()=>{signal?.removeEventListener("abort",cancel);resolve()},ms)
      signal?.addEventListener("abort",cancel,{once:true})
    })
    return value
  }
  async function parallel(fn,items,n,limit){
    const size=list(items,n).length
    if(limit!==undefined)check(Number.isInteger(limit)&&limit>=1&&limit<=64,n,"Use 1 to 64 parallel workers.")
    const width=Math.min(size,limit??size)
    check(width+pending<=64,n,"Use at most 64 concurrent tasks.")
    spend(size,n)
    const output=new Array(size)
    let cursor=0,failed=false
    pending+=width
    async function worker(){
      try{
        while(!failed&&cursor<size){
          opts.signal?.throwIfAborted()
          const index=cursor++
          output[index]=await fn(items[index])
        }
      }catch(e){failed=true;throw e}
      finally{pending--}
    }
    const results=await Promise.allSettled(Array.from({length:width},worker))
    const error=results.find(r=>r.status==="rejected")
    if(error)throw error.reason
    return output
  }
  const api={instance,invoke,kind,tuple,recover,dictionary,delay,parallel,trace:opts.trace,typed,array,chart,check,interpolate,tick,numeric,num,count,list,at,binary,builtin,say}
  if(opts.runtime)return {api,output:()=>output}
  if(opts.asyncMode){
    const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor
    const program=new AsyncFunction(...Object.keys(api),'"use strict";\n'+compile(source,opts.trace?"asyncTrace":"async"))
    return program(...Object.values(api)).then(()=>output)
  }
  new Function(...Object.keys(api),'"use strict";\n'+compile(source,opts.trace?'trace':'js'))(...Object.values(api))
  return output
}
// Lower a bounded integer kernel to a small typed IR. Reject uncertain bounds.
function kernel(source){
  source=simplify(source)
  compile(source)
  const lines=source.split(/\r?\n/).map(x=>x.split("#")[0].trim()).filter(Boolean)
  const init=lines.shift()?.match(/^([A-Za-z_]\w*)\s*=\s*(\d+)$/)
  const loop=lines.shift()?.match(/^repeat\s+(\d+)(?:\s+times)?$/)
  if(!init||!loop||Number(loop[1])>5000000)return null
  const [,key,start]=init,steps=Number(loop[1])
  if(lines.pop()?.replace(/^print /,"say ").split(/\s+/).join(" ")!=="say "+key||lines.pop()!=="end")return null
  if(!lines.length||lines.length>100)return null
  const body=[]
  for(const line of lines){
    const m=line.match(/^([A-Za-z_]\w*)\s*(=|\+=|\*=)\s*(.*)$/)
    if(!m||m[1]!==key)return null
    const src=m[2]==="="?m[3]:key+m[2][0]+"("+m[3]+")"
    const ts=src.match(/[a-zA-Z_]\w*|\d+|\S/g)
    if(!ts||ts.length>150)return null
    let i=0
    function parse(min=0){
      let t=ts[i++],x
      if(t==="("){x=parse();if(ts[i++]!==")")throw Error()}
      else if(t===key)x={kind:"local"}
      else if(/^\d+$/.test(t)&&+t<=2147483647)x={kind:"const",value:+t}
      else throw Error()
      for(;;){
        const op=ts[i],prec=op==="+"?1:op==="*"||op==="%"?2:0
        if(prec<=min)break
        i++
        const y=parse(prec)
        if(op==="%"&&(y.kind!=="const"||!y.value))throw Error()
        x={kind:op,x,y}
      }
      return x
    }
    try{body.push(parse())}catch{return null}
    if(i!==ts.length)return null
  }
  function bound(t,b){
    if(t.kind==="local")return b
    if(t.kind==="const")return t.value
    const a=bound(t.x,b),c=bound(t.y,b)
    const v=t.kind==="+"?a+c:t.kind==="*"?a*c:Math.min(a,c-1)
    if(v>2147483647)throw Error()
    return v
  }
  if(+start>2147483647)return null
  let b=+start
  if(body.at(-1).kind==="%")b=Math.max(b,body.at(-1).y.value-1)
  try{
    for(let i=0;i<Math.min(steps,64);i++){
      let next=b
      for(const t of body)next=bound(t,next)
      if(next<=b)break
      if(i===63&&steps>64){
        if(!body.every(t=>t.kind==="+"&&t.x.kind==="local"&&t.y.kind==="const"))return null
        if(b+(next-b)*(steps-i)>2147483647)return null
      }
      b=next
    }
  }catch{return null}
  return {start:+start,steps,body}
}
function emitC(ir){
  function emit(t){
    if(t.kind==="local")return "x"
    if(t.kind==="const")return String(t.value)
    return "("+emit(t.x)+t.kind+emit(t.y)+")"
  }
  return '#include <stdio.h>\nint main(void){int x='+ir.start+';\nfor(int i=0;i<'+ir.steps+';i++){\n'+ir.body.map(t=>"x="+emit(t)+";").join("\n")+'\n}\nprintf("%d\\n",x);return 0;}\n'
}
function wasm(ir){
  function bytes(n,signed=false){
    const out=[]
    do{
      let b=n&127;n>>>=7
      const more=n!==0||(signed&&(b&64))
      out.push(b|(more?128:0))
      if(!more)return out
    }while(true)
  }
  const section=(id,a)=>[id,...bytes(a.length),...a]
  function expr(t){
    if(t.kind==="local")return [32,0]
    if(t.kind==="const")return [65,...bytes(t.value,true)]
    return [...expr(t.x),...expr(t.y),{"+":106,"*":108,"%":112}[t.kind]]
  }
  const f=[1,2,127,65,...bytes(ir.start,true),33,0,65,...bytes(ir.steps,true),33,1,
    2,64,3,64,32,1,69,13,1,...ir.body.flatMap(t=>[...expr(t),33,0]),
    32,1,65,1,107,33,1,12,0,11,11,32,0,11]
  return Uint8Array.from([0,97,115,109,1,0,0,0,...section(1,[1,96,0,1,127]),...section(3,[1,0]),
    ...section(7,[1,3,114,117,110,0,0]),...section(10,[1,...bytes(f.length),...f])])
}
// Standalone f64 modules for straight-line numeric scripts and functions.
// Use the normal frontend first for name, scope and arity diagnostics.
function numericModule(source){
  compile(source)
  const funcs=[], ids=new Map(),blocks=[]
  const comparisons=new Map([["==",97],["!=",98],["<",99],[">",100],["<=",101],[">=",102]])
  const leb=n=>{
    const bytes=[]
    do{const b=n&127;n>>>=7;bytes.push(n?b|128:b)}while(n)
    return bytes
  }
  const sized=a=>[...leb(a.length),...a]
  const section=(id,items)=>[id,...sized([...leb(items.length),...items.flat()])]
  const make=(name,args)=>({name,args,lists:new Map(),locals:new Map(args.map((s,i)=>[s,i])),code:[],finished:false})
  const main=make("run",[])
  let f=main
  const precedence={"+":1,"-":1,"*":2,"/":2}
  const opcodes={"+":160,"-":161,"*":162,"/":163}
  const math=new Map([["abs",153],["ceil",155],["floor",156],["sqrt",159]])
  let line=0
  function fail(){throw Error("Line "+line+" · Wasm expects numeric functions, assignments and one final say.")}
  // Trap non-finite f64 results before they propagate into branch conditions.
  function checked(){
    if(f.scratch===undefined){
      f.scratch=f.locals.size
      f.locals.set(Symbol(),f.scratch)
    }
    const slot=leb(f.scratch)
    // tee; abs; +infinity; lt; eqz; if; unreachable; end; get
    f.code.push(34,...slot,153,68,0,0,0,0,0,0,240,127,99,69,4,64,0,11,32,...slot)
  }
  function finish(){
    if(!f.finished||ids.has(f.name)||f.name==="run")fail()
    ids.set(f.name,funcs.length)
    funcs.push(f)
    f=main
  }
  for(const raw of source.split(/\r?\n/)){
    line++
    const row=raw.split("#")[0].trim()
    if(!row)continue
    const tokens=row.match(/\d+(?:\.\d+)?|[\p{L}_][\p{L}\p{M}_0-9]*|[+*!=<>-]=|\S/gu)
    let p=0
    const eat=s=>tokens[p]===s?(p++,true):false
    const need=s=>{if(!eat(s))fail()}
    const name=()=>{
      if(!/^[\p{L}_]/u.test(tokens[p]||""))fail()
      return tokens[p++]
    }
    function constant(n){
      const bytes=new DataView(new ArrayBuffer(8))
      bytes.setFloat64(0,n,true)
      f.code.push(68,...new Uint8Array(bytes.buffer))
    }
    function expr(min=0){
      const t=tokens[p]
      if(eat("(")){expr();need(")")}
      else if(eat("-")){expr(3);f.code.push(154)}
      else if(/^\d/.test(t)){
        p++
        const data=new DataView(new ArrayBuffer(8))
        data.setFloat64(0,Number(t),true)
        f.code.push(68,...new Uint8Array(data.buffer))
      }else{
        name()
        if(eat("(")){
          if(["len","sum","min","max","mean"].includes(t)&&!ids.has(t)&&t!==f.name&&f.lists.has(tokens[p])){
            const slots=f.lists.get(tokens[p++]);need(")")
            if(t==="len")constant(slots.length)
            else{
              if(!slots.length&&t!=="sum")fail()
              if(!slots.length)constant(0)
              slots.forEach((slot,i)=>{
                f.code.push(32,...leb(slot))
                if(i){f.code.push(t==="min"?164:t==="max"?165:160);checked()}
              })
              if(t==="mean"){constant(slots.length);f.code.push(163)}
            }
          }else if(["sum","min","max","mean"].includes(t)&&!ids.has(t)&&t!==f.name&&eat("[")){
            let size=0
            if(!eat("]")){
              do{
                expr()
                if(size++){f.code.push(t==="min"?164:t==="max"?165:160);checked()}
              }while(eat(","))
              need("]")
            }
            need(")")
            if(!size&&t!=="sum")fail()
            if(t==="mean"||!size){
              const data=new DataView(new ArrayBuffer(8))
              data.setFloat64(0,size,true)
              f.code.push(68,...new Uint8Array(data.buffer))
              if(size)f.code.push(163)
            }
          }else{
          if(!eat(")")){do{expr()}while(eat(","));need(")")}
          if(ids.has(t))f.code.push(16,...leb(ids.get(t)))
          else if(math.has(t)&&t!==f.name){f.code.push(math.get(t));checked()}
          else fail()
          }
        }else if(f.lists.has(t)){
          need("[")
          const slots=f.lists.get(t)
          if(!slots.length)fail()
          if(/^\d+$/.test(tokens[p])&&tokens[p+1]==="]"){
            const index=Number(tokens[p++])
            if(index>=slots.length)fail()
            f.code.push(32,...leb(slots[index]))
          }else{
            // Keep small fixed lists in locals. Trap before any select on an invalid index.
            if(slots.length>256)fail()
            const key=f.locals.size;f.locals.set(Symbol(),key)
            expr();f.code.push(34,...leb(key),156,32,...leb(key),98)
            f.code.push(32,...leb(key));constant(0);f.code.push(99,114)
            f.code.push(32,...leb(key));constant(slots.length);f.code.push(102,114,4,64,0,11)
            f.code.push(32,...leb(slots[0]))
            for(let i=1;i<slots.length;i++){
              f.code.push(32,...leb(slots[i]),32,...leb(key));constant(i)
              f.code.push(98,27)
            }
          }
          need("]")
        }else{
          if(!f.locals.has(t))fail()
          f.code.push(32,...leb(f.locals.get(t)))
        }
      }
      while(Object.hasOwn(precedence,tokens[p])&&precedence[tokens[p]]>min){
        const op=tokens[p++]
        expr(precedence[op])
        f.code.push(opcodes[op]);checked()
      }
    }
    if(eat("end")&&blocks.length){
      const block=blocks.pop()
      if(block.kind==="while")f.code.push(12,0,11)
      if(block.kind==="range"){
        f.code.push(12,0,11)
        f.locals.delete(block.key)
        f.locals.set(Symbol(),block.slot)
      }
      if(block.kind==="repeat"){
        f.code.push(32,...leb(block.index),68,0,0,0,0,0,0,240,63,161,33,...leb(block.index),12,0,11)
      }
      f.code.push(11)
    }else if(tokens[0]==="end"){
      if(f===main)fail()
      finish()
    }else if(f.finished)fail()
    else if(eat("while")){
      if(blocks.some(b=>b.kind!=="if"&&b.kind!=="else"))fail()
      const fuel=f.locals.size;f.locals.set(Symbol(),fuel)
      constant(100000);f.code.push(33,...leb(fuel),2,64,3,64)
      expr()
      const op=tokens[p++]
      if(!comparisons.has(op))fail()
      expr();f.code.push(comparisons.get(op),69,13,1)
      f.code.push(32,...leb(fuel));constant(1)
      f.code.push(161,34,...leb(fuel));constant(0)
      f.code.push(99,4,64,0,11)
      blocks.push({kind:"while"})
    }else if(eat("if")){
      expr()
      const op=tokens[p++]
      if(!comparisons.has(op))fail()
      expr()
      f.code.push(comparisons.get(op),4,64)
      blocks.push({kind:"if"})
    }else if(eat("else")){
      if(blocks.at(-1)?.kind!=="if")fail()
      blocks.at(-1).kind="else";f.code.push(5)
    }else if(eat("for")){
      const key=name()
      need("in");need("range");need("(")
      if(f.locals.has(key)||ids.has("range")||blocks.some(b=>["range","repeat","while"].includes(b.kind)))fail()
      if(!/^\d+$/.test(tokens[p])||Number(tokens[p])>100000)fail()
      const counter=f.locals.size,slot=counter+1
      f.locals.set(Symbol(),counter);f.locals.set(key,slot)
      // Each pass copies the next one-based index into the visible loop variable.
      f.code.push(68,0,0,0,0,0,0,0,0,33,...leb(counter),2,64,3,64,32,...leb(counter))
      const literalStart=p;expr();if(p!==literalStart+1)fail();need(")")
      f.code.push(102,13,1,32,...leb(counter),68,0,0,0,0,0,0,240,63,160,34,...leb(counter),33,...leb(slot))
      blocks.push({kind:"range",key,slot})
    }else if(eat("repeat")){
      const count=tokens[p]
      if(!/^\d+$/.test(count)||Number(count)>100000||blocks.some(b=>["repeat","range","while"].includes(b.kind)))fail()
      const index=f.locals.size
      f.locals.set(Symbol(),index)
      expr();if(p!==2)fail();eat("times")
      f.code.push(33,...leb(index),2,64,3,64,32,...leb(index),68,0,0,0,0,0,0,0,0,97,13,1)
      blocks.push({kind:"repeat",index})
    }else if(eat("fn")){
      if(f!==main||blocks.length)fail()
      const key=name(),args=[]
      need("(")
      if(!eat(")")){
        do{args.push(name());if(eat(":"))need("number")}while(eat(","))
        need(")")
      }
      f=make(key,args)
      if(eat("=")){expr();f.finished=true;finish()}
    }else if(f===main?(eat("say")||eat("print")):eat("return")){
      if(blocks.length)fail()
      expr();f.finished=true
    }else{
      const key=name()
      if(eat(":"))need("number")
      const op=tokens[p++]
      if(f.lists.has(key))fail()
      if(op==="="&&eat("[")){
        if(blocks.length||f.locals.has(key))fail()
        const slots=[]
        if(!eat("]")){
          do{
            expr()
            const slot=f.locals.size
            slots.push(slot);f.locals.set(Symbol(),slot)
            f.code.push(33,...leb(slot))
          }while(eat(","))
          need("]")
        }
        if(p!==tokens.length)fail()
        f.lists.set(key,slots);continue
      }
      if(op!=="="){
        if(!["+=","-=","*="].includes(op)||!f.locals.has(key))fail()
        f.code.push(32,...leb(f.locals.get(key)))
      }
      expr()
      if(op!=="="){f.code.push(opcodes[op[0]]);checked()}
      if(blocks.length&&!f.locals.has(key))fail()
      if(!f.locals.has(key))f.locals.set(key,f.locals.size)
      f.code.push(33,...leb(f.locals.get(key)))
    }
    if(p!==tokens.length||f.code.length>80000)fail()
  }
  if(f!==main||!main.finished||blocks.length)fail()
  funcs.push(main)
  const bytes=Uint8Array.from([0,97,115,109,1,0,0,0,
    ...section(1,funcs.map(g=>[96,...sized(g.args.map(()=>124)),1,124])),
    ...section(3,funcs.map((_,i)=>leb(i))),
    ...section(7,funcs.map((g,i)=>[...sized([...new TextEncoder().encode(g.name)]),0,...leb(i)])),
    ...section(10,funcs.map(g=>sized([1,...leb(g.locals.size-g.args.length),124,...g.code,11])))])
  if(!WebAssembly.validate(bytes))fail()
  return bytes
}
// Text ABI: run returns the number of UTF-8 bytes written at offset 0.
// Literals are kept in a separate data segment above the output buffer.
function textModule(source){
  compile(source)
  const pool=[],out=[],bindings=new Map(),encoder=new TextEncoder()
  const u=n=>n<128?[n]:[128|(n&127),...u(n>>>7)]
  const signed=n=>n<64?[n]:[128|(n&127),...signed(n>>>7)]
  const sized=a=>u(a.length).concat(a)
  const section=(id,a)=>[id].concat(sized(a))
  const dataStart=196608
  let line=0,loop=false,printed=false
  function fail(){throw Error("Line "+line+" · Text Wasm supports text bindings, concatenation, literal repeats and say.")}
  function literal(text){
    if(text.includes("${"))fail()
    const bytes=encoder.encode(text),offset=pool.length
    for(const byte of bytes)pool.push(byte)
    return {offset:dataStart+offset,length:bytes.length,units:text.length}
  }
  const newline=literal("\n")
  function emit({offset,length,units}){
    // Local 0 tracks bytes, local 1 tracks the language's UTF-16 output limit.
    out.push(32,1,65,...signed(units),106,34,1,65,...signed(64000),75,4,64,0,11)
    out.push(32,0,65,...signed(offset),65,...signed(length),252,10,0,0)
    out.push(32,0,65,...signed(length),106,33,0)
  }
  for(const row of source.split(/\r?\n/)){
    line++
    const tokens=row.match(/"(?:\\.|[^"\\])*"|#.*|[\p{L}_][\p{L}\p{M}_0-9]*|\d+|\S/gu)||[]
    if(tokens.at(-1)?.startsWith("#"))tokens.pop()
    if(!tokens.length)continue
    if(tokens[0]==="repeat"){
      if(loop||!/^\d+$/.test(tokens[1])||+tokens[1]>100000||tokens.length!==(tokens[2]==="times"?3:2))fail()
      out.push(65,...signed(+tokens[1]),33,2,2,64,3,64,32,2,69,13,1)
      loop=true;continue
    }
    if(tokens[0]==="end"&&loop){
      out.push(32,2,65,1,107,33,2,12,0,11,11);loop=false;continue
    }
    const print=["say","print"].includes(tokens[0])
    if(!print&&(loop||tokens[1]!=="="))fail()
    const parts=[]
    let units=0
    for(let i=print?1:2;i<tokens.length;i+=2){
      const t=tokens[i],items=t.startsWith('"')?[literal(JSON.parse(t))]:bindings.get(t)
      if(!items||i+1<tokens.length&&tokens[i+1]!=="+")fail()
      for(const part of items){
        units+=part.units
        if(units>65536||parts.length>=4096)fail()
        parts.push(part)
      }
    }
    if(print){
      for(const part of parts)emit(part)
      emit(newline);printed=true
    }else bindings.set(tokens[0],parts)
    if(out.length>1000000)fail()
  }
  if(!printed||loop)fail()
  const body=[1,3,127].concat(out,[32,0,11])
  const bytes=Uint8Array.from([0,97,115,109,1,0,0,0].concat(
    section(1,[1,96,0,1,127]),section(3,[1,0]),
    section(5,[1,0,...u(Math.ceil((dataStart+pool.length)/65536))]),
    section(7,[2,3,114,117,110,0,0,6,109,101,109,111,114,121,2,0]),
    section(10,[1].concat(sized(body))),
    section(11,[1,0,65,...signed(dataStart),11].concat(sized(pool)))))
  if(!WebAssembly.validate(bytes))fail()
  return bytes
}
function wasmProgram(source){
  source=simplify(source)
  if(source.split(/\r?\n/).some(line=>/^[^#"]*"/.test(line)))return textModule(source)
  const ir=kernel(source)
  return ir?wasm(ir):numericModule(source)
}

function validateSeed(source){
  if(source.length>12000)throw Error("Keep Seed programs under 12,000 characters.")
  for(const [i,line] of source.split(/\r?\n/).entries()){
    let plain=line.replace(/"(?:\\.|[^"\\])*"|#.*/g,"")
    if(/^\s*fn\s/.test(plain))plain=plain.replace(/:\s*(number|text|list|bool)\b/g,"")
    if(/[^a-zA-Z0-9_ \t()[\],+*/%=!<>-]|^\s*(?:show|chart|count)\b|^\s*repeat\s+(?!\d+(?:\s+times)?(?:\s+say\b.*)?\s*$)/.test(plain.replace(/\b[0-9]+\.[0-9]+\b/g,"0"))||line.includes("${"))
      throw Error("Line "+(i+1)+" · Outside the Seed subset. Try Seed sum.")
  }
}
function usesAsync(source){
  return /\b(?:parallel|delay)\s*\(/u.test(source.replace(/"(?:\\.|[^"\\])*"|#[^\n]*/g,""))
}
function execute(source,opts={}){
  if(usesAsync(source))return run(source,{...opts,asyncMode:true}).then(output=>({output,backend:"Async JavaScript"}))
  if(/^\s*[a-zA-Z_]\w*\s*=\s*\d+\s*$/m.test(source)&&source.includes("repeat")&&typeof WebAssembly!=="undefined"){
    const ir=kernel(source)
    if(ir){
      try{
        const engine=new WebAssembly.Instance(new WebAssembly.Module(wasm(ir)))
        return {output:engine.exports.run()+"\n",backend:"WebAssembly"}
      }catch(e){if(!(e instanceof WebAssembly.CompileError))throw e}
    }
  }
  return {output:run(source,opts),backend:"JavaScript"}
}
if(typeof module!=="undefined")module.exports={lexScript,simplify,run,compile,format,kernel,emitC,wasm,wasmProgram,validateSeed,usesAsync,execute}
else if(typeof document==="undefined")onmessage=async e=>{
  const t=performance.now(),{source,input}=e.data
  let chart
  try{
    if(e.data.inspect==="types"){
      const report=[]
      compile(source,usesAsync(source)?"async":"js",report)
      postMessage({listing:report.join("\n")||"No variable assignments."});return
    }
    if(e.data.inspect==="expand"){postMessage({listing:simplify(source)});return}
    if(e.data.inspect){
      const listing=compile(source,usesAsync(source)?"async":"js")
      if(e.data.inspect==="seed"){
        const expanded=simplify(source)
        validateSeed(expanded)
        postMessage({listing:run(e.data.seed,{ask:()=>expanded})})
      }else postMessage({listing})
      return
    }
    if(e.data.wasm){
      const bytes=e.data.wasm==="managed"?managedCompiler.managed(source):wasmProgram(source)
      postMessage({bytes},[bytes.buffer]);return
    }
    if(e.data.debug){
      const frames=[],until=e.data.until
      let step=0,output="",error
      const pause={}
      try{output=await run(source,{asyncMode:usesAsync(source),ask:()=>input.shift(),trace:(line,vars)=>{
        if(++step>10000)throw Error("Debug limit reached.")
        if(step>=e.data.start&&(!until||line===until)){
          frames.push({step,line,vars:vars.slice(0,40).map(([k,v])=>[k,v instanceof Map?"Record ("+v.size+")":Array.isArray(v)?"List ("+v.length+")":String(v).slice(0,120)])})
          throw pause
        }
      }})}catch(err){if(err!==pause)error=err.message}
      postMessage({frame:frames[0],output,error});return
    }
    const options={ask:()=>input.shift(),chart:v=>{chart=v}}
    const result=e.data.useManaged?
      {backend:"Hosted Wasm",output:await managedCompiler.link(managedCompiler.managed(source),options).execute()}:
      await execute(source,options)
    postMessage({...result,chart,ms:performance.now()-t})
  }catch(err){postMessage({error:err.message})}
}
