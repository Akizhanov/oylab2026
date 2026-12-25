import {build} from 'esbuild'
import {copyFileSync} from 'node:fs'
await build({entryPoints:['cloud/page.tsx'],bundle:true,jsx:'automatic',minify:true,format:'esm',outfile:'cloud/web/app.js'})
copyFileSync('app/globals.css','cloud/web/app.css')
