import assert from 'node:assert/strict'
import {readFile, writeFile} from 'node:fs/promises'
import {createMathstride} from '../web/mathstride.mjs'
const lib=await createMathstride(await readFile(new URL('../web/mathstride.wasm',import.meta.url)))
const f=Float64Array.of
const arr=(...args)=>Float64Array.of(...args)
assert.deepEqual(lib.summary(arr(1,2,3)),{sum:6,mean:2,variance:2/3,min:1,max:3})
assert.deepEqual(lib.fit(arr(1,2,3),arr(5,7,9)),{slope:2,intercept:3})
assert.throws(()=>lib.fit(arr(1,1),arr(3,4)))
assert.throws(()=>lib.summary(arr(NaN)))
{
 const left=arr(-1,1,2,3,4,-2),right=arr(-3,5,6,7,8,-4)
 const a=left.slice(),b=right.slice()
 const product=lib.multiply(left.subarray(1,5),right.subarray(1,5),2,2,2)
 assert.deepEqual([...product],[19,22,43,50])
 assert.deepEqual(left,a)
 assert.deepEqual(right,b)
 lib.multiply(arr(0,0,0,0),arr(1,1,1,1),2,2,2)
 assert.deepEqual([...product],[19,22,43,50])
}
assert.throws(()=>lib.multiply(arr(1),arr(2),2,1,1))
for(let test=0;test<120;test++){
 const m=test%5+1,k=test%6+1,n=test%7+1
 const a=Float64Array.from({length:m*k},(_,i)=>(test*31+i*13)%37-18)
 const b=Float64Array.from({length:k*n},(_,i)=>(i*17+test)%23-11)
 const c=lib.multiply(a,b,m,k,n)
 for(let i=0;i<m;i++)for(let j=0;j<n;j++){
  let expected=0
  for(let l=0;l<k;l++)expected+=a[i*k+l]*b[l*n+j]
  assert.equal(c[i*n+j],expected)
 }
}
console.log('120 matrix products, summary, regression and rejection tests passed')
