const assert=require("node:assert/strict")
const {run,format,execute,kernel,wasm}=require("./toki")
const good=[
 ['name = ask "Name?"\nsay "Hi, ' + '$' + '{name}"',"Hi, Sai"],
 ['repeat 2 say "hey"',"hey\nhey"],["if 2 > 1 say 7","7"],
 ["n=3\nwhile n > 0\nn -= 1\nend\nsay n","0"],
 ["fn twice(a) = a*2\nprint twice(4)","8"],
 ['say sum(range(10)), median([1,5,4,3]), mean([4,6])',"55 3.5 5"],
 ['say sorted(unique([3,2,2]))',"[2, 3]"],['say join(split("a b"," "),"-")',"a-b"],
 ['say take(append([2],3),1),drop([1,2],1)',"[2] [2]"],
 ['say floor(1.7),ceil(1.1),sqrt(9),number("4")',"1 2 3 4"],
 ['assert contains("toki","ok")\nsay reverse([2,3])',"[3, 2]"],
 ['x=1\nx+=2\nx*=4\nsay x',"12"]
]
for(const [s,v] of good){
  assert.equal(run(format(s),{ask:()=>"Sai"}),v+"\n")
  assert.equal(format(format(s)),format(s))
}
for(const s of ["assert false","say sqrt(-1)","chart []","say range(100001)","say mean([])","x+=1","while true\nend","say number(\"oops\")","say join([[1]],\"-\")"])assert.throws(()=>run(s))
let seed=10
function random(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n}
const loops=process.argv.includes("--full")?10000:150
for(let i=0;i<loops;i++){
  const start=random(10000),steps=random(100),factor=random(51),delta=random(1000),mod=1+random(1000000)
  let expected=start
  for(let j=0;j<steps;j++)expected=(expected*factor+delta)%mod
  const src="x="+start+"\nrepeat "+steps+"\nx=(x*"+factor+"+"+delta+")%"+mod+"\nend\nsay x"
  const result=execute(src)
  assert.equal(result.backend,"WebAssembly",src)
  assert.equal(result.output,expected+"\n")
  assert.equal(run(src),result.output)
}
for(const expr of ["x*2","x-1","x%0","x+2147483647"])assert.equal(kernel("x=1\nrepeat 100\nx="+expr+"\nend\nsay x"),null)
for(const v of [0,63,64,127,128,8191,8192,2147483647]){
 const src="x="+v+"\nrepeat 0\nx+=1\nend\nsay x"
 assert.equal(execute(src).output,v+"\n")
}
console.log("Passed 12 feature cases, 9 errors, 11 bounds checks and",loops,"differential integer programs.")
const {compile}=require("./toki")
assert.throws(()=>compile('age: number = "five"'),/expects number/)
assert.throws(()=>run('age: number = 5\nage = upper("five")'),/Expected number/)
assert.equal(run('scores: list = [1,2]\nflag: bool = true\nname: text = "Sai"\nsay name, flag, scores'),"Sai true [1, 2]\n")
assert.throws(()=>run('repeat 3000000\nx = []\nend'),/too much data/)
const vocabulary=["if","(","[","say","x","=","#","fn","end","0","1","?","*","+","/","]","true","\"x\"","repeat","return",")","\n","for","_","while","not","else"]
for(let i=0;i<5000;i++){
 const text=Array.from({length:random(30)+1},()=>vocabulary[random(vocabulary.length)]).join(" ")
 let generated
 try{generated=compile(text)}catch(e){assert.match(e.message,/^Line /);continue}
 assert.doesNotThrow(()=>new Function('"use strict";\n'+generated))
}
console.log("Type and allocation checks passed. Processed 5000 generated parser inputs.")
