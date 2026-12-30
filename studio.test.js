"use strict"
const assert=require("node:assert/strict")
const {studio,web}=require("./studio")
const {run,format}=require("./toki")
const fs=require("node:fs")
const {execFileSync}=require("node:child_process")
const css=fs.readFileSync("paper.css","utf8")
assert.equal(run("show Hello, world!"),"Hello, world!\n")
assert.equal(run("repeat 2 show Hello"),"Hello\nHello\n")
assert.equal(format("repeat 2 show Hello\nshow Bye"),"repeat 2 show Hello\nshow Bye")
assert.equal(studio("app = 1\nsay app"),null)
assert.equal(studio("show hello"),null)
assert.equal(run("show = 7\nsay show"),"7\n")
for(const invalid of ["scene mars","pet zebra","theme orange","button More open Other","button Up add 1","title","button Bad visit javascript:alert(1)","scene night\nscene meadow","bad command","page Home","input Test\ninput Test","score Love\nbutton Next add -5"]){
  assert.throws(()=>studio("app Home\n"+invalid),/Line \d+ ·/)
}
assert.throws(()=>web("show Hello",css),/Start with/)
const pages=studio("site Home\nlink More open Next\npage Next\nlink Docs visit https://example.org")
assert.equal(pages[0].parts[0].arg,pages[1].title)
const payload="</script><script>alert(1)</script>"
const output=web("site "+payload+"\ntext "+payload,css)
assert.equal(output.includes(payload),false)
assert.equal(output.match(/<script>/g).length,1)
for(const name of ["pocket-pet","my-website","name-game","score-keeper","to-do-list"]){
 const file="examples/"+name+".toki"
 const result=web(fs.readFileSync(file,"utf8"),css)
 assert.doesNotThrow(()=>new Function(result.split("<script>")[1].split("</script>")[0]))
 execFileSync(process.execPath,["cli.js","check",file])
}
console.log("Plain text, page validation and five standalone web example builds passed.")
const interval=fs.readFileSync("examples/interval.toki","utf8")
assert.deepEqual(studio(interval)[0].parts[0].fields,["25","5","Deep work"])
for(const bad of ["0 | 5 | Read","61 | 1 | Read","25 | NaN | Read","25 | 1 | Read\ntitle Next","5 | 10 | "]){
  assert.throws(()=>studio("app Test\ntimer "+bad))
}
assert.match(web(interval,css),/sessionCount/)
assert.equal(studio("title Hi")[0].title,"Hi")
assert.equal(studio("title = 2"),null)
assert.equal(studio("particles = 3"),null)
assert.deepEqual(studio("particles")[0].parts[0].fields,["sphere","lime"])
assert.deepEqual(studio("particles ring ice")[0].parts[0].fields,["ring","ice"])
assert.deepEqual(studio("site Art\nparticles wave | coral")[0].parts[0].fields,["wave","coral"])
assert.match(web(fs.readFileSync("examples/pulse.toki","utf8"),css),/function particleField/)
const animated=studio("title Hi\nanimate flip 800 0")[0]
assert.equal(animated.duration,800)
assert.equal(animated.stagger,0)
for(const bad of ["particles box","particles ring red","particles\ntitle Hi","title Hi\nanimate flip 10","title Hi\nanimate bounce 600 401"])assert.throws(()=>studio(bad))
