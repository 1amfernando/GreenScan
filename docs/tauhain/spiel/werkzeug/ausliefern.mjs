// Baut den Stand in den Auslieferungsordner der App. /assets/* ist ein Jahr «immutable»:
// nach der ersten Auslieferung bekommt jede Änderung eine neue Ordnernummer (hier, in index.html und sw.js).
import {mkdir,copyFile} from 'node:fs/promises'
export const ORDNER='assets/tauhain/1/'
const ziel=new URL('../../../../'+ORDNER,import.meta.url)
await mkdir(ziel,{recursive:true})
await copyFile(new URL('../dist/index.html',import.meta.url),new URL('index.html',ziel))
