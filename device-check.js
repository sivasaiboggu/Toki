"use strict"
// Compare a previously installed APK with the signed release, then check startup.
// This tool never installs, replaces or uninstalls an application.
const fs=require("node:fs"),path=require("node:path")
const {execFileSync}=require("node:child_process")
const {createHash}=require("node:crypto")
function verify(apk,serial,env=process.env,exec=execFileSync){
  const home=env.ANDROID_HOME||env.ANDROID_SDK_ROOT
  const id=env.TOKI_APP_ID,pin=env.TOKI_CERT_SHA256?.replaceAll(":","").toLowerCase()
  if(!home||!serial||!apk||!/^([a-z][a-z0-9_]*\.)+[a-z][a-z0-9_]*$/.test(id||"")||!/^[a-f0-9]{64}$/.test(pin||""))
    throw Error("Set ANDROID_HOME, TOKI_APP_ID and TOKI_CERT_SHA256, then pass an APK path and device serial.")
  const call=(cmd,args)=>exec(cmd,args,{encoding:"utf8",timeout:30000}).trim()
  const adb=(...args)=>call(path.join(home,"platform-tools","adb"+(process.platform==="win32"?".exe":"")),["-s",serial,...args])
  const result=call("java",["-jar",path.join(home,"build-tools","35.0.0","lib","apksigner.jar"),"verify","--print-certs",path.resolve(apk)])
  if(!result.split(/\r?\n/).some(row=>row.toLowerCase()==="signer #1 certificate sha-256 digest: "+pin))throw Error("Unexpected APK signing certificate.")
  if(adb("get-state")!=="device"||serial.startsWith("emulator-")||adb("shell","getprop","ro.kernel.qemu")==="1")throw Error("Choose an attached physical device.")
  const installed=adb("shell","pm","path",id)
  if(!/^package:\/[A-Za-z0-9_+=~.\/-]+\.apk$/.test(installed))throw Error("Expected a single installed APK.")
  const sha256=createHash("sha256").update(fs.readFileSync(apk)).digest("hex")
  if(adb("shell","sha256sum",installed.slice(8)).split(/\s+/)[0]!==sha256)throw Error("Installed APK differs from the release.")
  const start=adb("shell","am","start","-W","-n",id+"/dev.toki.generated.MainActivity")
  const pid=adb("shell","pidof",id)
  if(!/^Status: ok\s*$/m.test(start)||!/^\d+$/.test(pid))throw Error("Startup check failed.")
  adb("shell","sleep","3")
  if(adb("shell","pidof",id)!==pid)throw Error("App exited or restarted during startup.")
  const activity=id+"/dev.toki.generated.MainActivity"
  const foreground=adb("shell","dumpsys","activity","activities").split(/\r?\n/)
  if(!foreground.some(line=>/ResumedActivity|topResumedActivity/.test(line)&&line.trim().split(/\s+/).includes(activity)))
    throw Error("Could not verify that the app is in the foreground.")
  return {id,activity,observedSeconds:3,model:adb("shell","getprop","ro.product.model"),sha256,certificate:pin,startup:"passed"}
}
module.exports=verify
if(require.main===module)console.log(JSON.stringify(verify(...process.argv.slice(2,4)),null,2))
