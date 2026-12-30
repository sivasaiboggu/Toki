"use strict"
// Toki's page compiler. Only data crosses the boundary into the app renderer.
function studio(source,photos=new Map()) {
  if(source.length>60000) throw Error("Keep programs under 60,000 characters.")
  const lines=source.split(/\r?\n/).map((s,i)=>[s.trim().replace(/^website\s+/i,"site ").replace(/^(button\s+.+?)\s+([+-])(\d+)$/i,(_,b,op,n)=>b+(op==="+"?" add ":" take ")+n),i+1]).filter(([s])=>s&&!s.startsWith("#"))
  const first=lines[0]?.[0]||""
  if(/^create\s+(sphere|ring|wave|helix|knot|bloom)$/i.test(first)){
    const part={op:"particles",v:first.split(/\s+/)[1].toLowerCase(),line:lines[0][1]}
    part.fields=[part.v,"lime"]
    for(const [row,n] of lines.slice(1)){
      const [op,value,...extra]=row.toLowerCase().split(/\s+/)
      if(!extra.length&&op==="color"&&["lime","ice","coral","gold"].includes(value))part.fields[1]=value
      else if(!extra.length&&op==="rotate"&&["slowly","quickly"].includes(value))part.speed=value==="slowly"?.4:1.8
      else if(op==="morph"&&extra.length===2&&extra[0]==="every"&&/^(?:[2-9]|[1-5][0-9]|60)$/.test(extra[1])&&["sphere","wave","ring","helix","knot","bloom"].includes(value)){
        if(part.morph)throw Error("Line "+n+" · Use one morph per scene.")
        part.morph=value;part.interval=Number(extra[1])
      }
      else if(op==="follow"&&value==="mouse"&&!extra.length)part.follow=true
      else throw Error("Line "+n+" · Try color coral, rotate slowly, morph bloom every 4 or follow mouse.")
    }
    return [{title:"Pulse",theme:"ink",parts:[part],line:part.line}]
  }
  if(/^particles(?:$|\s+(?![=:(]))/i.test(first))lines.unshift(["site Pulse",lines[0][1]])
  else if(/^title\s+(?![=:(])/i.test(first))lines.unshift(["site "+first.slice(5).trim(),lines[0][1]])
  if(!/^(site|app|page)\s+(?![=:(])/i.test(lines[0]?.[0]||""))return null
  for(let i=1;i<lines.length;i++){
    if(/^button /i.test(lines[i-1][0])&&/^(open|show) /i.test(lines[i][0])){
      lines[i-1][0]+=" "+lines[i][0];lines.splice(i--,1)
    }
  }
  const pages=[],names=new Set()
  let page
  const themes=["mint","peach","ink","lemon","sky"]
  for(const [s,line] of lines){
    const fail=msg=>{throw Error("Line "+line+" · "+msg)}
    const m=s.match(/^(\S+)(?:\s+(.*))?$/)
    let op=m[1].toLowerCase(),v=(m[2]||"").replace(/^"(.*)"$/,"$1")
    if(op==="particles"&&!v)v="sphere"
    if(["letters","magnetic"].includes(op)&&!v){page[op]=true;continue}
    if(op==="on"&&v==="scroll reveal"){page.scroll=true;continue}
    if(op==="heading")op="title"
    if(op==="background"&&v==="black"){op="theme";v="ink"}
    if(op==="animate"&&v==="everything smoothly")v="rise 850 100"
    if(op==="shader"&&(!["aurora","ember"].includes(v)||page.parts.some(a=>a.op==="shader")))fail("Use one shader aurora or shader ember per page.")
    if(!v)fail("Write something after "+op+".")
    if(["page","site","app"].includes(op)){
      if(names.has(v))fail("Give each page its own name.")
      if(names.size>=40)fail("Use up to 40 pages.")
      names.add(v)
      page={title:v,theme:"mint",parts:[],line}
      pages.push(page);continue
    }
    if(op==="headline")op="title"
    if(op==="subtitle")op="text"
    if(op==="photo")op="image"
    if(op==="go"){op="nav";v=v+" open "+v}
    const part={op,v,line}
    if(op==="description"){page.description=v;continue}
    if(op==="particles"){
      part.fields=v.toLowerCase().split(/\s*\|\s*|\s+/)
      if(part.fields.length===1)part.fields.push("lime")
      const [shape,tint,...extra]=part.fields
      if(!["sphere","ring","wave","helix","knot","bloom"].includes(shape)||!["lime","ice","coral","gold"].includes(tint)||extra.length)
        fail("Try particles sphere | lime.")
    }
    if(op==="timer"){
      const [focus,rest,task,...extra]=part.fields=v.split("|").map(t=>t.trim())
      if(!task||task.length>42||extra.length||![focus,rest].every(t=>/^(?:[1-9]|[1-5][0-9]|60)$/.test(t)))
        fail("Try timer 25 | 5 | Deep work. Use 1 to 60 minutes.")
    }
    if(op==="sculpt"){
      const [title,shape,color,copy,...extra]=part.fields=v.split("|").map(t=>t.trim())
      if(!title||title.length>10||!copy||extra.length||!["loop","flower","knot"].includes(shape)||!["vermilion","cobalt","jade"].includes(color))
        fail("Try sculpt Helix | loop | vermilion | A curve in motion.")
    }
    if(op==="weave"){
      const [title,color,n,a,...other]=part.fields=v.split("|").map(t=>t.trim())
      if(!title||other.length||!["ember","ocean","citrus","iris"].includes(color)||!/^\d+$/.test(n)||!/^\d+$/.test(a)||+n<12||+n>120||+a>100)
        fail("Try weave Afterglow | ember | 72 | 48.")
    }
    if(op==="poster"){
      part.fields=v.split("|").map(t=>t.trim())
      if(part.fields.length!==4||part.fields.some(t=>!t)||!["wave","sun","tide","arch","pulse","moon"].includes(part.fields[2]))
        fail("Use poster Category | Name | wave | Caption.")
      if(page.parts.filter(a=>a.op==="poster").length>=12)fail("Use up to 12 prints per page.")
    }
    if(op==="layout"){
      if(!["editorial","studio","gallery"].includes(v))fail("Choose editorial, studio or gallery.")
      page.layout=v;continue
    }
    if(op==="surface"&&!["ripple","saddle","wave"].includes(v))fail("Use ripple, saddle or wave.")
    if(op==="art"&&!["coast","orbit"].includes(v))fail("Choose coast or orbit.")
    if(["hero","card","faq"].includes(op)){
      part.fields=v.split("|").map(a=>a.trim())
      if(part.fields.length!==(op==="faq"?2:3)||part.fields.some(a=>!a))
        fail(op==="faq"?"Use faq Question | Answer":"Use "+op+" Label | Heading | Description")
    }
    if(op==="animate"){
      const [mode,duration,stagger,...extra]=v.split(/\s+/)
      if(!["rise","slide","fade","zoom","spring","reveal","flip","sweep","bounce","none"].includes(mode))
        fail("Choose rise, slide, fade, zoom, spring, reveal, flip, sweep, bounce or none.")
      if(extra.length||duration&&(!/^\d+$/.test(duration)||+duration<100||+duration>3000)||stagger&&(!/^\d+$/.test(stagger)||+stagger>400))
        fail("Use 100–3000 ms for duration and 0–400 ms for stagger.")
      page.motion=mode;page.duration=duration?+duration:undefined;page.stagger=stagger?+stagger:undefined;continue
    }
    if(op==="ask"){
      const field=v.match(/^(.+) as ([a-zA-Z_]\w*)$/)
      if(!field||page.parts.some(a=>a.key===field[2]))fail("Try ask Your number as a with a new name.")
      part.key=field[2];part.v=field[1]
    }
    if(op==="image"){
      const [file,...alt]=v.split("|")
      part.v=file.trim();part.alt=alt.join("|").trim()||part.v
      const src=photos.get(part.v)
      if(src&&/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/i.test(src))part.src=src
    }
    if(op==="image"&&!/^[a-zA-Z0-9_-]+\.(png|jpg|webp|jpeg)$/i.test(part.v))fail("Use a local filename like profile.png.")
    if(op==="game"&&v!=="comet"){
      if(!/^volley(?: (?:[1-9]|[1-9]\d))?$/.test(v))fail("Try game comet or game volley 5.")
      part.goal=Number(v.split(" ")[1]||5)
    }
    if(op==="cube"&&!["Coral","Sky","Mint"].includes(v))fail("Try cube Coral, Sky or Mint.")
    if(op==="theme"){
      if(!themes.includes(v))fail("Choose mint, peach, ink, lemon or sky.")
      page.theme=v;continue
    }
    if(op==="scene"&&!["meadow","sunset","night"].includes(v))fail("Choose meadow, sunset or night.")
    if(op==="pet"&&!["cat","bunny","fox"].includes(v))fail("Try pet cat, pet bunny or pet fox.")
    if(op==="button"||op==="link"||op==="nav"){
      const action=v.replace(/\s+opens\s+/i," open ").match(/^(.+?)\s+(add|take|open|show|reset|visit)(?:\s+(.+))?$/i)
      if(!action)fail("Try button Feed add 1.")
      part.v=action[1].replace(/^"(.*)"$/,"$1");part.action=action[2].toLowerCase();part.arg=action[3]||""
      if(part.action!=="reset"&&!part.arg)fail("Add a value after "+part.action+".")
      if(["add","take"].includes(part.action)&&! /^\d{1,6}$/.test(part.arg))fail("Try add 1 or take 2.")
      if(part.action==="visit"){
        try{if(new URL(part.arg).protocol!=="https:")throw Error()}catch{fail("Use a full https web address.")}
      }
    }else if(!["shader","particles","timer","sculpt","weave","surface","poster","brand","art","hero","section","card","faq","footer","ask","cube","game","image","scene","pet","title","text","score","list","input","tasks","note"].includes(op)){
      fail("I don’t know “"+op.slice(0,40)+"”. Try title, text or button.")
    }
    if(["pet","scene","score","input","tasks"].includes(op)&&page.parts.some(x=>x.op===op))fail("Use one "+op+" per page.")
    if(page.parts.length>=120||pages.length>40)fail("Keep each page under 121 lines and the site under 41 pages.")
    page.parts.push(part)
  }
  for(const p of pages)for(const x of p.parts){
    if(x.op==="sculpt"&&(p.parts.length>3||p.parts.some(a=>a.op!=="sculpt")))throw Error("Use one to three sculptures on a dedicated page.")
    if(x.op==="particles"&&p.parts.length!==1)throw Error("Use particles on a dedicated page.")
    if(x.op==="timer"&&p.parts.length!==1)throw Error("Use timer on a dedicated page.")
    if(x.op==="weave"&&p.parts.length!==1)throw Error("Line "+x.line+" · Use weave on its own page.")
    if(x.action==="open"&&!names.has(x.arg))throw Error("Line "+x.line+" · Add a page named "+x.arg+".")
    if(["add","take","reset"].includes(x.action)&&!p.parts.some(y=>y.op==="score"))throw Error("Line "+x.line+" · Add a line like score Points first.")
  }
  return pages
}
// A compact pixel landscape drawn as scan lines. No downloaded assets.
function landscape(canvas,scene,pet){
  canvas.width=180;canvas.height=114
  const c=canvas.getContext("2d")
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  const night=scene==="night",dusk=scene==="sunset"
  const colors=night?["#222348","#363569","#484487","#4d509a","#373b74","#26375a","#658bab","#3d6487"]:
    dusk?["#f99779","#ffb779","#ffda93","#d88687","#a55779","#804269","#fbba65","#d98152"]:
    ["#69c3f6","#82d4ff","#abe5fd","#74beac","#489886","#297563","#bde868","#89cf58"]
  rect(0,0,180,114,colors[0]);rect(0,29,180,16,colors[1]);rect(0,45,180,35,colors[2])
  function disk(x,y,r,color){
    for(let i=-r;i<=r;i++){const w=Math.round(Math.sqrt(r*r-i*i));rect(x-w,y+i,w*2+1,1,color)}
  }
  disk(139,23,11,night?"#ffecb8":"#fff6aa")
  if(night)disk(135,19,10,colors[0])
  for(let i=0;i<32;i++)if(night)rect(i*53%180,i*41%55,1,1,"white")
  function cloud(x,y){
    const color=night?"#6367a6":"#fffcdf"
    for(const [l,t,w,h] of [[0,0,36,3],[4,-4,28,5],[10,-8,13,5],[13,-10,7,2],[26,-6,4,3]])rect(x+l,y+t,w,h,color)
  }
  cloud(12,25);cloud(49,38);cloud(145,39);cloud(102,13)
  for(let x=0;x<180;x+=2){
    const y=55+Math.round(9*Math.sin(x/15+2)+5*Math.cos(x/9))
    rect(x,y,2,85-y,colors[3])
    const z=66+Math.round(8*Math.sin(x/18+3))
    rect(x,z,2,90-z,colors[4])
  }
  for(const [x,y] of [[0,41],[12,51],[24,60],[36,66],[144,63],[165,49],[176,35],[156,58]]){
    rect(x-2,y+17,4,35,"#744b46")
    for(let i=0;i<3;i++)for(let j=0;j<8;j++){
      const w=j+i*2
      rect(x-w,y+i*8+j*2,w*2+1,2,colors[5]);rect(x-w,y+i*8+j*2,w+1,2,colors[4])
    }
  }
  rect(0,81,180,33,colors[7]);rect(0,82,180,7,colors[6])
  for(let i=0;i<72;i++){
    const x=i*107%180,y=83+i*83%31
    rect(x,y,3,1,i%2?colors[6]:colors[4])
    if((x<53||x>125)&&i%4===0){
      rect(x,y-3,1,4,colors[5]);rect(x-1,y-4,3,1,"#fff8cf");rect(x,y-5,1,3,i%3?"#ff8267":"#fff8cf")
    }
  }
  if(pet){rect(64,94,52,3,colors[4]);rect(70,93,40,5,colors[4])}
}
function sprite(canvas,kind){
  canvas.width=34;canvas.height=34
  const c=canvas.getContext("2d")
  const palette={X:"#322527",o:kind==="bunny"?"#faf4de":kind==="fox"?"#f57839":"#ffae43",s:kind==="bunny"?"#dcc8b6":"#de732f",w:"#fff6de",p:"#ff8275",b:"#472b27"}
  const rows=[
    "  XX            XX  ",
    "  XoXX        XXoX  ",
    "  XopoXXXXXXXXopoX  ",
    "  XopoooooooooopoX  ",
    "  XooooosososooooX  ",
    " XooooooososooooooX ",
    " XooooooooooooooooX ",
    " XoooXXooooooXXoooX ",
    " XoooXXoowwooXXoooX ",
    " XoppowwwbbwwwoppoX ",
    " XowwwwwbbbbwwwwwoX ",
    "  XwwwwwwwwwwwwwwX  ",
    "   XXwwwwwwwwwwXX   ",
    "    XooswwwwsooX    ",
    "   XooswwwwwwoooX   ",
    "   XooswwwwwwoooX   ",
    "   XosXwwwwwwXsoX   ",
    "   XwwXooooooXwwX   ",
    "   XXXXXXXXXXXXXX   "]
  function line(row,x,y){[...row].forEach((p,i)=>{if(palette[p]){c.fillStyle=palette[p];c.fillRect(x+i,y,1,1)}})}
  if(kind==="bunny")for(let i=0;i<9;i++)line(i===0?" XXX      XXX":"XwpwX    XwpwX",10,i+1)
  else [" XXX ","XwwwX","XoooX"," XooX"," XooX","XsooX","oooX ","XXX  "].forEach((r,i)=>line(r,23,19+i))
  rows.forEach((row,i)=>line(row,7,i+9))
}
// Project a stack of discs along a closed space curve. Shared by the browser and film renderer.
// A fixed grid gives each particle a stable identity as the surface changes.
function particleField(c,time,weights,tint,quality=1,angle=0){
  const {sin,cos,PI}=Math
  const [sphere,ring,wave,helix=0,knot=0,bloom=0]=weights
  const yaw=time*.53+angle,cy=cos(yaw),sy=sin(yaw),pitch=.54+.4*sin(time*.61)
  const cp=cos(pitch),sp=sin(pitch),raw={lime:[181,255,89],ice:[114,226,255],coral:[255,110,82],gold:[255,201,92]}[tint]
  const bins=Array.from({length:32},()=>[])
  const rows=quality===1?46:30,cols=rows*2
  for(let i=0;i<rows;i++){
    const v=(i+.5)/rows,b=v*PI*2
    for(let j=0;j<cols;j++){
      const u=j/cols,a=u*PI*2
      const r=310+35*sin(4*a+time*2+b*2)+14*sin(9*b-time*3)
      const tr=238+101*cos(b)+28*sin(a*3+time*2)
      const h=(u-.5)*800,d=(v-.5)*690
      const phase=2*a+time*.65,coil=192+47*cos(b)
      // A tubular trefoil and a rippled five-petal surface share the morph grid.
      const radius=knot?(215+92*cos(3*a)+34*cos(b)):0
      const petal=bloom?(238+105*cos(5*a+time*.5)+38*cos(b)):0
      const x=knot*radius*cos(2*a)+bloom*petal*cos(a)+helix*coil*cos(phase)+sphere*r*sin(b/2)*cos(a)+ring*tr*cos(a)+wave*h
      const y=knot*radius*sin(2*a)+bloom*petal*sin(a)+helix*((u-.5)*650+47*sin(b))+sphere*r*cos(b/2)+ring*(108*sin(b)+75*cos(a*3+time))+wave*(85*sin(h*.013+time*2+d*.006)+48*cos(d*.017-time))
      const z=knot*(138*sin(3*a)+34*sin(b))+bloom*(75*sin(b)+68*cos(5*a+time*.5))+helix*coil*sin(phase)+sphere*r*sin(b/2)*sin(a)+ring*tr*sin(a)+wave*d
      const X=x*cy+z*sy,D=z*cy-x*sy,Y=y*cp-D*sp,Z=y*sp+D*cp
      const k=1650/(1650-Z),band=Math.min(31,Math.max(0,Math.floor(15+Z/24+3*sin(b*4+time*2))))
      bins[band].push(X*k,Y*k)
    }
  }
  for(let i=0;i<bins.length;i++){
    const f=i/31,points=bins[i],size=(1.15+3.5*f*f)*(quality===1?1:1.22)
    c.fillStyle="rgb("+raw.map(x=>Math.round(x*(.17+.83*f))).join(",")+")"
    c.beginPath()
    for(let n=0;n<points.length;n+=2){
      const x=points[n],y=points[n+1]
      c.moveTo(x+size,y);c.arc(x,y,size,0,2*PI)
    }
    c.fill()
  }
}

function sculpture(c,shape,color,t,count=156){
  const tau=2*Math.PI,{cos,sin}=Math
  const colors={
    vermilion:["#400908","#a91b08","#fa3508","#ff6330","#ffb387"],
    cobalt:["#090941","#1b1e9c","#334fff","#6b8aff","#bdd6ff"],
    jade:["#062d25","#00624a","#02986b","#42ce95","#ceffa8"]
  }[color]
  const turn=t*.45, tilt=.57+.27*sin(t*.7)
  function point(a){
    let x,y,z
    if(shape==="loop"){
      const r=238+35*cos(3*a+t)
      x=r*cos(a);y=r*sin(a);z=138*sin(2*a+t*.7)
    }else if(shape==="flower"){
      const r=208+(62+28*sin(t))*cos(6*a)
      x=r*cos(a);y=r*sin(a);z=65*sin(3*a+t)
    }else{
      const r=158+80*cos(3*a)
      x=r*cos(2*a);y=r*sin(2*a);z=117*sin(3*a)
    }
    const u=x*cos(turn)-y*sin(turn),v=x*sin(turn)+y*cos(turn)
    return [u,v*cos(tilt)-z*sin(tilt),v*sin(tilt)+z*cos(tilt)]
  }
  const discs=[]
  for(let i=0;i<count;i++){
    const a=tau*i/count+t*.08,[x,y,z]=point(a),[u,v,w]=point(a+.001)
    const dx=u-x,dy=v-y,dz=w-z,mag=Math.hypot(dx,dy,dz)
    const k=1800/(1800-z),radius=(shape==="loop"?111+24*cos(3*a-t):shape==="flower"?71:65)*k
    discs.push({x:x*k,y:y*k,z,radius,angle:Math.atan2(dy,dx),ratio:Math.max(.015,Math.abs(dz/mag))})
  }
  c.save()
  c.scale(.96,.96)
  c.rotate(-.34)
  for(const {x,y,z,radius:r,angle,ratio} of discs.sort((a,b)=>a.z-b.z)){
    const g=c.createLinearGradient(x-.56*r,y-.82*r,x+.56*r,y+.82*r)
    g.addColorStop(0,colors[4]);g.addColorStop(.15,colors[3]);g.addColorStop(.44,colors[2])
    g.addColorStop(.76,colors[1]);g.addColorStop(1,colors[0])
    c.beginPath();c.ellipse(x,y,r*ratio,r,angle,0,tau)
    c.fillStyle=g;c.fill()
    c.strokeStyle=colors[0];c.lineWidth=1.6;c.stroke()
    c.strokeStyle=colors[4];c.lineWidth=.68;c.stroke()
    if(z<0){c.fillStyle="rgba(12,6,12,"+Math.min(.39,-z/600)+")";c.fill()}
  }
  c.restore()
}

// Fixed shader programs keep user text out of GPU source.
function lightField(canvas,scheme,root){
  canvas.width=920;canvas.height=960
  const gl=canvas.getContext("webgl",{alpha:false,antialias:false,preserveDrawingBuffer:true})
  const quiet=()=>matchMedia("(prefers-reduced-motion:reduce)").matches||document.body.classList.contains("quiet")
  let x=.5,y=.5,t=0,last=0,frame,paint
  if(gl){
    const program=gl.createProgram()
    function attach(type,src){
      const shader=gl.createShader(type)
      gl.shaderSource(shader,src);gl.compileShader(shader)
      gl.attachShader(program,shader);gl.deleteShader(shader)
    }
    attach(gl.VERTEX_SHADER,"attribute vec2 p; void main(){gl_Position=vec4(p,0.,1.);}")
    attach(gl.FRAGMENT_SHADER,`precision highp float;
      uniform float time, warm;
      uniform vec2 cursor;
      void main(){
        vec2 uv=gl_FragCoord.xy/vec2(920.,960.);
        vec2 p=(uv-.5)*2.-.48*(cursor-.5);
        float angle=.55+.2*sin(time*.5);
        p=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p;
        p.y+=.28*sin(3.*p.x+time)+.09*sin(6.*p.x-time*.75);
        float r=length(p*vec2(.66,1.45));
        float k=.78-r+.11*sin(8.*p.x+time);
        float ridge=pow(abs(cos(k*64.)),12.);
        vec3 spectrum=.52+.48*cos(vec3(0.,2.,4.)+k*7.+time*.45);
        vec3 color=mix(spectrum.bgr,vec3(1.,.24,.04)+spectrum*.32,warm);
        vec3 bg=vec3(.038,.046,.072);
        float light=exp(-4.*abs(k))*(.9+.38*ridge)+.15*exp(-3.*r);
        gl_FragColor=vec4(bg+color*light+.63*exp(-75.*abs(k)),1.);
      }`)
    gl.linkProgram(program)
    if(gl.getProgramParameter(program,gl.LINK_STATUS)){
      gl.useProgram(program)
      const buf=gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER,buf)
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
      const pos=gl.getAttribLocation(program,"p")
      gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(pos)
      const time=gl.getUniformLocation(program,"time"),cursor=gl.getUniformLocation(program,"cursor")
      gl.uniform1f(gl.getUniformLocation(program,"warm"),scheme==="ember"?1:0)
      paint=()=>{gl.uniform1f(time,t);gl.uniform2f(cursor,x,y);gl.drawArrays(gl.TRIANGLES,0,3)}
    }
  }
  if(!paint){
    if(gl){
      const replacement=canvas.cloneNode(false)
      canvas.replaceWith(replacement);canvas=replacement
    }
    const ctx=canvas.getContext("2d")
    paint=()=>{
      ctx.fillStyle="#0a0d15";ctx.fillRect(0,0,920,960)
      for(let i=0;i<96;i++){
        ctx.strokeStyle="hsl("+((scheme==="ember"?0:155)+i*(scheme==="ember"?.45:1.6))+" 95% 62%)"
        ctx.beginPath();ctx.ellipse(460+(x-.5)*215,480-(y-.5)*215,130+i*3,104+i*1.7,.65*Math.sin(t+i*.021),0,Math.PI*2);ctx.stroke()
      }
    }
  }
  canvas.onpointermove=e=>{
    if(quiet())return
    const r=canvas.getBoundingClientRect()
    x=(e.clientX-r.left)/r.width;y=1-(e.clientY-r.top)/r.height
  }
  function tick(now){
    if(!canvas.isConnected||quiet())return
    if(now-last>=32){
      const r=canvas.getBoundingClientRect()
      if(r.bottom>0&&r.top<innerHeight){t+=Math.min(80,now-last)*.0007;paint()}
      last=now
    }
    frame=requestAnimationFrame(tick)
  }
  const previous=root.onmotionchange
  root.onmotionchange=()=>{previous?.();cancelAnimationFrame(frame);if(!quiet())frame=requestAnimationFrame(tick)}
  paint()
  if(!quiet())frame=requestAnimationFrame(tick)
}

// Fixed 120 Hz simulation. The pure step is shared by Studio, web export and tests.
function volleyStep(state,paddle,dt){
  const s=state,r=12
  s.x+=s.vx*dt;s.y+=s.vy*dt
  if(s.x<r||s.x>800-r){
    s.x=Math.max(r,Math.min(800-r,s.x));s.vx*=-1
  }
  if(s.y<r){s.y=r;s.vy=Math.abs(s.vy)}
  if(s.vy>0&&s.y>=408&&s.y-s.vy*dt<408&&Math.abs(s.x-paddle)<=84){
    const angle=(s.x-paddle)/84*1.03
    const speed=Math.min(850,Math.hypot(s.vx,s.vy)*1.05)
    s.vx=speed*Math.sin(angle);s.vy=-speed*Math.cos(angle)
    s.y=408;s.score++
  }
  if(s.y>480+r)s.over=true
}
function volley(canvas,play,label,goal){
  const ctx=canvas.getContext("2d")
  canvas.width=800;canvas.height=480;canvas.tabIndex=0
  canvas.setAttribute("aria-label","Volley court. Use left and right arrows or move your pointer.")
  let state,paddle,running=false,frame,previous,carry=0,left=false,right=false
  function reset(){
    state={x:400,y:300,vx:175,vy:-290,score:0};paddle=400;carry=0
  }
  function paint(){
    ctx.fillStyle="#102e2b";ctx.fillRect(0,0,800,480)
    ctx.strokeStyle="#71938a";ctx.lineWidth=2
    ctx.strokeRect(25,25,750,430);ctx.strokeRect(93,25,614,215)
    ctx.beginPath();ctx.moveTo(400,25);ctx.lineTo(400,240);ctx.stroke()
    ctx.fillStyle="#ff7142";ctx.fillRect(paddle-76,420,152,13)
    ctx.fillStyle="#e4ff6d";ctx.beginPath();ctx.arc(state.x,state.y,12,0,Math.PI*2);ctx.fill()
    const status=(state.over?"Missed · ":state.score===goal?"You won · ":"")+state.score+" / "+goal
    if(label.textContent!==status)label.textContent=status
  }
  function pause(){
    running=false;cancelAnimationFrame(frame)
    play.textContent=state.over||state.score===goal?"Play again":"Resume"
  }
  function tick(now){
    if(!canvas.isConnected||!running)return
    carry+=Math.min(.08,(now-previous)/1000);previous=now
    while(carry>=1/120){
      carry-=1/120
      paddle=Math.max(76,Math.min(724,paddle+(Number(right)-Number(left))*5))
      volleyStep(state,paddle,1/120)
      if(state.over||state.score===goal){pause();break}
    }
    paint()
    if(running)frame=requestAnimationFrame(tick)
  }
  play.onclick=()=>{
    if(running)return pause()
    if(state.over||state.score===goal)reset()
    play.textContent="Pause";canvas.focus({preventScroll:true})
    running=true;previous=performance.now();frame=requestAnimationFrame(tick)
  }
  canvas.onpointerdown=canvas.onpointermove=e=>{
    const bounds=canvas.getBoundingClientRect()
    paddle=Math.max(76,Math.min(724,800*(e.clientX-bounds.left)/bounds.width))
    if(!running)paint()
  }
  canvas.onkeydown=canvas.onkeyup=e=>{
    if(!["ArrowLeft","ArrowRight"].includes(e.key))return
    e.preventDefault()
    if(e.key==="ArrowLeft")left=e.type==="keydown"
    else right=e.type==="keydown"
  }
  canvas.onblur=()=>{left=right=false}
  reset();paint()
}

function render(pages,root,notify=()=>{}){
  const counts=new Map(),lists=new Map()
  function printArt(canvas,style){
    const colors={
      wave:["#ff552a","#241b18"],sun:["#ffc847","#a02b14"],
      tide:["#223fcc","#e6f1ff"],arch:["#e9875a","#372430"],
      pulse:["#d3f451","#143f34"],moon:["#382a6c","#f9d7bd"]
    }
    const [bg,ink]=colors[style]
    canvas.width=800;canvas.height=960
    const c=canvas.getContext("2d")
    c.fillStyle=bg;c.fillRect(0,0,800,960)
    c.strokeStyle=c.fillStyle=ink
    if(style==="wave"||style==="pulse"){
      c.translate(400,480);c.lineWidth=6
      for(let i=0;i<46;i++){
        c.rotate(Math.PI/46);c.beginPath()
        c.ellipse(style==="wave"?115:0,0,315,style==="wave"?130:175,0,0,Math.PI*2)
        c.stroke()
      }
    }else if(style==="arch"){
      c.lineWidth=32
      for(let i=0;i<6;i++){
        const r=356-i*60
        c.beginPath();c.moveTo(400-r,960);c.arc(400,460,r,Math.PI,Math.PI*2)
        c.lineTo(400+r,960);c.stroke()
      }
    }else if(style==="tide"){
      c.lineWidth=6
      for(let i=0;i<60;i++){
        c.beginPath();c.moveTo(-10,100+i*13)
        c.bezierCurveTo(200,950-i*12,560,-300+i*20,810,560+i*7);c.stroke()
      }
    }else{
      c.beginPath();c.arc(400,395,308,0,Math.PI*2);c.fill()
      for(let i=0;i<24;i++){
        c.fillStyle=bg;c.fillRect(0,425+i*23,800,23)
        c.fillStyle=ink;c.fillRect(style==="sun"?i*15:0,425+i*23,800-i*15,21-i*.8)
      }
    }
  }
  function draw(p){
    root.revealObserver?.disconnect()
    root.replaceChildren()
    if(root.tagName==="MAIN")document.title=p===pages[0]?p.title:p.title+" · "+pages[0].title
    root.className="paper "+p.theme+(p.layout?" spread "+p.layout:"")
    const scene=p.parts.find(x=>x.op==="scene"),pet=p.parts.find(x=>x.op==="pet")
    function el(tag,parent,text,cls){
      const node=document.createElement(tag)
      if(cls)node.className=cls
      if(text!=null)node.textContent=text
      parent.append(node);return node
    }
    root.onmotionchange=null
    root.updateScene=null;root.chooseShape=null
    const particles=p.parts.find(x=>x.op==="particles")
    if(particles){
      let [shape,tint]=particles.fields
      root.className="paper pulseField"
      root.style.setProperty("--signal",({lime:"#bdfa76",ice:"#72e2ff",coral:"#ff6e52",gold:"#ffc95c"})[tint])
      const top=el("div",root,null,"pulseHead")
      el("b",top,p.title)
      const toggle=el("button",top)
      const canvas=el("canvas",root)
      canvas.width=canvas.height=1080
      const ctx=canvas.getContext("2d")
      const bar=el("div",root,null,"pulseBar")
      const shapes=["sphere","ring","wave","helix","knot","bloom"]
      const reduce=matchMedia("(prefers-reduced-motion:reduce)")
      const quiet=()=>reduce.matches||document.body.classList.contains("quiet")
      let selected=shapes.indexOf(shape),running=!quiet(),time=0,angle=0,drag=null,frame,last=0,progress=1
      const target=()=>shapes.map((_,i)=>Number(i===selected))
      let weights=target(),from=weights,elapsed=0,home=selected,alternate=false
      function choose(i){
        home=i;selected=i;elapsed=0;alternate=false
        from=weights;progress=quiet()||!running?1:0
      }
      const buttons=shapes.map((name,i)=>{
        const b=el("button",bar,name)
        b.onclick=()=>{
          if(i===home)return
          if(root.chooseShape){root.chooseShape(name);return}
          choose(i)
          sync()
        }
        return b
      })
      function paint(){
        const u=progress*progress*(3-2*progress)
        weights=target().map((x,i)=>from[i]+(x-from[i])*u)
        ctx.setTransform(1,0,0,1,540,540);ctx.clearRect(-540,-540,1080,1080)
        particleField(ctx,time,weights,tint,canvas.clientWidth<520?0:1,angle)
      }
      function tick(now){
        if(!canvas.isConnected||!running)return
        if(now-last>=1000/60-1){
          const dt=Math.min(75,now-last)/1000
          if(particles.morph&&!quiet()){
            elapsed+=dt
            if(elapsed>=particles.interval){
              elapsed-=particles.interval;alternate=!alternate
              from=weights;progress=0
              selected=alternate?shapes.indexOf(particles.morph):home
            }
          }
          last=now;time+=dt*(particles.speed??1);progress=Math.min(1,progress+dt/.82)
          paint()
        }
        frame=requestAnimationFrame(tick)
      }
      function sync(){
        cancelAnimationFrame(frame)
        buttons.forEach((b,i)=>b.setAttribute("aria-pressed",i===home))
        canvas.setAttribute("aria-label",shapes[home]+" particle field")
        toggle.textContent=running?"Pause":"Play"
        paint()
        if(running){last=performance.now();frame=requestAnimationFrame(tick)}
      }
      root.updateScene=part=>{
        if(!canvas.isConnected)return false
        tint=part.fields[1];particles.speed=part.speed;particles.follow=part.follow
        root.style.setProperty("--signal",({lime:"#bdfa76",ice:"#72e2ff",coral:"#ff6e52",gold:"#ffc95c"})[tint])
        const next=shapes.indexOf(part.fields[0])
        if(next!==home)choose(next)
        sync();return true
      }
      toggle.onclick=()=>{running=!running;sync()}
      canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX}
      canvas.onpointermove=e=>{
        if(drag===null&&particles.follow&&!quiet()&&running){
          const rect=canvas.getBoundingClientRect()
          angle=((e.clientX-rect.left)/rect.width-.5)*Math.PI*2
        }
        if(drag===null)return
        angle+=(e.clientX-drag)*.012;drag=e.clientX;paint()
      }
      canvas.onlostpointercapture=()=>{drag=null}
      root.onmotionchange=()=>{if(quiet()){running=false;progress=1;sync()}}
      sync();return
    }
    const timer=p.parts.find(x=>x.op==="timer")
    if(timer){
      root.className="paper timing"
      const [focus,rest,task]=timer.fields
      const panel=el("div",root,null,"instrument")
      const top=el("div",panel,null,"faceplate")
      el("b",top,p.title)
      const state=el("span",top,"Ready")
      const grid=el("div",panel,null,"timerGrid")
      const dial=el("canvas",grid)
      dial.width=dial.height=1040
      dial.setAttribute("aria-hidden","true")
      const ctx=dial.getContext("2d")
      const controls=el("div",grid,null,"clockControls")
      const modes=el("div",controls,null,"modes")
      const btn=(parent,name,fn)=>{
        const b=el("button",parent,name);b.type="button";b.onclick=fn;return b
      }
      let mode=0,remaining,deadline=null,frame,session=0,last=-1
      const tabs=["Focus","Break"].map((name,i)=>btn(modes,name,()=>{if(mode!==i)reset(i)}))
      const readout=el("div",controls,null,"readout")
      readout.setAttribute("role","timer")
      const input=el("input",controls)
      input.value=task;input.maxLength=42;input.setAttribute("aria-label","Focus task")
      input.placeholder="What are you working on?"
      const row=el("div",controls,null,"transport")
      const start=btn(row,"Start",()=>{
        if(deadline!==null){
          update()
          if(deadline===null)return
          deadline=null;cancelAnimationFrame(frame)
          state.textContent="Paused";start.textContent="Resume"
        }else{
          if(!remaining)reset(mode)
          deadline=Date.now()+remaining
          start.textContent="Pause";state.textContent=mode?"Resting":"Focusing";tick()
        }
      })
      btn(row,"Reset",()=>reset(mode))
      const summary=el("div",controls,null,"sessionCount")
      const log=el("div",controls,null,"sessionLog")
      log.setAttribute("aria-live","polite")
      function drawDial(seconds){
        const arc=Math.PI*2
        ctx.setTransform(1,0,0,1,520,520)
        ctx.clearRect(-520,-520,1040,1040)
        function circle(r,fill){
          ctx.beginPath();ctx.arc(0,0,r,0,arc);ctx.fillStyle=fill;ctx.fill()
        }
        const rim=ctx.createLinearGradient(0,-510,0,510)
        rim.addColorStop(0,"#a8a696");rim.addColorStop(1,"#fffef7")
        circle(514,rim);circle(507,"#ebe9de")
        ctx.textAlign="center";ctx.textBaseline="middle"
        for(let i=0;i<120;i++){
          const a=i*arc/120
          ctx.save();ctx.rotate(a)
          ctx.fillStyle="#24241e"
          const w=i%10===0?6:i%2===0?3:2
          ctx.fillRect(-w/2,-408,w,i%10===0?56:i%2===0?30:16)
          ctx.restore()
          if(i%10===0){
            ctx.font="bold 37px Arial"
            ctx.fillStyle="#24241e"
            ctx.fillText(String(i/2).padStart(2,"0"),Math.sin(a)*458,-Math.cos(a)*458)
          }
        }
        const angle=seconds/3600*arc
        ctx.fillStyle=mode?"#19806c":"#ff5024"
        ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,339,-Math.PI/2,angle-Math.PI/2);ctx.closePath();ctx.fill()
        ctx.save();ctx.rotate(angle)
        ctx.fillStyle="#22231f";ctx.fillRect(-5,-398,10,488);ctx.restore()
        circle(65,"#d0cfc2");circle(58,"#22231f");circle(12,"#f9f8ef")
      }
      function update(){
        if(deadline!==null)remaining=Math.max(0,deadline-Date.now())
        const seconds=Math.ceil(remaining/1000)
        if(last!==seconds){
          last=seconds
          readout.textContent=[Math.floor(seconds/60),seconds%60].map(v=>String(v).padStart(2,"0")).join(":")
          drawDial(seconds)
        }
        if(!remaining&&deadline!==null){
          deadline=null;state.textContent="Finished";start.textContent="Restart"
          if(mode===0){
            session++
            summary.textContent=session+" focus session"+(session===1?"":"s")+" completed"
            const entry=el("div",log,(input.value.trim()||"Focus")+" · "+focus+" min")
            log.prepend(entry)
          }
        }
      }
      function tick(){
        if(!panel.isConnected)return
        update()
        if(deadline!==null)frame=requestAnimationFrame(tick)
      }
      function reset(next){
        cancelAnimationFrame(frame);deadline=null;last=-1;mode=next
        remaining=Number(mode?rest:focus)*60000
        tabs.forEach((b,i)=>b.setAttribute("aria-pressed",mode===i))
        state.textContent="Ready";start.textContent="Start";input.hidden=!!mode
        update()
      }
      summary.textContent="0 focus sessions completed"
      reset(0);return
    }
    const works=p.parts.filter(x=>x.op==="sculpt")
    if(works.length){
      root.className="paper motif"
      const header=el("header",root)
      el("b",header,p.title)
      const btn=(parent,name,action)=>{
        const b=el("button",parent,name)
        b.type="button";b.onclick=action;return b
      }
      const info=btn(header,"About",()=>dialog.showModal())
      const dialog=el("dialog",root)
      dialog.setAttribute("aria-label","About "+p.title)
      el("h2",dialog,p.title);el("p",dialog,p.description||"Kinetic sculptures")
      el("p",dialog,"Select a sculpture or drag across the artwork to turn it. Use the motion control to play or pause.")
      btn(dialog,"Close",()=>dialog.close())
      const hero=el("div",root,null,"exhibit")
      const caption=el("div",hero,null,"caption")
      const label=el("small",caption,"Kinetic collection")
      const title=el("h1",caption),desc=el("p",caption)
      const canvas=el("canvas",hero)
      canvas.width=canvas.height=1280
      const c=canvas.getContext("2d")
      const foot=el("div",root,null,"works")
      let selected=0,time=0,frame,last=0,drag=null
      const reduced=matchMedia("(prefers-reduced-motion:reduce)").matches||document.body.classList.contains("quiet")
      let running=!reduced
      const tabs=works.map(({fields:[name,shape,color]},i)=>{
        const b=btn(foot,"",()=>select(i))
        const thumb=el("canvas",b);thumb.width=thumb.height=144
        const ctx=thumb.getContext("2d");ctx.translate(72,72);ctx.scale(.17,.17)
        sculpture(ctx,shape,color,0,76)
        el("span",b,name)
        return b
      })
      function paint(){
        const [name,shape,color]=works[selected].fields
        c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,1280,1280)
        c.translate(640,640);c.scale(1.43,1.43)
        sculpture(c,shape,color,time)
      }
      function tick(now){
        if(!running||!canvas.isConnected)return
        if(now-last>=32){
          time+=Math.min(now-last,65)*.00068;last=now;paint()
        }
        frame=requestAnimationFrame(tick)
      }
      function sync(){
        cancelAnimationFrame(frame)
        toggle.textContent=running?"Pause motion":"Play motion"
        toggle.classList.toggle("playing",running)
        if(running){last=performance.now();frame=requestAnimationFrame(tick)}
      }
      const toggle=btn(caption,"",()=>{running=!running;sync()})
      function select(i){
        selected=i;time=0
        const [name,shape,color,copy]=works[i].fields
        title.textContent=name;desc.textContent=copy
        canvas.setAttribute("aria-label",name+" in "+color)
        root.style.setProperty("--pigment",({vermilion:"#e23310",cobalt:"#324bea",jade:"#008059"})[color])
        tabs.forEach((b,j)=>b.setAttribute("aria-pressed",i===j))
        paint()
        if(!document.body.classList.contains("quiet")&&!matchMedia("(prefers-reduced-motion:reduce)").matches){
          for(const part of [canvas,title,desc]){
            part.getAnimations().forEach(a=>a.cancel())
            part.animate([{opacity:0,transform:part===canvas?"scale(.84) rotate(-10deg)":"translateY(18px)"},{opacity:1,transform:"none"}],{duration:600,easing:"cubic-bezier(.18,.78,.18,1)"})
          }
        }
      }
      canvas.onpointerdown=e=>{
        canvas.setPointerCapture(e.pointerId);drag=e.clientX;running=false;sync()
      }
      canvas.onpointermove=e=>{
        if(drag===null)return
        time+=(e.clientX-drag)*.014;drag=e.clientX;paint()
      }
      canvas.onlostpointercapture=()=>{drag=null}
      root.onmotionchange=()=>{running=false;sync()}
      select(0);sync();return
    }
    const weave=p.parts.find(x=>x.op==="weave")
    if(weave){
      root.className="paper loom"
      const [title,scheme,count,bend]=weave.fields
      const palettes={
        ember:["#ffcc66","#ff6941","#ff366f","#bd54ff","#594bff"],
        ocean:["#e5ff92","#31ffca","#16bfee","#5466ff","#9046ff"],
        citrus:["#fff9a1","#ffca34","#ff7730","#ff334f","#be235f"],
        iris:["#fffaff","#d7c1ff","#b895ff","#7567fb","#225aff"]
      }
      let colors=palettes[scheme],phase=0,playing=false
      const head=el("header",root)
      el("b",head,p.title)
      const button=(parent,label,fn)=>{
        const b=el("button",parent,label)
        b.type="button";b.onclick=fn;return b
      }
      button(head,"Export PNG",()=>{
        const popup=el("dialog",root)
        popup.setAttribute("aria-label","Save artwork")
        const snapshot=el("img",popup)
        snapshot.alt=title
        snapshot.src=canvas.toDataURL("image/png")
        const footer=el("div",popup,null,"meta")
        button(footer,"Close",()=>popup.close())
        const link=el("a",footer,"Save PNG")
        link.href=snapshot.src;link.download=title+".png"
        popup.onclose=()=>popup.remove()
        popup.showModal()
      })
      const grid=el("div",root,null,"bench")
      const panel=el("div",grid,null,"tools")
      el("small",panel,"LINE GENERATOR")
      el("h1",panel,title)
      const group=el("div",panel,null,"controls")
      const palette=el("div",group,null,"palette")
      el("strong",palette,"Palette")
      const current=el("span",palette,scheme)
      const swatches=el("div",group,null,"swatches")
      for(const [name,set] of Object.entries(palettes)){
        const b=button(swatches,"",()=>{
          current.textContent=name;colors=set
          for(const child of swatches.children)child.setAttribute("aria-pressed",child===b)
          paint()
        })
        b.style.background="linear-gradient(125deg,"+set.join(",")+")"
        b.setAttribute("aria-label",name);b.setAttribute("aria-pressed",name===scheme)
      }
      function slider(name,v,min,max){
        const row=el("label",group)
        el("strong",row,name)
        const val=el("span",row,v),bar=el("input",row)
        bar.type="range";bar.min=min;bar.max=max;bar.value=v;bar.setAttribute("aria-label",name)
        bar.oninput=()=>{val.textContent=bar.value;paint()}
        return bar
      }
      const lines=slider("Density",count,12,120),depth=slider("Amplitude",bend,0,100),twist=slider("Twist",36,0,100)
      const actions=el("div",panel,null,"actions")
      button(actions,"Shuffle",()=>{
        for(const bar of [lines,depth,twist]){
          bar.value=Math.round(+bar.min+Math.random()*(bar.max-bar.min));bar.oninput()
        }
        phase=Math.random()*6.28;paint()
      })
      button(actions,"Reset",()=>{
        playing=false;sync();phase=0
        for(const [bar,v] of [[lines,count],[depth,bend],[twist,36]]){bar.value=v;bar.oninput()}
        swatches.children[Object.keys(palettes).indexOf(scheme)].click()
      })
      const stage=el("div",grid,null,"print")
      const canvas=el("canvas",stage),ctx=canvas.getContext("2d")
      canvas.width=2400;canvas.height=1800;ctx.scale(2,2)
      canvas.setAttribute("aria-label",title+" line artwork")
      const meta=el("div",stage,null,"meta")
      const play=button(meta,"",()=>{
        playing=!playing;sync()
        cancelAnimationFrame(frame)
        if(playing){last=performance.now();frame=requestAnimationFrame(tick)}
      })
      el("span",meta,"2400 × 1800 px")
      function sync(){play.textContent=playing?"Ⅱ  Pause":"▶  Animate";play.setAttribute("aria-pressed",playing)}
      let frame,last
      function tick(now){
        if(!playing||!canvas.isConnected)return
        if(now-last>33){phase+=Math.min(now-last,80)*.00056;last=now;paint()}
        frame=requestAnimationFrame(tick)
      }
      function paint(){
        const N=+lines.value,A=+depth.value*3.4,T=+twist.value*.035
        ctx.fillStyle="#0d0c17";ctx.fillRect(0,0,1200,900)
        const g=ctx.createLinearGradient(0,100,1200,800)
        colors.forEach((c,i)=>g.addColorStop(i/4,c))
        ctx.strokeStyle=g
        ctx.globalCompositeOperation="lighter"
        for(let i=0;i<N;i++){
          const t=i/(N-1)
          ctx.lineWidth=1.65;ctx.globalAlpha=.9
          ctx.beginPath()
          for(let x=-5;x<=1205;x+=4){
            const u=x/1200
            const y=450+220*(t-.5)+A*Math.sin(6.8*u+phase+T*t*2.1-.35)+112*Math.sin(9*u-phase*.8-3.2*t+1.4)-100*Math.cos(2.6*u+3*t+phase)
            ctx.lineTo(x,y)
          }
          ctx.stroke()
        }
        ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over"
      }
      root.onmotionchange=()=>{playing=false;sync();cancelAnimationFrame(frame)}
      sync();paint();return
    }
    const fields=new Map()
    let doll,stage,score,field,buttons
    if(scene||pet){
      stage=el("div",root,null,"scene")
      const bg=el("canvas",stage)
      landscape(bg,scene?.v||"meadow",pet)
      bg.setAttribute("aria-label",scene?.v||"meadow")
      if(pet){
        doll=el("canvas",stage,null,"doll");sprite(doll,pet.v)
        doll.setAttribute("aria-label",pet.v)
      }
    }
    const box=el("div",root,null,"content")
    const count=()=>counts.get(p.title)||0
    const message=document.createElement("div")
    message.setAttribute("role","status")
    function act(x){
      if(x.action==="open"){
        if(root.tagName==="MAIN"&&location.hash!=="#"+encodeURIComponent(x.arg)){
          history.pushState(null,"","#"+encodeURIComponent(x.arg))
        }
        draw(pages.find(a=>a.title===x.arg))
        if(root.tagName==="MAIN")window.scrollTo(0,0)
        else if(root.parentElement)root.parentElement.scrollTop=0
        if(!document.body.classList.contains("quiet")&&!matchMedia("(prefers-reduced-motion:reduce)").matches)
          root.lastElementChild.animate([{opacity:0,transform:"translateX(10px)"},{opacity:1,transform:"none"}],{duration:215,easing:"ease-out"})
        notify(x.v,x.line);return
      }
      if(x.action==="show"){
        const sum=x.arg.match(/^(\w+)\s*([+*/-])\s*(\w+)$/)
        if(sum&&fields.has(sum[1])&&fields.has(sum[3])){
          const vals=[sum[1],sum[3]].map(k=>fields.get(k).value.trim())
          const [a,b]=vals.map(Number),op=sum[2]
          const result=op==="+"?a+b:op==="-"?a-b:op==="*"?a*b:a/b
          message.textContent=vals.includes("")||!Number.isFinite(a)||!Number.isFinite(b)?"Enter two numbers.":op==="/"&&!b?"Cannot divide by zero.":Number.isFinite(result)?String(result):"Result too large."
          notify(x.v,x.line);return
        }
        const value=field?.value||""
        if(value.length*x.arg.split("{input}").length>250000){message.textContent="Please use a shorter answer.";return}
        message.textContent=x.arg.replaceAll("{input}",()=>value)
      }
      else{
        counts.set(p.title,x.action==="reset"?0:count()+(x.action==="add"?1:-1)*Number(x.arg))
        score.textContent=count()
        if(doll&&!document.body.classList.contains("quiet")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
          doll.getAnimations().filter(a=>!a.animationName).forEach(a=>a.cancel())
          doll.animate([{transform:"translateY(0)"},{transform:"translateY(-16%)",offset:.4},{transform:"translateY(0)"}],{duration:370,easing:"ease-out"})
          const heart=el("b",stage,"♥","burst")
          heart.onanimationend=()=>heart.remove()
          setTimeout(()=>heart.remove(),1000)
        }
      }
      notify(x.v,x.line)
    }
    let mast,grid,lead,gallery
    for(const x of p.parts){
      if(x.op!=="card")grid=null
      if(!["button","link"].includes(x.op))buttons=null
      switch(x.op){
        case "surface":{
          const canvas=el("canvas",box,null,"terrain")
          canvas.width=900;canvas.height=560
          canvas.setAttribute("aria-label","Interactive "+x.v+" height field")
          const c=canvas.getContext("2d")
          const dial=el("input",box)
          dial.type="range";dial.min=-180;dial.max=180;dial.value=28
          dial.setAttribute("aria-label","Rotate surface")
          function paint(){
            const angle=Number(dial.value)*Math.PI/180
            const C=Math.cos(angle),S=Math.sin(angle),faces=[]
            function point(i,j){
              const u=i/10,v=j/10,r=Math.hypot(u,v)
              const z=x.v==="ripple"?Math.cos(4*r)/(1+0.48*r):x.v==="saddle"?(u*u-v*v)/9:Math.sin(u*2)*Math.cos(v*2)*.6
              const d=S*u+C*v
              return [450+(C*u-S*v)*95,270+d*43-z*104,d+z*.45,z]
            }
            for(let i=-26;i<26;i++)for(let j=-26;j<26;j++){
              const a=point(i,j),b=point(i+1,j),d=point(i,j+1),e=point(i+1,j+1)
              faces.push({vertices:[a,b,e,d],depth:a[2]+e[2],light:Math.max(25,Math.min(78,47+80*(a[3]-b[3])+38*(a[3]-d[3])+a[3]*20))})
            }
            c.fillStyle="#0d1722";c.fillRect(0,0,900,560)
            c.strokeStyle="#102438";c.lineWidth=.9
            for(const face of faces.sort((a,b)=>a.depth-b.depth)){
              c.beginPath()
              for(const [u,v] of face.vertices)c.lineTo(u,v)
              c.closePath()
              c.fillStyle="hsl("+(193-face.vertices[0][3]*65)+" 80% "+face.light+"%)"
              c.fill();c.stroke()
            }
          }
          dial.oninput=paint;paint()
          break
        }
        case "poster":{
          if(!gallery){
            const filters=el("div",box,null,"filters")
            gallery=el("div",box,null,"prints")
            const groups=new Set(p.parts.filter(a=>a.op==="poster").map(a=>a.fields[0]))
            for(const group of [null,...groups]){
              const b=el("button",filters,group??"All prints")
              b.setAttribute("aria-pressed",String(group===null))
              b.onclick=()=>{
                for(const other of filters.children)other.setAttribute("aria-pressed",String(other===b))
                for(const tile of gallery.children)tile.hidden=group!==null&&tile.dataset.group!==group
              }
            }
          }
          const [group,title,style,caption]=x.fields
          const tile=el("button",gallery)
          tile.dataset.group=group
          const canvas=el("canvas",tile)
          printArt(canvas,style)
          el("strong",tile,title+" ↗")
          el("small",tile,group)
          tile.onclick=()=>{
            const dialog=el("dialog",root,null,"printDialog")
            dialog.setAttribute("aria-label",title)
            const close=el("button",dialog,"Close ×")
            close.onclick=()=>dialog.close()
            dialog.onclose=()=>{dialog.remove();tile.focus()}
            printArt(el("canvas",dialog),style)
            el("h2",dialog,title);el("p",dialog,caption)
            const save=el("a",dialog,"Download PNG")
            save.download=style+".png";save.href=canvas.toDataURL()
            dialog.showModal()
          }
          break
        }
        case "brand":case "nav":{
          mast??=el("div",box,null,"mast")
          if(x.op==="brand")el("strong",mast,x.v)
          else{
            const b=el(x.action==="visit"?"a":"button",mast,x.v)
            if(x.action==="visit"){b.href=x.arg;b.target="_blank";b.rel="noopener noreferrer"}
            else b.onclick=()=>act(x)
          }
          break
        }
        case "hero":case "card":{
          const hero=x.op==="hero"
          if(!hero)grid??=el("div",box,null,"tiles")
          const parent=hero?(lead=el("div",box,null,"lead")):grid
          const item=el("article",parent)
          el("small",item,x.fields[0])
          el(hero?"h1":"h3",item,x.fields[1])
          el("p",item,x.fields[2])
          break
        }
        case "shader":{
          const canvas=el("canvas",lead||box,null,"spectrum")
          canvas.setAttribute("aria-label",x.v+" interactive light field")
          lightField(canvas,x.v,root)
          lead=null;break
        }
        case "art":{
          const picture=el("div",lead||box,null,"print "+x.v)
          picture.setAttribute("aria-hidden","true")
          for(let i=0;i<6;i++)el("i",picture)
          lead=null;break
        }
        case "section":el("h2",box,x.v);break
        case "faq":{
          const details=el("details",box)
          el("summary",details,x.fields[0]);el("p",details,x.fields[1]);break
        }
        case "footer":el("div",box,x.v,"colophon");break
        case "ask":{
          const label=el("label",box,x.v,"numberField"),f=el("input",label)
          f.inputMode="decimal";f.maxLength=64;fields.set(x.key,f);break
        }
        case "image":{
          const img=el("img",lead||box);lead=null;img.alt=x.alt;img.loading="lazy";img.style.maxWidth="100%"
          if(x.src)img.src=x.src
          else if(root.tagName==="MAIN")img.src=x.v
          else img.alt="Place "+x.v+" beside the exported HTML."
          break
        }
        case "cube":{
          const stage=el("div",box,null,"orbit"),cube=el("div",stage,null,"solid "+x.v)
          for(let i=0;i<6;i++)el("i",cube)
          break
        }
        case "game":{
          if(x.goal){
            const field=el("canvas",box,null,"volley")
            const label=el("strong",box);label.setAttribute("aria-live","polite")
            const play=el("button",el("div",box,null,"actions"),"Play")
            volley(field,play,label,x.goal)
            break
          }
          const board=el("div",box,null,"arena"),hit=el("button",board,"✦"),label=el("strong",box,"0 / 10")
          let points=0
          hit.setAttribute("aria-label","Catch comet")
          hit.onclick=()=>{
            if(points===10){points=0;hit.textContent="✦";hit.setAttribute("aria-label","Catch comet")}
            else if(++points===10){hit.textContent="↻";hit.setAttribute("aria-label","Play again")}
            hit.style.left=Math.random()*75+"%";hit.style.top=Math.random()*68+"%"
            label.textContent=points===10?"You won! Tap ↻ to restart.":points+" / 10"
          }
          break
        }
        case "title":el("h1",box,x.v);break
        case "text":el("p",box,x.v);break
        case "note":el("small",box,x.v);break
        case "list":{
          const ul=el("ul",box)
          for(const item of x.v.split(","))el("li",ul,item.trim())
          break
        }
        case "tasks":{
          const form=el("form",box,null,"todo"),task=el("input",form)
          task.placeholder=x.v;task.maxLength=140;task.required=true;task.setAttribute("aria-label",x.v)
          el("button",form,"Add")
          const rows=el("div",box),items=lists.get(p.title)||[]
          lists.set(p.title,items)
          function entry(item){
            const row=el("div",rows,null,"task"),label=el("label",row)
            const checkbox=el("input",label)
            checkbox.type="checkbox";checkbox.checked=item.done
            checkbox.onchange=()=>{item.done=checkbox.checked;notify(item.done?"Done":"Reopened",x.line)}
            el("span",label,item.text)
            const remove=el("button",row,"×")
            remove.setAttribute("aria-label","Remove "+item.text)
            remove.onclick=()=>{items.splice(items.indexOf(item),1);row.remove();task.focus()}
          }
          items.forEach(entry)
          form.onsubmit=e=>{
            e.preventDefault()
            if(!task.value.trim())return
            const item={text:task.value.trim(),done:false}
            items.push(item);entry(item);task.value="";task.focus();notify("Task added",x.line)
          }
          break
        }
        case "input":
          field=el("input",box);field.maxLength=4096;field.placeholder=x.v;field.setAttribute("aria-label",x.v);break
        case "score":{
          const line=el("div",stage||box,null,"counter")
          el("span",line,"♥");el("span",line,x.v);score=el("strong",line,count())
          score.setAttribute("aria-live","polite");break
        }
        case "button":case "link":{
          buttons??=el("div",box,null,"actions")
          const b=el(x.action==="visit"?"a":"button",buttons,x.v)
          if(x.action==="visit"){b.href=x.arg;b.target="_blank";b.rel="noopener noreferrer"}
          else b.onclick=()=>act(x)
          break
        }
      }
    }
    const quiet=()=>matchMedia("(prefers-reduced-motion:reduce)").matches||document.body.classList.contains("quiet")
    if(p.magnetic)for(const button of box.querySelectorAll("button,a")){
      button.onpointermove=e=>{
        if(quiet()||e.pointerType!=="mouse")return
        const r=button.getBoundingClientRect()
        button.style.translate=(e.clientX-r.left-r.width/2)*.13+"px "+(e.clientY-r.top-r.height/2)*.22+"px"
      }
      button.onpointerleave=()=>button.style.translate=""
    }
    if(p.letters&&!quiet())for(const h of box.querySelectorAll("h1")){
      const label=h.textContent
      if(label.length>150||!Intl.Segmenter)continue
      h.setAttribute("aria-label",label);h.textContent=""
      const segmenter=new Intl.Segmenter(undefined,{granularity:"grapheme"})
      let i=0
      for(const word of label.split(/(\s+)/)){
        if(!word.trim()){h.append(word);continue}
        const group=el("span",h,null,"word")
        group.setAttribute("aria-hidden","true")
        for(const {segment} of segmenter.segment(word)){
          const letter=el("span",group,segment)
          letter.animate([{opacity:0,transform:"translateY(.62em) rotate(7deg)"},{opacity:1,transform:"none"}],{duration:p.duration??650,delay:Math.min(i++,55)*28,easing:"cubic-bezier(.2,.8,.2,1)",fill:"backwards"})
        }
      }
    }
    if(p.scroll&&!quiet()&&typeof IntersectionObserver!=="undefined"){
      root.revealObserver=new IntersectionObserver(entries=>{
        for(const e of entries)if(e.isIntersecting){
          root.revealObserver.unobserve(e.target)
          if(!quiet())e.target.animate([{opacity:0,translate:"0 38px"},{opacity:1,translate:"0 0"}],{duration:p.duration??700,easing:"ease-out"})
        }
      })
      for(const target of box.querySelectorAll("article,h2,details,.colophon"))root.revealObserver.observe(target)
    }
    if(p.motion&&p.motion!=="none"&&!matchMedia("(prefers-reduced-motion:reduce)").matches&&!document.body.classList.contains("quiet")){
      const from={rise:{transform:"translateY(18px)"},slide:{transform:"translateX(-25px)"},zoom:{transform:"scale(.8)"},spring:{transform:"translateY(34px) scale(.91)"},reveal:{clipPath:"inset(0 100% 0 0)"},fade:{},flip:{transform:"perspective(700px) rotateX(-70deg) translateY(22px)"},sweep:{transform:"translateX(-35px) skewX(-9deg)",clipPath:"inset(0 100% 0 0)"},bounce:{transform:"translateY(-34px)"}}
      const frames=[{opacity:0,...from[p.motion]}]
      if(p.motion==="bounce")frames.push({opacity:1,transform:"translateY(5px)",offset:.55},{transform:"translateY(-4px)",offset:.78})
      frames.push({opacity:1,transform:"none",...(from[p.motion].clipPath?{clipPath:"inset(0 -100%)"}:{})})
      Array.from(box.children).forEach((child,i)=>child.animate(frames,{
        duration:p.duration??(p.motion==="spring"?750:550),delay:Math.min(i,8)*(p.stagger??65),fill:"backwards",
        easing:p.motion==="spring"?"cubic-bezier(.18,1.52,.32,1)":"cubic-bezier(.2,.8,.2,1)"}))
    }
    box.append(message)
    if(!p.parts.length)el("h1",box,p.title)
    root.scrollTop=0
  }
  if(root.tagName==="MAIN"){
    const navigate=()=>draw(pages.find(p=>"#"+encodeURIComponent(p.title)===location.hash)||pages[0])
    window.addEventListener("popstate",navigate)
    navigate()
  }else draw(pages[0])
}
function web(source,css,photos){
  const pages=studio(source,photos)
  if(!pages)throw Error("Start with app or site to make a web page.")
  const used=pages.flatMap(p=>p.parts).reduce((n,x)=>n+(x.src?.length||0),0)
  if(used>24000000)throw Error("Embedded images exceed 24 MB. Use fewer or smaller images.")
  const data=JSON.stringify(pages).replace(/</g,"\\u003c")
  const title=pages[0].title.replaceAll("&","&amp;").replaceAll("<","&lt;")
  const escape=value=>value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
  const initial=pages[0].parts.map(part=>{
    const fields=part.fields?.map(escape)
    if(part.op==="hero")return "<small>"+fields[0]+"</small><h1>"+fields[1]+"</h1><p>"+fields[2]+"</p>"
    if(part.op==="faq")return "<details><summary>"+fields[0]+"</summary>"+fields[1]+"</details>"
    if(fields)return "<h2>"+fields[1]+"</h2><p>"+fields.at(-1)+"</p>"
    if(part.op==="title")return "<h1>"+escape(part.v)+"</h1>"
    return ["text","section","note","brand","footer"].includes(part.op)?"<p>"+escape(part.v)+"</p>":""
  }).join("")
  const description=(pages[0].description||pages[0].parts.find(x=>x.op==="hero")?.fields[2]||pages[0].title).replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;")
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="'+description+'"><meta property="og:description" content="'+description+'"><title>'+title+'</title><style>'+css+'body{width:100%;grid-template-columns:100%;margin:0;background:#20221f;display:grid;place-items:center;min-height:100svh}</style><main><article style="max-width:68ch;margin:auto;padding:2rem;color:white;font:18px/1.6 system-ui">'+initial+'</article></main><script>'+[landscape,sprite,sculpture,particleField,lightField,volleyStep,volley,render].join("\n")+'\nrender('+data+',document.querySelector("main"))<'+'/script></html>'
}
if(typeof module!=="undefined")module.exports={volleyStep,particleField,sculpture,studio,web,landscape,sprite}
