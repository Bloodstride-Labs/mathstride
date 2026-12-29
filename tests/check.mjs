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

// Independent two-pass reference over small exact integers.
function close(a,b) {
  assert.ok(Math.abs(a-b)<=1e-12*Math.max(1,Math.abs(b)),String(a)+' vs '+b)
}
for (let n=2;n<=101;n++) {
  const x=Float64Array.from({length:n},(_,i)=>(i*13+n)%29)
  const y=Float64Array.from({length:n},(_,i)=>(i*7+n)%17)
  const center=a=>{const m=a.reduce((s,t)=>s+t,0)/n;return a.map(v=>v-m)}
  const a=center(x), b=center(y)
  const dot=(u,v)=>u.reduce((s,t,i)=>s+t*v[i],0)
  for (const ddof of [0,1]) {
    const r=lib.paired(x,y,ddof)
    close(r.covariance,dot(a,b)/(n-ddof))
    close(r.correlation,dot(a,b)/Math.sqrt(dot(a,a)*dot(b,b)))
  }
}
const high=arr(-1,1e12+1,1e12+2,1e12+3).subarray(1)
close(lib.paired(high,arr(5,7,9)).correlation,1)
close(lib.paired(high,arr(9,7,5),1).correlation,-1)
assert.equal(lib.paired(high,arr(9,7,5),1).covariance,-2)
assert.deepEqual(lib.paired(arr(2),arr(4)),{covariance:0,correlation:null})
assert.deepEqual(lib.paired(high,arr(1,1,1)),{covariance:0,correlation:null})
assert.equal(lib.paired(arr(-1,0,1),arr(1,0,1)).correlation,0)
for (const args of [[arr(1),arr(1),1],[arr(1),high],[high,high,2],[high,high,-1],
  [high,arr(0,Infinity,2)],[arr(1e308,-1e308),arr(0,1)]]) {
  assert.throws(()=>lib.paired(...args),RangeError)
}
console.log('200 paired reference cases and boundary checks passed')

{
  const result=lib.errors(arr(2,4,6),arr(3,4,5))
  close(result.mae,2/3)
  close(result.rmse,Math.sqrt(2/3))
  close(result.bias,0)
  assert.deepEqual(lib.errors(arr(7),arr(7)),{mae:0,rmse:0,bias:0})
  assert.equal(lib.errors(arr(0),arr(-1e250)).rmse,1e250)
  assert.throws(()=>lib.errors(arr(3),arr(4,5)))
  assert.throws(()=>lib.errors(arr(1e308),arr(-1e308)))
  assert.throws(()=>lib.errors(arr(2),arr(NaN)))
}

{
  const requested=arr(0,.25,.5,1)
  assert.deepEqual([...lib.quantiles(arr(9,1,5,3),requested)],[1,2.5,4,9])
  assert.equal(lib.median(arr(-Number.MAX_VALUE,Number.MAX_VALUE)),0)
  assert.equal(lib.median(arr(3)),3)
  const ps=arr(77,1,.99,.5,0,.5,.01,.25,.75).subarray(1)
  for(const size of [...Array.from({length:100},(_,i)=>i+1),1025,8192]){
    const values=Float64Array.from({length:size+1},(_,i)=>((i*911)%97)-53).subarray(1)
    const saved=values.slice(),sorted=values.slice().sort()
    const actual=lib.quantiles(values,ps)
    for(const [i,p] of ps.entries()){
      const pos=p*(size-1),k=Math.floor(pos),delta=pos-k
      close(actual[i],sorted[k]*(1-delta)+sorted[Math.ceil(pos)]*delta)
    }
    assert.deepEqual(values,saved)
    assert.equal(lib.median(values),actual[2])
  }
  for(const bad of [arr(-.01),arr(1.01),arr(NaN),arr(Infinity),arr()])
    assert.throws(()=>lib.quantiles(arr(1,2),bad))
  assert.throws(()=>lib.quantiles(arr(0,NaN),requested))
  assert.throws(()=>lib.median(arr()))
  console.log('816 interpolated quantile comparisons and error cases passed')
}

{
  const x=arr(1,2,3,4),y=arr(3,4,9,10)
  for(const scale of [1,1e-250,1e250]){
    const w=arr(scale,2*scale,0,scale)
    const a=arr(1,2,2,4),b=arr(3,4,4,10)
    for(const [fn,weighted] of [['fit','weightedFit'],['errors','weightedErrors']]){
      for(const [key,value] of Object.entries(lib[fn](a,b)))close(lib[weighted](x,y,w)[key],value)
      const uniform=lib[weighted](x,y,arr(scale,scale,scale,scale))
      for(const [key,value] of Object.entries(lib[fn](x,y)))close(uniform[key],value)
    }
  }
  for(const w of [arr(1),arr(0,0,0,0),arr(-1,1,1,1),arr(1,2,NaN,0)]){
    assert.throws(()=>lib.weightedFit(x,y,w))
    assert.throws(()=>lib.weightedErrors(x,y,w))
  }
  assert.throws(()=>lib.weightedFit(x,y,arr(0,1,0,0)))
  assert.throws(()=>lib.weightedFit(arr(1,1,2),arr(3,4,5),arr(2,3,0)))
  assert.equal(lib.weightedErrors(arr(1e308,2),arr(-1e308,5),arr(0,1)).mae,3)
  assert.equal(lib.weightedErrors(arr(0,0),arr(1e300,-1e300),arr(1e300,1e300)).rmse,1e300)
  console.log('Weighted fit and error metrics agree with replicated rows')
}

