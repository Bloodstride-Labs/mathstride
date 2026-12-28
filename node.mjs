import {readFile} from 'node:fs/promises'
import {createMathstride} from './web/mathstride.mjs'
export {createMathstride}
export async function load(){
  return createMathstride(await readFile(new URL('./web/mathstride.wasm',import.meta.url)))
}
