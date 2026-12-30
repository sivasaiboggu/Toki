const fs=require("node:fs")
const read=f=>fs.readFileSync(f,"utf8")
fs.mkdirSync("dist",{recursive:true})
fs.writeFileSync("dist/index.html",read("template.html").replace('<script src="app.js"></script>',()=>'<script id="engine" type="text/plain">'+read("toki.js")+'</script><script>'+require('./toki').format.toString()+';'+read("app.js")+'</script>'))
