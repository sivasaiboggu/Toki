"use strict"
const $=id=>document.getElementById(id),code=$("code"),paint=$("paint"),view=$("display"),modal=$("modal")
const workerURL=URL.createObjectURL(new Blob([$("engine").textContent],{type:"text/javascript"}))
const mobile=()=>matchMedia("(max-width:740px)").matches
try{document.body.classList.toggle("quiet",localStorage.getItem("toki:quiet")==="yes")}catch{}
const motion=()=>!document.body.classList.contains("quiet")&&!matchMedia("(prefers-reduced-motion:reduce)").matches
const initial={"main.toki":samples["Pocket pet"][0],"hello.toki":samples["First words"][0]}
let files=new Map(Object.entries(initial)),current="main.toki",live=true,worker,timer,auto,previous="",tabs=[],runtimeId=0
const answers=new Map(),unreviewed=new Set()
try{
 const data=JSON.parse(localStorage.getItem("toki:studio2"))
 if(data?.files?.length){for(const k of data.review||[])unreviewed.add(k);files=new Map(data.files);current=files.has(data.current)?data.current:files.keys().next().value}
 else for(const name in samples){
   const old=localStorage.getItem("toki:"+name)
   if(old!=null)files.set(name+".toki",old)
 }
}catch{}
function element(tag,parent,text,cls){
 const e=document.createElement(tag)
 if(text!=null)e.textContent=text
 if(cls)e.className=cls
 parent.append(e);return e
}
function button(parent,label,image,handler){
 const b=element("button",parent,null,"option")
 if(image)b.append(icon(image))
 element("span",b,label);b.onclick=handler;return b
}
for(const el of document.querySelectorAll("[data-icon]")){
 el.prepend(icon(el.dataset.icon))
 if(el.title&&!el.hasAttribute("aria-label"))el.setAttribute("aria-label",el.title)
}
function storeFiles(){
 files.set(current,code.value)
 try{localStorage.setItem("toki:studio2",JSON.stringify({current,files:[...files],review:[...unreviewed]}));$("saved").textContent="Saved locally"}
 catch{$("saved").textContent="In memory only"}
}
function status(message,error=false){
 $("status").textContent=message;$("status").className=error?"bad":""
}
function consoleMode(input=false){
 $("entry").hidden=!input;$("log").hidden=input
 $("consoleTab").classList.toggle("active",!input);$("inputTab").classList.toggle("active",input)
 $("drawer").hidden=false;$("collapse").setAttribute("aria-expanded","true")
 if(input)$("input").focus()
}
function log(text,error=false){
 const box=$("log")
 element("div",box,text,error?"error":"")
 if(box.childElementCount>60)box.firstChild.remove()
 $("drawer").scrollTop=$("drawer").scrollHeight
}
function edit(){document.body.classList.remove("view","full","show")}
function preview(){document.body.classList.add("view");if(mobile())reveal()}
function showFiles(){
 if(document.body.classList.contains("full"))edit()
 document.body.classList.toggle(matchMedia("(min-width:1024px)").matches?"hide":"show")
}
function sync(){
 paint.scrollTop=$("nums").scrollTop=code.scrollTop
 paint.scrollLeft=code.scrollLeft;cursor()
}
function cursor(){
 const lines=code.value.slice(0,code.selectionStart).split("\n"),style=getComputedStyle(code)
 $("pos").textContent="Ln "+lines.length+"   Col "+(lines.at(-1).length+1)
 $("line").style.cssText="height:"+style.lineHeight+";top:"+(parseFloat(style.paddingTop)+(lines.length-1)*parseFloat(style.lineHeight)-code.scrollTop)+"px"
}
function draw(){
 const s=code.value
 $("nums").textContent=s.split("\n").map((_,i)=>i+1).join("\n")
 paint.replaceChildren()
 let start=0
 const token=/"(?:\\.|[^"\\\n])*"|#[^\n]*|\b(?:app|site|website|page|server|get|post|json|count|scene|theme|pet|title|text|button|link|input|list|tasks|score|note|show|add|take|open|visit|reset|say|ask|while|print|assert|chart|repeat|times|if|else|end|for|in|fn|return|true|false|and|or|not)\b|\b\d+(\.\d+)?\b/g
 for(const m of s.matchAll(token)){
   const t=m[0]
   paint.append(s.slice(start,m.index))
   element(t[0]==='"'?"i":t[0]==="#"?"span":/^\d/.test(t)?"em":/^(add|take|open|visit|reset|show)$/.test(t)?"strong":"b",paint,t)
   start=m.index+t.length
 }
 paint.append(s.slice(start)+"\n");sync()
}
function stop(){
 runtimeId++;worker?.terminate();worker=null;clearTimeout(timer);clearTimeout(auto)
 $("run").replaceChildren(icon("run"),"Run")
}
function reveal(){
 if(!motion())return
 view.getAnimations().forEach(a=>a.cancel())
 view.animate([{transform:"translateY(7px) scale(.985)",opacity:.5},{transform:"none",opacity:1}],{duration:280,easing:"cubic-bezier(.2,.8,.3,1)"})
}
function terminal(text){
 view.className="terminal";view.textContent=text
}
function fail(message){
 stop();status("Check code",true);$("backend").textContent="";if(document.activeElement!==$("input"))consoleMode()
 $("log").replaceChildren();log(message,true)
 terminal(message)
 const n=Number(message.match(/^Line (\d+)/)?.[1])
 if(n){
   const jump=button($("log"),"Go to line "+n,"arrow",()=>{
     const s=code.value.split("\n"),start=s.slice(0,n-1).join("\n").length+(n>1?1:0)
     edit();code.focus();code.setSelectionRange(start,start+(s[n-1]||"").length)
     code.scrollTop=Math.max(0,(n-3)*parseFloat(getComputedStyle(code).lineHeight));sync()
   })
   jump.style.color="var(--lime)"
 }
}
function requestPanel(table){
 view.className="terminal api";view.replaceChildren()
 element("h2",view,"API tester")
 element("p",view,"Runs locally in this tab.")
 const select=element("select",view);select.setAttribute("aria-label","Route")
 for(const r of table)element("option",select,r.method+" "+r.path)
 const path=element("input",view);path.setAttribute("aria-label","Request path")
 const payload=element("input",view);payload.setAttribute("aria-label","JSON body")
 payload.value='{"name":"Sai"}'
 function choose(){
   const r=table[select.selectedIndex]
   path.value=r.path.replace(/:\w+/g,"Sai")+(r.path.endsWith("/search")?"?q=cricket":"")
   payload.hidden=r.method!=="POST"
 }
 select.onchange=choose;choose()
 const send=button(view,"Send request","run",async()=>{
   try{
     const method=table[select.selectedIndex].method
     if(!path.value.startsWith("/"))throw Error("Start a path with /")
     const req=new Request("https://toki.invalid"+path.value,{method,body:method==="POST"?payload.value:undefined})
     const response=await respond(table,req)
     result.textContent=response.status+" · "+await response.text()
     if(result.isConnected)log(method+" "+path.value+" · "+response.status)
   }catch(e){result.textContent=e.message}
 })
 const result=element("pre",view)
 result.setAttribute("aria-live","polite")
 send.click()
}
function run(explicit=false){
 stop()
 const id=runtimeId,source=code.value
 $("log").replaceChildren();$("backend").textContent=""
 if(explicit){
   if(unreviewed.delete(current))storeFiles()
   consoleMode();if(mobile())preview()
 }
 if(!source.trim()){terminal("Start with show Hello or open an example.");status("Ready");return}
 const start=performance.now()
 function done(engine,ms){
   stop();status("Ready");$("backend").textContent=engine+" · "+ms.toFixed(1)+" ms"
   if(explicit||previous!==current)reveal()
   previous=current
 }
 try{
   const table=routes(source)
   if(table){requestPanel(table);done("Toki Server",performance.now()-start);return}
   const pages=studio(source)
   if(pages){
     render(pages,view,(action,line)=>log("Line "+line+" · "+action))
     log("Built "+current+"  ·  "+pages.length+(pages.length===1?" page":" pages"))
     log(pages[0].parts.some(x=>x.op==="pet")?"Try Insert to change your pet.":"Preview ready")
     done("Toki Web",performance.now()-start)
     return
   }
   status("Running…");$("run").replaceChildren(icon("stop"),"Stop")
   worker=new Worker(workerURL)
   worker.onmessage=({data})=>{
    if(id!==runtimeId)return
    if(data.error)return fail(data.error)
    const txt=data.output||(data.chart?"":"No output. Try show Hello")
    terminal(txt);log(txt.trim()||"Chart ready")
    if(data.chart){
      const high=Math.max(...data.chart.map(Math.abs))||1
      data.chart.forEach((v,i)=>{
        const row=element("div",view,i+1,"barplot")
        const bar=element("span",row);bar.style.width=(Math.abs(v)/high*85)+"%"
        if(v<0)bar.style.background="#ff9986"
        row.append(String(v))
      })
    }
    done(data.backend,data.ms)
   }
   worker.onerror=()=>{if(id===runtimeId)fail("Unable to start the compiler. Reload and try again.")}
   worker.postMessage({source,input:$("input").value?$("input").value.split("|").map(x=>x.trim()):[]})
   timer=setTimeout(()=>fail("Stopped after 3 seconds. Try a shorter loop."),3000)
 }catch(e){fail(e.message)}
}
function schedule(){
 stop();status("Edited");$("backend").textContent=""
 if(live&&!unreviewed.has(current))auto=setTimeout(()=>run(),420)
}
function renderFiles(){
 for(const [id,names] of [["files",files.keys()],["tabs",tabs]]){
   $(id).replaceChildren()
   for(const name of names){
     const b=button($(id),name,"code",()=>select(name))
     b.title=name
     if(name===current){b.classList.add("selected");b.setAttribute("aria-current","true")}
   }
 }
 $("tabs").scrollLeft=0
}
function select(name,executeNow=true){
 stop();edit();modal.close();current=name
 tabs=[name,...tabs.filter(x=>x!==name)].slice(0,3)
 code.value=files.get(name);code.setSelectionRange(0,0);code.scrollTop=code.scrollLeft=0
 $("input").value=answers.get(name)||""
 storeFiles();renderFiles();draw();consoleMode()
 if(executeNow&&!unreviewed.has(name))run()
 else{terminal("Review the file, then press Run.");$("log").replaceChildren();status("Ready")}
}
function unique(name){
 const base=name.replace(/\.toki$/i,"").trim()||"untitled"
 let key=base+".toki",i=2
 while(files.has(key))key=base+"-"+i++ +".toki"
 return key
}
function create(name,source,answer="",autoRun=true){
 const key=unique(name)
 if(!autoRun)unreviewed.add(key)
 files.set(key,source);answers.set(key,answer);select(key,autoRun)
}
function example(name){
 const [source,,answer]=samples[name]
 const match=[...files].find(([k,v])=>v===source)
 if(match)select(match[0]);else create(name.toLowerCase().replaceAll(" ","-"),source,answer)
}
function listExamples(parent,names){
 for(const name of names)button(parent,name,samples[name][3]||"code",()=>example(name))
}
listExamples($("examples"),["Pocket pet","My website","My API","To-do list","Score keeper","Name game","First words","Cricket dashboard"])
function openModal(title){
 modal.scrollTop=0;$("heading").textContent=title;$("body").replaceChildren()
 document.body.classList.remove("show")
 if(!modal.open)modal.showModal()
 return $("body")
}
function fileName(rename=false){
 const b=openModal(rename?"Rename file":"New file"),form=element("form",b),input=element("input",form)
 input.value=rename?current:unique("untitled");input.required=true;input.maxLength=72;input.setAttribute("aria-label","File name")
 element("button",form,rename?"Rename":"Create","primary")
 input.oninput=()=>input.setCustomValidity("")
 form.onsubmit=e=>{
   e.preventDefault()
   const name=input.value.trim().replace(/\.toki$/i,"")
   const key=name+".toki"
   if(!name||/[\\/]/.test(name)||files.has(key)&&(!rename||key!==current)){
     input.setCustomValidity("Choose a unique file name without slashes.");input.reportValidity();return
   }
   if(rename){
     if(unreviewed.delete(current))unreviewed.add(key)
     const v=files.get(current);files.delete(current);files.set(key,v);answers.set(key,$("input").value)
     tabs=tabs.filter(x=>x!==current);select(key)
   }else{create(name,"");code.focus()}
 }
 input.focus();input.select()
}
function download(name,content,type="text/plain"){
 const a=document.createElement("a")
 a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);modal.close();status("Exported")
}
function exportMenu(){
 const b=openModal("Export "+current)
 button(b,"Save Toki source","code",()=>download(current,code.value))
 if(/^\s*server\b/im.test(code.value)){
   button(b,"Save Cloudflare Worker","terminal",()=>{
     try{download(current+".mjs",workerSource(routes(code.value)),"text/javascript")}
     catch(e){element("p",b,e.message)}
   })
   return
 }
 element("p",b,"Android, desktop and native builds use the CLI. See Guide → Reference.")
 button(b,"Save website or app as HTML","site",()=>{
   try{download(current.replace(/\.toki$/i,"")+".html",web(code.value,$("paper").textContent),"text/html")}
   catch(e){b.querySelector("p")?.remove();element("p",b,e.message)}
 })
}
function toolsMenu(){
 const b=openModal(current)
 button(b,"Rename","file",()=>fileName(true))
 button(b,"Duplicate","copy",()=>create(current,code.value,$("input").value))
 button(b,"Copy code","copy",async()=>{
   modal.close()
   try{await navigator.clipboard.writeText(code.value);status("Copied")}catch{code.select();status("Selected")}
 })
 button(b,"Reset file","refresh",()=>{
   const original=Object.hasOwn(initial,current)?initial[current]:Object.entries(samples).find(([name])=>name.toLowerCase().replaceAll(" ","-")+".toki"===current)?.[1][0]??""
   if(confirm(original?"Restore the original example?":"Clear this file?")){files.set(current,original);select(current)}
 })
 button(b,"Delete","clear",()=>{
   if(!confirm("Delete "+current+" from this browser?"))return
   files.delete(current);unreviewed.delete(current);answers.delete(current);tabs=tabs.filter(x=>x!==current)
   if(!files.size)files.set("main.toki","")
   select(files.keys().next().value)
 })
}
function insertMenu(){
 const b=openModal("Insert a command")
 const source=code.value,rows=source.split("\n")
 const line=source.slice(0,code.selectionStart).split("\n").length-1
 const webMode=/^\s*(app|site|website|page)\s+/im.test(source)
 const commands=webMode?
   ["pet cat","pet bunny","pet fox","scene meadow","scene sunset","scene night","theme mint","theme peach","theme ink","theme lemon","theme sky","title Hello!","text Look what I made!","score Points","button Play add 1","button Restart reset","button Wave show Hello!","tasks My list"]:
   ["show Hello!","repeat 3 show Hello!","say 3 + 4","chart [3, 5, 2]","name = ask \"Name?\"\nsay name","for i in range(5)\n  say i\nend"]
 element("p",b,webMode?"Pick a line for this page. Choosing a pet, scene, theme or score replaces the current one.":"Choose a line to add below the cursor.")
 if(!source.trim())for(const key of ["Pocket pet","My website","To-do list"])button(b,"Start with "+key,"site",()=>replace(samples[key][0],0,source.length))
 function replace(text,start,end){
   modal.close();edit();code.focus()
   if(source.length+text.length-(end-start)>60000)return status("File too large",true)
   code.setRangeText(text,start,end,"end");code.oninput()
   const n=code.value.slice(0,code.selectionStart).split("\n").length
   code.scrollTop=Math.max(0,n*parseFloat(getComputedStyle(code).lineHeight)-code.clientHeight+60)
   sync()
 }
 for(const cmd of commands){
   const key=cmd.split(" ")[0]
   button(b,cmd,"plus",()=>{
     let index=line,existing=-1,addition=cmd
     if(webMode){
       const starts=rows.map((s,i)=>/^\s*(app|page|site)\s+/i.test(s)?i:-1).filter(i=>i>=0)
       const from=starts.filter(i=>i<=line).at(-1)??starts[0],to=starts.find(i=>i>from)??rows.length
       const find=k=>rows.findIndex((r,i)=>i>from&&i<to&&r.trim().toLowerCase().startsWith(k+" "))
       index=to-1
       if(["pet","scene","theme","score","tasks"].includes(key))existing=find(key)
       if(key==="button"&&!cmd.includes(" show ")&&find("score")<0)addition="score Points\n"+cmd
     }
     if(existing>=0){
       const start=rows.slice(0,existing).join("\n").length+1
       replace(cmd,start,start+rows[existing].length)
     }else{
       const end=rows.slice(0,index+1).join("\n").length
       replace((rows[index].trim()?"\n":"")+addition,end,end)
     }
   }).classList.add("snippet")
 }
}
$("insert").onclick=insertMenu
function guide(){
 const b=openModal("Make something with Toki")
 button(b,"Reference and build instructions","book",()=>{modal.close();$("reference").showModal()})
 for(const [label,example] of [
  ["Start with one line. No quotes needed.","count to 5\nshow Hello, world!\nrepeat 3 show Hooray!"],
  ["Build a pet. Choose cat, bunny or fox. Try meadow, sunset or night.","app My pet\nscene night\npet bunny\ntitle Cookie\nscore Love\nbutton Hug add 1"],
  ["Make a website. Link pages by name. Export as HTML to open it anywhere.","site Home\ntitle My site\ntext I like cricket.\nbutton More open About\n\npage About\ntheme peach\ntitle About me\nbutton Back open Home"],
  ["Build a greeting app. The button uses what you type.","app Hello\ninput Your name\nbutton Go show Hi, {input}!"],
  ["Make a checklist. Type a task and press Add. Check it off when you finish.","app Today\ntitle Today\ntasks My list"],
  ["Do some maths. For ask, enter answers in the Input tab separated by |.",'name = ask "Name?"\nsay "Hello,", name\nruns = [1, 4, 6]\nsay sum(runs)\nchart runs'],
  ["Close longer blocks with end. Use +, -, *, / and % for arithmetic.","fn double(n) = n * 2\nfor n in range(5)\n  if n > 2\n    say double(n)\n  end\nend"]
 ]){
   element("p",b,label);element("pre",b,example)
   button(b,"Open in new file","plus",()=>create("lesson",example,example.startsWith("name")?"Sai":""))
 }
 element("p",b,"Shortcuts: Ctrl or ⌘ + Enter runs. Ctrl or ⌘ + K opens commands. Ctrl or ⌘ + S exports the source. Esc closes panels. Live runs edits automatically. Use trusted programs only.")
}
function motionMode(){
 const quiet=document.body.classList.toggle("quiet")
 try{localStorage.setItem("toki:quiet",quiet?"yes":"no")}catch{}
 status(quiet?"Reduced motion":"System motion")
}
function commands(){
 const b=openModal("Commands"),q=element("input",b)
 q.placeholder="Search actions and files";q.setAttribute("aria-label",q.placeholder)
 const list=element("div",b)
 for(const [name,f] of [[document.body.classList.contains("quiet")?"Use system motion":"Reduce motion",motionMode],["New file",()=>fileName()],["Open file",()=>$("file").click()],["Run",()=>run(true)],["Format",()=>$("format").click()],["Insert a command",insertMenu],["Guide",guide],["Export",exportMenu],...Array.from(files.keys(),k=>[k,()=>select(k)])]){
   button(list,name,"arrow",()=>{modal.close();f()})
 }
 q.oninput=()=>{for(const x of list.children)x.hidden=!x.textContent.toLowerCase().includes(q.value.toLowerCase())}
 q.onkeydown=e=>{if(e.key==="Enter")list.querySelector("button:not([hidden])")?.click()}
 q.focus()
}
$("open").onclick=()=>$("file").click()
$("file").onchange=async e=>{
 const f=e.target.files[0];e.target.value=""
 if(!f)return
 if(f.size>240000)return alert("Choose a smaller file.")
 const text=await f.text()
 if(text.length>60000)return alert("Use up to 60,000 characters.")
 create(f.name,text,"",false)
}
$("new").onclick=()=>fileName()
$("close").onclick=()=>modal.close()
$("guide").onclick=guide;$("tools").onclick=toolsMenu;$("commands").onclick=commands
$("more").onclick=()=>listExamples(openModal("Examples"),Object.keys(samples))
$("run").onclick=()=>{
 if(worker){stop();status("Stopped");terminal("Stopped. Press Run to try again.");return}
 run(true)
}
$("refresh").onclick=()=>run(true)
$("clear").onclick=()=>{$("log").replaceChildren();consoleMode()}
$("toggle").onclick=showFiles;$("shade").onclick=edit
$("export").onclick=exportMenu
$("phone").onclick=()=>{$("phone").setAttribute("aria-pressed",String($("stage").classList.toggle("small")));reveal()}
$("expand").onclick=()=>{document.body.classList.toggle("full");reveal()}
$("live").onclick=()=>{
 live=!live;$("live").setAttribute("aria-pressed",String(live));$("live").textContent=live?"Live":"Manual"
 if(live&&!unreviewed.has(current))run();else clearTimeout(auto)
}
$("editMode").onclick=edit;$("viewMode").onclick=preview
$("inputTab").onclick=()=>consoleMode(true);$("consoleTab").onclick=()=>consoleMode()
$("collapse").onclick=()=>{$("drawer").hidden=!$("drawer").hidden;$("collapse").setAttribute("aria-expanded",String(!$("drawer").hidden))}
$("input").oninput=()=>{answers.set(current,$("input").value);schedule()}
$("format").onclick=()=>{
 const result=/^\s*(?:app|page|site) /m.test(code.value)?code.value.split("\n").map(x=>x.trim()).join("\n"):format(code.value)
 if(result.length>60000)return status("File too large",true)
 code.value=result;code.oninput();code.focus()
}
code.oninput=()=>{draw();storeFiles();schedule()}
code.onscroll=sync;code.onkeyup=code.onclick=code.onselect=cursor
code.onkeydown=e=>{
 if(e.key==="Tab"&&!e.shiftKey&&code.selectionStart!==code.selectionEnd&&code.value.length<59999){
   e.preventDefault();code.setRangeText("  ",code.selectionStart,code.selectionEnd,"end");code.oninput()
 }
}
window.onresize=sync
$("commands").querySelector("kbd").textContent=/Mac/.test(navigator.platform)?"⌘ K":"Ctrl K"
document.addEventListener("keydown",e=>{
 if(modal.open||$("reference").open)return
 if(e.key==="Escape"){edit();code.focus();return}
 if(!e.ctrlKey&&!e.metaKey)return
 const action={k:commands,Enter:()=>$("run").click(),s:()=>download(current,code.value)}[e.key]
 if(typeof action==="function"){e.preventDefault();action()}
})
$("referenceClose").onclick=()=>$("reference").close()
$("reference").querySelector("iframe").srcdoc=decodeURIComponent($("manual").textContent)
select(current)
