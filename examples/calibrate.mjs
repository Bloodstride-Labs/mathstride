import { load } from '../node.mjs'
const api = await load()
const x = Float64Array.of(1, 2, 3, 4, 5)
const y = Float64Array.of(5, 7, 9, 12, 12)
const { baseline, calibrated } = api.calibrate(x, y, 3)
console.log({ baseline, calibrated })
