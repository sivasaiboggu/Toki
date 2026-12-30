"use strict"
const fs=require("node:fs"),path=require("node:path")
const {createHash}=require("node:crypto")
const {studio,web}=require("./studio")

// Each export gets its own directory. Never replace an existing application.
module.exports=function portable(target,source,dir){
  const pages=studio(source)
  if(!pages)throw Error("Choose a Toki web page.")
  if(pages.some(p=>p.parts.some(part=>part.op==="image")))throw Error("Portable builds require self-contained artwork. Remove local image references.")
  const title=pages[0].title
  const html=web(source,fs.readFileSync(path.join(__dirname,"paper.css"),"utf8"))
  fs.mkdirSync(dir)
  const save=(file,data)=>fs.writeFileSync(path.join(dir,file),data,{flag:"wx"})
  if(target==="pwa"){
    const cache=createHash("sha256").update(html).digest("hex").slice(0,20)
    save("index.html",html.replace("<title>",'<link rel="manifest" href="./manifest.webmanifest"><title>')+
      '<script>if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js")</script>')
    save("icon.svg",'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="#151715" d="M0 0h100v100H0z"/><path fill="#bdfa76" fill-rule="evenodd" d="M20 24h10v9h40v-9h10v17h6v31H14V41h6zm12 22v14h9V46zm27 0v14h9V46z"/></svg>')
    save("manifest.webmanifest",JSON.stringify({name:title,short_name:title.slice(0,24),start_url:"./",scope:"./",display:"standalone",theme_color:"#151715",background_color:"#151715",icons:[{src:"./icon.svg",type:"image/svg+xml",sizes:"any"}]},null,2))
    save("sw.js",`const prefix="toki:"+self.registration.scope+"#",key=prefix+"${cache}"
const files=["./","./index.html","./icon.svg","./manifest.webmanifest"].map(f=>new URL(f,self.registration.scope).href)
self.addEventListener("install",e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files))))
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k))))))
self.addEventListener("fetch",e=>{
  if(e.request.method==="GET"&&files.includes(e.request.url))
    e.respondWith(caches.open(key).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))
})`)
    return
  }
  const id=process.env.TOKI_APP_ID||"dev.toki.p"+createHash("sha256").update(title).digest("hex").slice(0,16)
  if(!/^(?:[a-zA-Z][a-zA-Z0-9-]*\.)+[a-zA-Z][a-zA-Z0-9-]*$/.test(id))throw Error("Use a reverse-DNS TOKI_APP_ID.")
  save("index.html",html)
  save("project.yml",`name: TokiApp
options:
  deploymentTarget:
    iOS: "16.0"
    macOS: "13.0"
targets:
  TokiApp:
    type: application
    platform: ${target==="ios"?"iOS":"macOS"}
    sources:
      - App.swift
      - path: index.html
        buildPhase: resources
    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: ${id}
        GENERATE_INFOPLIST_FILE: YES
        MARKETING_VERSION: "1.0"
        CURRENT_PROJECT_VERSION: 1
        SWIFT_VERSION: "5.0"
`)
  save("App.swift",`import SwiftUI
import WebKit

@main struct TokiApp: App {
    var body: some Scene { WindowGroup { Page() } }
}

func webPage() -> WKWebView {
    let view = WKWebView()
    if let file = Bundle.main.url(forResource: "index", withExtension: "html") {
        view.loadFileURL(file, allowingReadAccessTo: file)
    }
    return view
}

#if os(iOS)
struct Page: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView { webPage() }
    func updateUIView(_ view: WKWebView, context: Context) {}
}
#else
struct Page: NSViewRepresentable {
    func makeNSView(context: Context) -> WKWebView { webPage() }
    func updateNSView(_ view: WKWebView, context: Context) {}
}
#endif
`)
}