{
  const signals=[arr(3,3,3,3),arr(-4,3,-1,8,0,42),arr(1e12,1e12+1,1e12+3,1e12+11,1e12-2)]
  for(const signal of signals)for(const w of [1,2,3,4,7,16]){
    const reference=[]
    for(let i=0;i<signal.length;i++){
      const part=signal.slice(Math.max(0,i-w+1),i+1)
      const centered=part.map(v=>v-part[0])
      const avg=centered.reduce((sum,x)=>sum+x)/part.length
      const variance=centered.reduce((sum,x)=>sum+(x-avg)**2,0)/part.length
      reference.push(part.length,part[0]+avg,variance)
    }
    const session=lib.rolling(w)
    for(let i=0;i<=signal.length;i++){
      session.reset()
      const got=[...session.push(signal.subarray(0,i)),...session.push(signal.subarray(i))]
      got.forEach((v,i)=>close(v,reference[i]))
      assert.equal(got.length,reference.length)
    }
  }
  const rolling=lib.rolling(2)
  rolling.push(arr(2))
  assert.throws(()=>rolling.push(arr(1,NaN)))
  assert.throws(()=>rolling.push(arr(Number.MAX_VALUE,-Number.MAX_VALUE)))
  assert.deepEqual([...rolling.push(arr(4))],[2,3,1])
  assert.throws(()=>lib.rolling(0))
  assert.deepEqual(lib.mad(arr(1,2,3,4,100)),{median:3,mad:1,zeroSpread:false})
  assert.deepEqual(lib.mad(arr(-4,-2,0,6)),{median:-1,mad:2,zeroSpread:false})
  assert.equal(lib.mad(arr(7,7,7)).zeroSpread,true)
  assert.throws(()=>lib.mad(arr(NaN)))
  console.log('108 rolling split cases, reset, overflow rollback and MAD passed')
}

{
  const training=arr(-999,1,9,5,2,3,5,4,5,5,-999).subarray(1,10)
  const scaler=lib.fitScaler(training,3)
  const saved=scaler.means.slice()
  const normalized=lib.transform(training,scaler)
  for(let col=0;col<3;col++){
    const q=lib.summary(normalized.filter((_,i)=>i%3===col))
    close(q.mean,0)
    close(q.variance,col===2?0:1)
  }
  const original=lib.transform(normalized,scaler,true)
  for(const [i,x] of training.entries())close(original[i],x)
  assert.equal(lib.transform(arr(10,20,7),scaler)[2],2)
  assert.deepEqual(scaler.means,saved)
  assert.throws(()=>lib.fitScaler(training,2))
  assert.throws(()=>lib.fitScaler(arr(1,NaN),1))
  assert.throws(()=>lib.transform(arr(1,2),scaler))
  assert.throws(()=>lib.transform(arr(1),{means:arr(1),scales:arr(0)}))
  console.log('Scaling, constant columns, held-out data and inversion passed')
}

{
  const x=Float64Array.of(0,1,2,3,4,5,6),y=Float64Array.of(1,3,5,7,9,11,13)
  const opts={initial:4,block:2}
  const result=lib.backtest(x,y,opts)
  assert.equal(result.metrics.rmse,0)
  assert.equal(result.folds.at(-1).end,7)
  y[4]+=100
  const changed=lib.backtest(x,y,opts)
  assert.deepEqual([...changed.predicted.slice(0,2)],[9,11])
  assert.notEqual(changed.predicted[2],13)
  assert.throws(()=>lib.backtest(x,y,{initial:4,window:5}))
  assert.throws(()=>lib.backtest(x.fill(0),y,opts))
}

{
  const x=Float64Array.from({length:51},(_,i)=>i-25),y=Float64Array.from(x,v=>2*v+3+Math.sin(v))
  y[45]+=500
  const fit=lib.robustFit(x,y)
  assert.ok(fit.converged&&fit.weights[45]<0.1)
  assert.ok(Math.abs(fit.slope-2)<Math.abs(lib.fit(x,y).slope-2))
  assert.equal(lib.robustFit(x,y,{maxIterations:1}).converged,false)
  assert.throws(()=>lib.robustFit(x,y,{delta:0}))
  assert.equal(lib.robustFit(x,Float64Array.from(x,v=>2*v)).slope,2)
}

