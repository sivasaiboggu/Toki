"use strict"
const fs=require("node:fs")
function manual(){
  const escape=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
  const sections=fs.readFileSync("docs/guide.md","utf8").trim().split("\n## ")
  const intro=sections.shift().split("\n\n")
  let nav="",body=""
  for(const [i,section] of sections.entries()){
    const [title,...blocks]=section.split("\n\n")
    nav+='<a href="#s'+i+'">'+escape(title)+'</a>'
    body+='<section id="s'+i+'"><h2>'+escape(title)+'</h2>'
    for(const b of blocks){
      if(b.startsWith("    "))body+='<pre><code>'+escape(b.replace(/^    /gm,""))+'</code></pre>'
      else if(b.split("\n")[0].includes(" | ")){
        body+='<div class="scroll"><table>'+b.trim().split("\n").filter(s=>!s.startsWith("---")).map((r,n)=>'<tr>'+r.split(" | ").map(c=>n?'<td>'+escape(c)+'</td>':'<th>'+escape(c)+'</th>').join("")+'</tr>').join("")+'</table></div>'
      }else body+='<p>'+escape(b)+'</p>'
    }
    body+='</section>'
  }
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Toki Reference</title><style>'+fs.readFileSync("docs/manual.css","utf8")+'</style><header><b>Toki / Docs</b><input type="search" aria-label="Search the reference" placeholder="Search documentation"></header><div class="layout"><nav>'+nav+'</nav><main><h1>'+escape(intro[0].slice(2))+'</h1><p>'+escape(intro[1])+'</p><p hidden id="none">No matches. Try a command like show or build.</p>'+body+'</main></div><script>'+fs.readFileSync("docs/search.js","utf8")+'</script></html>'
}
module.exports=manual
