"use strict";
// Toki 0.1. Compile only parsed tokens to JS. Names are mapped to fresh slots.
function compile(source) {
  if(source.length>60000) throw Error("Keep programs under 60,000 characters.")
  const tokens=[]
  source.split(/\r?\n/).forEach((row,i)=>{
    for(const [s] of row.matchAll(/#[^\n]*|"(?:\\.|[^"\\])*"|\d+(?:\.\d+)?|[\p{L}_][\p{L}\p{M}_0-9]*|==|!=|<=|>=|\S/gu)){
      if(s.startsWith("#"))break
      tokens.push([s,i+1])
    }
    tokens.push(["\n",i+1])
  })
  let p=0,serial=0
  const peek=()=>tokens[p]?.[0], line=()=>tokens[p]?.[1]||tokens.at(-1)[1]
  function fail(msg,n=line()){throw Error("Line "+n+" · "+msg)}
  function eat(s){if(peek()===s){p++;return true}return false}
  function need(s){if(!eat(s))fail(s==="\n"?"Start the next instruction on a new line.":"Expected "+s+".")}
  const ops=new Map([["or",1],["and",2],["==",3],["!=",3],["<",4],[">",4],["<=",4],[">=",4],["+",5],["-",5],["*",6],["/",6],["%",6]])
  const reserved="say if else end repeat times for in fn return true false and or not".split(" ")
  const built="sum len max min round abs upper lower".split(" ")
  const functions=new Map()
  let scope=new Map()
  function name(){
    let s=peek()
    if(!s||!/^[_\p{L}]/u.test(s)||reserved.includes(s)||built.includes(s))fail("Choose a name like score or player.")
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
    if(eat("(")){x=expr();need(")")}
    else if(eat("["))x="["+items("]",()=>expr()).join(",")+"]"
    else if(eat("not"))x="(!"+expr(7)+")"
    else if(eat("-"))x="num(-numeric("+expr(7)+","+n+"),"+n+")"
    else if(eat("true")||eat("false"))x=s
    else if(/^\d/.test(s)){p++;if(!Number.isFinite(+s))fail("Number too large.",n);x=String(+s)}
    else if(s?.startsWith('"')){
      try{x=JSON.stringify(JSON.parse(s))}catch{fail('Check the closing quote and escapes.')}
      p++
    }else if(s && /^[_\p{L}]/u.test(s)){
      p++
      if(eat("(")){
        const args=items(")",()=>expr())
        if(built.includes(s)){
          if(args.length!==1)fail(s+" takes one value.",n)
          x='builtin("'+s+'",'+args[0]+','+n+')'
        }else{
          const f=functions.get(s)
          if(!f)fail("Define "+s+" with fn before calling it.",n)
          if(f.count!==args.length)fail(s+" needs "+f.count+" arguments.",n)
          x=f.id+"("+args.join(",")+")"
        }
      }else{
        if(!scope.has(s))fail("Set "+s+" first. Try "+s+" = 1",n)
        x=scope.get(s)
      }
    }else fail("Expected a number, text, name or list.")
    while(eat("[")){x="at("+x+","+expr()+","+n+")";need("]")}
    while(ops.get(peek())>min){
      const op=peek();p++
      const y=expr(ops.get(op))
      if(op==="and"||op==="or")x="("+x+(op==="and"?"&&":"||")+y+")"
      else x='binary("'+op+'",'+x+','+y+','+n+')'
    }
    return x
  }
  function block(depth=0,inFn=false){
    let code=""
    while(peek()){
      if(eat("\n"))continue
      if(["else","end"].includes(peek())){
        if(!depth)fail("No open block for "+peek()+".")
        break
      }
      const n=line(),outer=scope
      const body=(inner=new Map(outer),fn=inFn)=>{
        need("\n");scope=inner
        const result=block(depth+1,fn);scope=outer;return result
      }
      if(eat("say")){
        const parts=[expr()]
        while(eat(","))parts.push(expr())
        code+="say("+parts.join(",")+");"
      }else if(eat("if")){
        code+="if("+expr()+"){"+body()+"}"
        if(eat("else"))code+="else{"+body()+"}"
        need("end")
      }else if(eat("repeat")){
        const count=expr(),id=serial++;eat("times")
        code+="for(let i"+id+"=0,r"+id+"=count("+count+","+n+");i"+id+"<r"+id+";i"+id+"++){tick();"+body()+"}"
        need("end")
      }else if(eat("for")){
        const key=name(),id="v"+serial++;need("in")
        code+="for(let "+id+" of list("+expr()+","+n+")){tick();"+body(new Map(outer).set(key,id))+"}"
        need("end")
      }else if(eat("fn")){
        if(depth)fail("Define functions at the top level.",n)
        const key=name(),id="f"+serial++
        if(functions.has(key))fail(key+" is already defined.",n)
        need("(");const params=items(")",name)
        const local=new Map(params.map(k=>[k,"v"+serial++]))
        if(local.size!==params.length)fail("Use different parameter names.",n)
        functions.set(key,{id,count:params.length})
        code+="function "+id+"("+[...local.values()].join(",")+"){tick();"+body(local,true)+"return null;}"
        need("end")
      }else if(eat("return")){
        if(!inFn)fail("Use return inside a function.",n)
        code+="return "+expr()+";"
      }else{
        const key=name();need("=");const value=expr()
        if(!scope.has(key)){scope.set(key,"v"+serial++);code+="let "}
        code+=scope.get(key)+"="+value+";"
      }
      need("\n");code+="\n"
    }
    return code
  }
  return block()
}

function run(source){
  let budget=5000000,output=""
  function tick(){if(--budget<0)throw Error("Stopped after five million loop steps or calls.")}
  function check(ok,n,msg){if(!ok)throw Error("Line "+n+" · "+msg)}
  function numeric(x,n){check(typeof x==="number",n,"Expected a number.");return x}
  function num(x,n){check(Number.isFinite(x),n,"Number too large.");return x}
  function count(x,n){check(Number.isSafeInteger(x)&&x>=0,n,"Repeat needs a whole number of zero or more.");return x}
  function list(x,n){check(Array.isArray(x),n,"Expected a list like [1, 2].");return x}
  function at(x,i,n){check(count(i,n)<list(x,n).length,n,"Index outside list. Start counting at 0.");return x[i]}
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
  function builtin(k,x,n){
    if(k==="len")return typeof x==="string"?Array.from(x).length:list(x,n).length
    if(k==="upper"||k==="lower"){
      check(typeof x==="string",n,"Expected text.")
      return k==="upper"?x.toUpperCase():x.toLowerCase()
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
    if(!Array.isArray(x))return write(String(x))
    write("[");x.forEach((v,i)=>{if(i)write(", ");show(v)});write("]")
  }
  function say(...args){args.forEach((a,i)=>{if(i)write(" ");show(a)});write("\n")}
  const api={tick,numeric,num,count,list,at,binary,builtin,say}
  new Function(...Object.keys(api),'"use strict";\n'+compile(source))(...Object.values(api))
  return output
}
if(typeof module!=="undefined")module.exports={run,compile}
else if(typeof document==="undefined")onmessage=e=>{
  const t=performance.now()
  try{postMessage({output:run(e.data),ms:performance.now()-t})}
  catch(err){postMessage({error:err.message})}
}