{
  const x=Float64Array.of(0,3,4),v=Float64Array.of(1,7,2),q=Float64Array.of(3.5,0,1.5,4)
  assert.deepEqual([...lib.interpolate(x,v,q)],[4.5,1,4,2])
  assert.throws(()=>lib.interpolate(x,v,Float64Array.of(0,-1)))
  assert.deepEqual([...lib.interpolate(x,v,Float64Array.of(-1,5),{outside:'clamp'})],[1,2])
  assert.throws(()=>lib.interpolate(Float64Array.of(0,0,1),v,q))
  assert.equal(lib.interpolate(x,v,new Float64Array()).length,0)
}

{
  const matrix=Float64Array.of(1,1,0, 1,0,1, 1,1,1, 1,2,-1)
  const targets=Float64Array.of(5,2,4,8)
  const beta=lib.leastSquares(matrix,targets,3)
  for(const [i,v] of [3,2,-1].entries())assert.ok(Math.abs(beta[i]-v)<1e-10)
  assert.throws(()=>lib.leastSquares(matrix.fill(1),targets,3))
  assert.throws(()=>lib.leastSquares(matrix,targets,0))
  assert.throws(()=>lib.leastSquares(matrix,targets,3,{tolerance:NaN}))
}

{
  const x=Float64Array.of(1,2,1,2,3,1,3,4,1,4,5,1),y=Float64Array.of(3,5,7,9)
  const model=lib.ridge(x,y,3)
  assert.ok(Math.abs(model.coefficients[0]-model.coefficients[1])<1e-10)
  assert.ok(Math.abs(model.coefficients[2])<1e-10)
  const expected=model.predict(x)
  model.coefficients.fill(99)
  assert.deepEqual(model.predict(x),expected)
  assert.throws(()=>model.predict(Float64Array.of(2)))
  assert.throws(()=>lib.ridge(x,y,3,{penalty:-1}))
  assert.throws(()=>lib.ridge(x,y,3,{penalty:0}))
  const fixed=lib.ridge(x,new Float64Array(4).fill(12),3)
  assert.ok(Math.abs(fixed.intercept-12)<1e-9)
}

{
  const x=Float64Array.of(1,2,3,4,5), y=Float64Array.of(5,7,9,12,12)
  const r=lib.calibrate(x,y,3)
  assert.deepEqual(r.predicted,Float64Array.of(11,13))
  assert.deepEqual(r.residuals,Float64Array.of(-1,1))
  assert.deepEqual(r.calibrated,lib.errors(y.slice(3),r.predicted))
  assert.deepEqual(r.baseline,lib.errors(y.slice(3),x.slice(3)))
  y.fill(800,3)
  assert.deepEqual(lib.calibrate(x,y,3).predicted,r.predicted)
  assert.throws(()=>lib.calibrate(x,y,5))
  assert.throws(()=>lib.calibrate(x,y,1))
  assert.throws(()=>lib.calibrate(x,y.subarray(1),3))
  assert.throws(()=>lib.calibrate(new Float64Array(5),y,3))
  y[4]=Infinity
  assert.throws(()=>lib.calibrate(x,y,3))
}

{
  const one=lib.covariance(2).push(Float64Array.of(3,7))
  assert.throws(()=>one.summary())
  assert.ok(one.summary(0).correlation.every(Number.isNaN))
  assert.throws(()=>one.merge(one))
  assert.throws(()=>one.merge(lib.covariance(1)))
  for(const bad of [[1],[NaN,7],[1e308,2,-1e308,3]])assert.throws(()=>one.push(Float64Array.from(bad)))
  assert.equal(one.count,1)
  for(let n=2;n<=100;n++){
    const m=1+n%7
    const data=Float64Array.from({length:n*m},(_,i)=>((i*i+13*i)%71)-35)
    const a=lib.covariance(m),b=lib.covariance(m)
    const mid=Math.floor(n/2)*m
    a.push(data.subarray(0,mid)).merge(b.push(data.subarray(mid)))
    const got=a.summary(1)
    assert.equal(got.count,n)
    const columns=Array.from({length:m},(_,j)=>Array.from({length:n},(_,i)=>data[m*i+j]))
    const means=columns.map(x=>x.reduce((s,v)=>s+v,0)/n)
    for(let i=0;i<m;i++)for(let j=0;j<m;j++){
      const sum=columns[i].reduce((s,v,k)=>s+(v-means[i])*(columns[j][k]-means[j]),0)
      const at=i*m+j
      assert.ok(Math.abs(got.covariance[at]-sum/(n-1))<1e-9)
      assert.equal(got.covariance[at],got.covariance[j*m+i])
      const v=got.covariance[i*m+i],w=got.covariance[j*m+j]
      if(v&&w)assert.ok(Math.abs(got.correlation[at]-sum/(n-1)/Math.sqrt(v*w))<1e-11)
    }
    got.means[0]=Infinity
    assert.ok(Number.isFinite(a.summary().means[0]))
  }
  console.log('99 covariance matrix comparisons and merge error checks passed')
}
