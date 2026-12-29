import assert from 'node:assert/strict'
import { run } from '../tools/analyze.mjs'

const report = run({actual: [2, 4, 6], predicted: [3, 4, 5], baseline: [2, 2, 2]})
assert.ok(report.rmseImprovement > 0)
assert.equal(report.worst.index, 0)
assert.equal(report.metrics.mae.toFixed(2), '0.67')
console.log('MAE ' + report.metrics.mae.toFixed(2) + ', worst row ' + report.worst.index)
