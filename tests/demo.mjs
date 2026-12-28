import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const fields = {
  input:{value:'1, 2, 3, 4, 5'}, predictor:{value:''}, divisor:{value:'0'},
  run:{}, reset:{}, status:{}, preview:{replaceChildren(){this.textContent=''}}
}
globalThis.document={getElementById:id=>fields[id]}
globalThis.fetch=async url=>new Response(await readFile(url))
await import('../web/demo.mjs')
const {input,predictor,divisor,status,preview,run,reset}=fields
input.value='5,9,13'
predictor.value='2,4,6'
run.onclick()
assert.match(preview.textContent,/slope +2\nintercept +1/)
assert.match(preview.textContent,/correlation +1/)
divisor.value='1'
divisor.onchange()
assert.match(preview.textContent,/covariance +8/)
predictor.value='2,2,2'
run.onclick()
assert.match(status.textContent,/constant x/)
assert.doesNotMatch(preview.textContent,/slope/)
predictor.value='2,4'
run.onclick()
assert.match(status.textContent,/same number/)
assert.equal(preview.textContent,'')
reset.onclick()
assert.equal(predictor.value,'')
assert.equal(divisor.value,'0')
assert.match(preview.textContent,/slope +1\nintercept +1/)
console.log('Calibration, covariance, error and reset checks passed')

assert.match(preview.textContent,/median +3/)
assert.match(preview.textContent,/p95 +4[.]8/)
assert.match(preview.textContent,/p99 +4[.]96/)
