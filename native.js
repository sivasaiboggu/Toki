"use strict"
const fs=require("node:fs"),path=require("node:path")
const {spawnSync}=require("node:child_process")
const {compile,kernel,emitC}=require("./toki")
function command(name,args,opts={}){
  const r=spawnSync(name,args,{encoding:"utf8",maxBuffer:8388608,...opts})
  if(r.status!==0)throw r.error||Error((r.stderr||r.stdout||"Build failed").slice(0,3000))
  return r.stdout
}
function native(source,out,llvm=false){
  const ir=kernel(source)
  if(ir&&!llvm)return command(process.env.CC||"cc",["-O3","-x","c","-","-o",out],{input:emitC(ir)})
  const code=compile(source,"cpp")
  const cpp='#include "script.hpp"\nint main(){using namespace toki;try{\n'+code+
    '\nstd::cout<<output;return 0;}catch(const std::exception& e){std::cerr<<e.what()<<"\\n";return 1;}}\n'
  command(llvm?(process.env.CLANGXX||"clang++"):(process.env.CXX||"c++"),["-std=c++17",...(llvm?["-O3","-S","-emit-llvm"]:["-O2"]),"-I",path.join(__dirname,"runtime"),"-x","c++","-","-o",out],{input:cpp})
}
module.exports={native,command}
