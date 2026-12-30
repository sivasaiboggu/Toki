const input=document.querySelector("input")
const anchors=[...document.querySelectorAll("nav a")]
input.oninput=()=>{
 const q=input.value.trim().toLowerCase()
 let matches=0
 document.querySelectorAll("section").forEach((section,i)=>{
   const hidden=!section.textContent.toLowerCase().includes(q)
   anchors[i].hidden=section.hidden=hidden
   if(!hidden)matches++
 })
 document.getElementById("none").hidden=matches>0
 window.scrollTo(0,0)
}
