import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {execute} from '../web/workbench/operation.mjs'
import {config} from '../web/workbench/config.mjs'
const sample=Object.fromEntries(config.fields.map(f=>[f.id,f.value]))
const check=(values={})=>execute({...sample,sample:true,...values},url=>readFile(url))
const result=await check()
assert.ok(result.report!==undefined||result.file)

assert.equal(result.stats.Folds,4)
assert.deepEqual(result.report.folds[0].prediction,[18,20])
assert.equal(result.rows[0].rmse,0)
await assert.rejects(check({series:'1,,2'}))
await assert.rejects(check({horizon:500}))

console.log('Mathstride workbench checks passed')

assert.deepEqual(result.report.rolling[1],{count:2,mean:11,variance:1})
assert.equal(result.report.window,3)
assert.ok(result.report.robust.mad>0)
