const fs=require("node:fs")
const read=f=>fs.readFileSync(f,"utf8")
const scripts=["const tokiPackages="+JSON.stringify(require("./registry").registry())+";"+require("./toki").format.toString(),"studio.js","server.js","icons.js","samples.js","app.js"].map((x,i)=>i?read(x):x).join("\n;\n")
const guide=require("./manual")()
const parts={seed:read("compiler/seed.toki"),manual:encodeURIComponent(guide),paper:read("paper.css"),style:read("style.css"),engine:read("toki.js")+require("./compiler/managed").browserCompiler(),scripts}
if(/<\/script/i.test(scripts+parts.engine))throw Error("Unexpected script terminator")
fs.mkdirSync("dist",{recursive:true})
fs.writeFileSync("dist/index.html",read("template.html").replace(/\/\*(\w+)\*\//g,(_,name)=>parts[name]))
fs.writeFileSync("dist/docs.html",guide)
