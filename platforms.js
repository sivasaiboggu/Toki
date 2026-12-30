"use strict"
const path=require("node:path"),fs=require("node:fs"),crypto=require("node:crypto")
const {studio,landscape,sprite}=require("./studio")
const {command}=require("./native")
const runtime=path.join(__dirname,"runtime")
function art(scene,pet){
  const rgb=Buffer.alloc(180*114*3)
  function canvas(scale,ox,oy){
    return {getContext:()=>({fillRect(x,y,w,h){
      const color=this.fillStyle==="white"?0xffffff:parseInt(this.fillStyle.slice(1),16)
      for(let i=Math.max(0,y*scale+oy);i<Math.min(114,(y+h)*scale+oy);i++)
        for(let j=Math.max(0,x*scale+ox);j<Math.min(180,(x+w)*scale+ox);j++)
          rgb.writeUIntBE(color,(i*180+j)*3,3)
    }})}
  }
  landscape(canvas(1,0,0),scene||"meadow",pet)
  if(pet)sprite(canvas(2,56,40),pet)
  return rgb
}
function model(source){
  const pages=studio(source)
  if(!pages)throw Error("Start with app or site to build a graphical application.")
  for(const p of pages){
    if(p.layout||p.parts.some(x=>["shader","timer","particles","sculpt","weave","surface","poster","brand","hero","card","nav","section","art","footer","faq","ask","image","game","cube"].includes(x.op)))throw Error("Website layouts, named fields, images, games and cubes require web export.")
    const value=k=>p.parts.find(x=>x.op===k)?.v
    if(value("scene")||value("pet"))p.art=art(value("scene"),value("pet")).toString("base64")
  }
  return pages
}
function java(module,args,opts){return command("java",["-m",module,...args],opts)}
function android(source,dir,out,release=false){
  const {TOKI_KEYSTORE:ks,TOKI_ALIAS:alias,TOKI_STORE_PASS:pass,TOKI_APP_ID:appId,TOKI_VERSION_CODE:version}=process.env
  if(release&&(!ks||!alias||!pass||!appId||!version||!/^([a-z][a-z0-9_]*\.)+[a-z][a-z0-9_]*$/.test(appId)||!/^[1-9]\d*$/.test(version)||Number(version)>2100000000))
    throw Error("Release requires TOKI_KEYSTORE, TOKI_ALIAS, TOKI_STORE_PASS, TOKI_APP_ID and TOKI_VERSION_CODE.")
  const pages=model(source)
  const home=process.env.ANDROID_HOME||process.env.ANDROID_SDK_ROOT
  if(!home)throw Error("Set ANDROID_HOME to the Android SDK directory. See docs/guide.md.")
  const tools=path.join(home,"build-tools","35.0.0"),platform=path.join(home,"platforms/android-35/android.jar")
  const label=pages[0].title.replace(/[^a-zA-Z0-9 ._-]/g,"").trim().slice(0,50)||"Toki"
  const id=release?appId:"dev.toki.p"+crypto.createHash("sha256").update(pages[0].title).digest("hex").slice(0,16)
  const cwd={cwd:dir}
  for(const sub of ["assets","classes","dex"])fs.mkdirSync(path.join(dir,sub))
  fs.writeFileSync(path.join(dir,"assets/pages.json"),JSON.stringify(pages))
  fs.writeFileSync(path.join(dir,"AndroidManifest.xml"),
    '<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="'+id+'" android:versionCode="'+(release?version:1)+'" android:versionName="1.0"><uses-sdk android:minSdkVersion="26" android:targetSdkVersion="35"/>'+
    '<application android:allowBackup="false" android:label="'+label+'" android:theme="@android:style/Theme.Material.Light.NoActionBar"><activity android:name="dev.toki.generated.MainActivity" android:exported="true" android:windowSoftInputMode="adjustResize"><intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter></activity></application></manifest>')
  const tool=(name,args)=>command(path.join(tools,name+(process.platform==="win32"?".exe":"")),args,cwd)
  tool("aapt2",["link","-I",platform,"--manifest","AndroidManifest.xml","-A","assets","-o","base.apk"])
  java("jdk.compiler/com.sun.tools.javac.Main",["-encoding","UTF-8","-source","8","-target","8","-classpath",platform,"-d","classes",path.join(runtime,"MainActivity.java")],cwd)
  const jar=args=>java("jdk.jartool/sun.tools.jar.Main",args,cwd)
  jar(["cf","program.jar","-C","classes","."])
  command("java",["-cp",path.join(tools,"lib/d8.jar"),"com.android.tools.r8.D8","--lib",platform,"--min-api","26","--output","dex","program.jar"],cwd)
  jar(["uf","base.apk","-C","dex","classes.dex"])
  tool("zipalign",["-f","4","base.apk","aligned.apk"])
  // Isolated, throwaway test identity. No production key is read or exported.
  const env={...process.env,TOKI_TMP_PASS:crypto.randomBytes(24).toString("hex")}
  if(!release)command("keytool",["-genkeypair","-alias","demo","-keystore","demo.p12","-storepass:env","TOKI_TMP_PASS","-dname","CN=Toki Local Test","-keyalg","RSA","-keysize","2048","-validity","365"],{...cwd,env})
  const sign=args=>command("java",["-jar",path.join(tools,"lib/apksigner.jar"),...args],{...cwd,env})
  if(release)sign(["sign","--ks",path.resolve(ks),"--ks-key-alias",alias,"--ks-pass","env:TOKI_STORE_PASS","--out",out,"aligned.apk"])
  else sign(["sign","--ks","demo.p12","--ks-pass","env:TOKI_TMP_PASS","--out",out,"aligned.apk"])
  sign(["verify","--verbose",out])
}
module.exports={model,android}
function desktop(source,out){
  const pages=model(source),root=process.env.FLTK_ROOT
  const quote=s=>'"'+Array.from(Buffer.from(s||""),v=>"\\"+v.toString(8).padStart(3,"0")).join("")+'"'
  const art=pages.map((p,i)=>p.art?"static const unsigned char img"+i+"[]={"+Buffer.from(p.art,"base64").join(",")+"};":"").join("\n")
  const rows=pages.map((p,i)=>{
    const data=p.parts.map(x=>"{"+[x.op,x.v,x.action,x.arg].map(quote).join(",")+"}")
    return "{"+quote(p.title)+","+quote(p.theme)+","+(p.art?"img"+i:"nullptr")+",{"+data.join(",")+"}}"
  })
  const input='#include "desktop.hpp"\n'+art+'\nstd::vector<Page> pages(){return {'+rows.join(",")+'};}'
  const compiler=process.env.CXX||"c++",win=process.platform==="win32"||compiler.includes("mingw")
  const flags=root?["-I",root,"-I",path.join(root,"include"),"-L",path.join(root,"lib"),"-lfltk"]:
    command("fltk-config",["--cxxflags","--ldflags"]).trim().split(/\s+/)
  const extra=win?["-mwindows","-static","-lgdi32","-lole32","-luuid","-lcomctl32","-lws2_32","-lcomdlg32","-lshell32","-ladvapi32","-luser32","-limm32"]:[]
  command(compiler,["-std=c++17","-O2","-I",runtime,"-x","c++","-","-x","none",...flags,...extra,"-o",out],{input})
}
module.exports.desktop=desktop
