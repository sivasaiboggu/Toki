"use strict";
const workerURL=URL.createObjectURL(new Blob([document.getElementById("engine").textContent],{type:"text/javascript"}))
const samples={
 "Hello, Toki":['# Your first Toki program\nname = "World"\nsay "Hello,", name\n\n# Count up by two\nnumber = 0\nrepeat 3 times\n  number = number + 2\n  say number\nend','Replace "World" with your name and run the code.'],
 "Cricket chase":['target = 18\nballs = [4, 1, 0, 6, 2, 6]\nscore = sum(balls)\nsay "Runs:", score\n\nif score >= target\n  say "You won!"\nelse\n  say "Needed:", target - score\nend','Change the last ball to 1. Can you still win?'],
 "Daily steps":['steps = [3200, 9400, 8700]\nfor n in steps\n  if n >= 8000\n    say "Goal reached!", n\n  end\nend\nsay "Average:", round(sum(steps) / len(steps))','Add another day to the list.'],
 "Functions":['fn square(n)\n  return n * n\nend\n\nfor n in [2, 4, 6, 8]\n  say n, "squared is", square(n)\nend','Change the function to calculate cubes.'],
 "Fibonacci":['a = 0\nb = 1\nrepeat 10 times\n  say a\n  next = a + b\n  a = b\n  b = next\nend','Increase the repeat count to 15.'],
 "Blank file":['','Start with say "Hello!"']
}
const $=id=>document.getElementById(id),code=$("code"),menu=$("examples"),paint=$("paint"),out=$("out"),state=$("state"),runBtn=$("run"),original=runBtn.innerHTML
for(const key in samples)menu.add(new Option(key,key))
const drafts=new Map()
let worker,timer
function cursor(){
 const lines=code.value.slice(0,code.selectionStart).split("\n")
 $("pos").textContent="Ln "+lines.length+", Col "+(lines.at(-1).length+1)
}
function sync(){
 paint.scrollTop=$("nums").scrollTop=code.scrollTop
 paint.scrollLeft=code.scrollLeft
}
function draw(){
 const s=code.value
 $("nums").textContent=s.split("\n").map((_,i)=>i+1).join("\n")
 paint.replaceChildren()
 let start=0
 for(const m of s.matchAll(/"(?:\\.|[^"\\\n])*"|#[^\n]*|\b(?:say|repeat|times|if|else|end|for|in|fn|return|true|false|and|or|not)\b|\b\d+(\.\d+)?\b/g)){
   const t=m[0],node=document.createElement(t[0]==='"'?"i":t[0]==="#"?"span":/^\d/.test(t)?"em":"b")
   node.textContent=t
   paint.append(s.slice(start,m.index),node);start=m.index+t.length
 }
 paint.append(s.slice(start)+"\n");sync();cursor()
}
function finish(status,error=false){
 worker?.terminate();worker=null;clearTimeout(timer)
 runBtn.innerHTML=original;state.textContent=status
 state.className=out.className=error?"bad":""
 $("pet").hidden=out.scrollHeight>out.clientHeight||out.textContent.length>56||out.textContent.trim().split("\n").length>4||error
}
function run(){
 if(worker){finish("Stopped");return}
 out.textContent="";$("time").textContent="";finish("Running…")
 runBtn.textContent="■ Stop"
 worker=new Worker(workerURL)
 worker.onmessage=({data})=>{
   out.textContent=data.error||data.output||"No output. Use say to print a value."
   $("time").textContent=data.error?"":data.ms.toFixed(2)+" ms"
   finish(data.error?"Check your code":"✓ Completed",!!data.error)
 }
 worker.onerror=()=>finish("Could not start Toki. Open the hosted playground.",true)
 worker.postMessage(code.value)
 timer=setTimeout(()=>finish("Stopped after 3 seconds",true),3000)
}
function load(){
 const k=menu.value
 let draft=drafts.get(k)
 try{draft??=localStorage.getItem("toki:"+k)}catch{}
 code.value=draft??samples[k][0];$("saved").textContent="";$("hint").textContent=samples[k][1]
 draw();$("clear").click();if(draft==null&&code.value)run()
}
code.oninput=()=>{
 draw();drafts.set(menu.value,code.value)
 try{localStorage.setItem("toki:"+menu.value,code.value);$("saved").textContent="Saved locally"}catch{$("saved").textContent="In memory"}
 $("clear").click()
}
code.onscroll=sync;code.onkeyup=code.onclick=cursor
code.onkeydown=e=>{
 if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();run()}
 if(e.key==="Tab"&&!e.shiftKey){e.preventDefault();code.setRangeText("  ",code.selectionStart,code.selectionEnd,"end");code.oninput()}
}
$("clear").onclick=()=>{out.textContent="";$("time").textContent="";finish("Ready")}
menu.onchange=load;runBtn.onclick=run
$("reset").onclick=()=>{
 if(code.value!==samples[menu.value][0]&&!confirm("Replace your draft with the original example?"))return
 code.value=samples[menu.value][0];code.oninput();if(code.value)run()
}
$("copy").onclick=async()=>{
 try{await navigator.clipboard.writeText(code.value);$("saved").textContent="Copied!"}catch{code.select();$("saved").textContent="Selected for copying"}
}
$("guide").onclick=()=>$("help").showModal()
$("save").onclick=()=>{
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([code.value],{type:"text/plain"}))
 a.download="main.toki";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
load()
