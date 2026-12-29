import assert from 'node:assert/strict'
import {load} from '@bloodstride-labs/mathstride'
const api=await load()
assert.equal(api.median(Float64Array.of(4,2)),3)
import {run} from '@bloodstride-labs/mathstride/workflow'
assert.equal(typeof run,'function')

const model=api.fitScaler(Float64Array.of(2,4),1)
assert.equal(api.transform(Float64Array.of(5),model)[0],2)
assert.throws(()=>api.fitScaler(Float64Array.of(1),2))

assert.equal(api.covariance(2).push(Float64Array.of(1,4,3,2)).summary().covariance[1],-2)
