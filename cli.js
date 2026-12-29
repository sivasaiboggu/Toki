#!/usr/bin/env node
const {run}=require("./toki")
try{
 if(!process.argv[2])throw Error("Usage: node cli.js main.toki")
 process.stdout.write(run(require("node:fs").readFileSync(process.argv[2],"utf8")))
}catch(e){console.error(e.message);process.exitCode=1}
