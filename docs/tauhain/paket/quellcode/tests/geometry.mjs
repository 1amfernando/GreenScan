import test from 'node:test'
import assert from 'node:assert/strict'
import {bed} from '../src/beds.js'
import {crops} from '../src/rules.js'
test('Alle Arten und Wachstumsstadien liefern vollständige Dreiecke',()=>{
 for(const id of Object.keys(crops))for(let stage=0;stage<4;stage++){
 const {geometry:g}=bed(stage,id,stage,true)
 assert.ok(g.length>0 && g.length%18===0 && g.every(Number.isFinite),id+' '+stage)
 }
})
