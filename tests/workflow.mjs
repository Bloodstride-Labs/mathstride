import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {run} from '../tools/analyze.mjs'
const raw=await readFile(new URL('../examples/input.json',import.meta.url))
const input=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(raw))

const result=run(input)
assert.ok(Math.abs(result.metrics.rmse-Math.sqrt(2/3))<1e-12)
assert.equal(result.worst.index,0)
assert.ok(result.rmseImprovement>0)
assert.throws(()=>run({...input,predicted:[1]}))
assert.throws(()=>run({...input,baseline:[1,null,2]}))

console.log('mathstride workflow checks passed')
