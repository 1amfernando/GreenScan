import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {build} from 'esbuild'
let js=(await build({entryPoints:['src/main.js'],bundle:true,write:false,minify:true,target:'es2020'})).outputFiles[0].text
let css=(await readFile('src/ui.css','utf8')).replace('FONTFILE',(await readFile('node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2')).toString('base64'))
let credits=await Promise.all(['three','lucide','@fontsource-variable/nunito'].map(async k=>k+'\n'+await readFile('node_modules/'+k+'/LICENSE','utf8')))
await mkdir('dist',{recursive:true})
await writeFile('dist/index.html',`<!doctype html><html lang="de-CH"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#194732"><title>Tauhain · GreenScan</title><style>${css}</style></head><body><main id="game"><div id="scene"><canvas id="garden"></canvas><canvas id="life"></canvas></div><div id="pins"></div><div id="hud"></div><div id="tip" hidden></div><div id="veil" hidden></div><section id="sheet" role="dialog" aria-modal="true" hidden></section><div id="notice" role="status" hidden></div><input type="file" id="file" accept=".json" hidden><div id="loading">Tauhain</div></main><script>${js.replace(/<\/script/gi,'<\\/script')}</script></body></html><!--${credits.join('\n').replaceAll('--','–')}-->`)
