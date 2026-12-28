import {readFile,stat} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {createMathstride} from '../web/mathstride.mjs'
const api=await createMathstride(await readFile(new URL('../web/mathstride.wasm',import.meta.url)))

export function run({actual,predicted,baseline}){
  function score(series){
    if(!Array.isArray(actual)||!Array.isArray(series)||!actual.every(Number.isFinite)||!series.every(Number.isFinite))
      throw TypeError('Supply two arrays of finite numbers')
    return api.errors(Float64Array.from(actual),Float64Array.from(series))
  }
  const metrics=score(predicted)
  let worst=0
  for(let i=1;i<actual.length;i++){
    if(Math.abs(predicted[i]-actual[i])>Math.abs(predicted[worst]-actual[worst]))worst=i
  }
  const result={metrics,worst:{index:worst,residual:predicted[worst]-actual[worst]}}
  if(baseline!==undefined){
    result.baseline=score(baseline)
    result.rmseImprovement=result.baseline.rmse-metrics.rmse
  }
  return result
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const [source,...options]=process.argv.slice(2)
    if(!source)throw Error('Usage: node tools/analyze.mjs INPUT ')
    const info=await stat(source)
    if(!info.isFile()||info.size>8*1024*1024)throw Error('Expected a regular file within the size limit')
    const raw=await readFile(source)
    if(raw.length>8*1024*1024)throw Error('File grew beyond the size limit')
    const input=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(raw))
    console.log(JSON.stringify(run(input,...options)))
  }catch(error){
    console.error(error.message)
    process.exitCode=1
  }
}
