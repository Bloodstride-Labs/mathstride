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

const weighted=run({...input,weights:[0,1,0]})
assert.equal(weighted.metrics.mae,0)
assert.equal(weighted.worst.index,1)
assert.equal(weighted.baseline.mae,2)
assert.throws(()=>run({...input,weights:[0,0,0]}))
const plan={series:[1,3,5,7,9,11,13,15],initial:4,horizon:2}
const {folds}=run(plan)
assert.deepEqual(folds.map(f=>f.test),[[4,6],[6,8]])
assert.deepEqual(folds[1].prediction,[13,15])
assert.equal(folds[0].metrics.mae,0)
assert.equal(folds[0].baseline.mae,3)
const changed=run({...plan,series:[1,3,5,7,9,11,13,300]}).folds
assert.deepEqual(changed[0],folds[0])
assert.deepEqual(changed[1].prediction,folds[1].prediction)
assert.equal(run({...plan,horizon:3}).unusedTail,1)
assert.throws(()=>run({...plan,horizon:0}))
assert.throws(()=>run({...plan,weights:[1]}))

// Keep the README example executable from a fresh checkout.
await import('../examples/first-run.mjs')
