import {build} from 'esbuild'
const test=await build({entryPoints:['tests/game.ts'],write:false,platform:'node',bundle:true,format:'esm'})
await import('data:text/javascript;base64,'+Buffer.from(test.outputFiles[0].contents).toString('base64')).catch(e=>{console.error(e.message);process.exitCode=1})
