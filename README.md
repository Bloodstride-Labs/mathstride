# Mathstride

Compare paired measurements, summarize numeric data, fit a line and multiply rectangular matrices in double precision. The core is written in Blood. The native C API and the browser module use the same implementation.

[C header](mathstride.h) · [Contribute](CONTRIBUTING.md) · [Discussions](https://github.com/Bloodstride-Labs/mathstride/discussions)

[Implementation roadmap](ROADMAP.md) · [Live demo](https://mathstride.vercel.app/#demo)

**Try it offline** · [Check a forecast against a baseline](examples/first-run.mjs) · [Find an open starter task](https://github.com/Bloodstride-Labs/mathstride/issues?q=is%3Aissue+is%3Aopen+no%3Aassignee+-linked%3Apr+label%3A%22good+first+issue%22)

Compare a prediction with a constant baseline and find the first largest error. From this checkout with Node.js 22+, run `node examples/first-run.mjs`. Expect `MAE 0.67, worst row 0`.

**[Open the workbench · Backtest a forecast](https://mathstride.vercel.app/workbench/)**

Compare an expanding linear trend with a last-value baseline on unseen observations. Inspect errors for each holdout period. Enter a chronological series of finite numbers separated by commas or newlines. Each fold uses only earlier data. Incomplete final windows are excluded.

For a local preview, run `python -m http.server 8000 --bind 127.0.0.1 --directory web` from this checkout and open [the local workbench](http://127.0.0.1:8000/workbench/). Run `node tests/workbench.mjs` to exercise the sample and error cases.

## Standardize training and validation matrices

Fit once on training rows. Reuse the returned means and population standard deviations on future rows. Values are row-major doubles. A constant training column uses scale 1, so future changes remain visible.

~~~js
const model = lib.fitScaler(Float64Array.of(1, 5, 3, 5), 2)
const standardized = lib.transform(Float64Array.of(5, 8), model)
console.log([...standardized]) // [3, 3]
console.log([...lib.transform(standardized, model, true)]) // [5, 8]
~~~

Native mt_scaler writes all means then all scales to 2 × columns doubles. mt_transform consumes that vector and writes one value per input. Use separate buffers. Invalid data or shape returns −1, numeric overflow returns −2. Discard output on failure.

## Evaluate forecasts on held-out data

Compare forecast errors against an optional baseline and identify the largest miss. The new Blood kernel computes mean absolute error, root mean squared error and signed bias without directly squaring large residuals.

~~~sh
node tools/analyze.mjs examples/input.json
~~~

Run from the repository root with Node.js 22 or newer. The result goes to standard output. Redirect it to a new file to use it in another tool. The command accepts regular files up to 8 MiB. Use equal-length nonempty arrays. Positive bias means overprediction. Positive RMSE improvement means a lower error than the baseline. Ties use the earliest zero-based row. For direct use call lib.errors(actual, predicted) with Float64Array inputs. Native mt_errors writes MAE, RMSE and bias to three doubles. Invalid inputs return −1 and numerical overflow returns −2. Use disjoint buffers.

Import the named function `run` from `./tools/analyze.mjs` for programmatic use. See [the workflow tests](tests/workflow.mjs) for input and output examples.

## Quickstart

Use Node.js 22+ and the bundled WebAssembly module. No compiler is required for this example.

```sh
git clone https://github.com/Bloodstride-Labs/mathstride.git
cd mathstride
node tests/check.mjs
```

Save this as `example.mjs` in the checkout root and run `node example.mjs` from that directory.

```js
import {readFile} from 'node:fs/promises'
import {createMathstride} from './web/mathstride.mjs'
const lib = await createMathstride(await readFile('./web/mathstride.wasm'))
const x = Float64Array.of(1, 2, 3)
const y = Float64Array.of(5, 7, 9)
console.log(lib.summary(x)) // sum 6, mean 2, population variance 2/3
console.log(lib.fit(x, y)) // slope 2, intercept 3
console.log([...lib.multiply(x, y, 1, 3, 1)]) // [46]
```

To run the demo locally, serve the web directory with `python -m http.server 8000 --bind 127.0.0.1 --directory web` and open <http://127.0.0.1:8000/>.

## Paired measurements

For a calibration check, compare reference values with sensor readings. This example uses the same `lib` as the quickstart.

```js
const reference = Float64Array.of(2, 4, 6)
const readings = Float64Array.of(5, 9, 13)
console.log(lib.paired(reference, readings, 1)) // covariance 8, correlation approximately 1
console.log(lib.fit(reference, readings)) // slope 2, intercept 1
```

`paired(x, y, ddof = 0)` divides the centered cross-product by N for a population or N−1 for a sample (`ddof = 1`). Both arrays must be nonempty, finite and equally long. A single observation is valid only in population mode. A constant series yields covariance 0 and correlation `null`. A defined Pearson correlation of zero has a different meaning.

The native `mt_paired` writes covariance and correlation to two doubles. Status 1 means both are defined. Status 2 means the second slot is a placeholder zero and must be ignored. Use separate input and output buffers. Invalid arguments return −1. Arithmetic overflow or a collapsed nonconstant sum of squares returns −2. The adapter throws on these failures. Centering uses offsets from the first pair. Tests allow absolute or relative error of 1e−12 on the reference fixtures. Extreme magnitudes can still overflow or underflow intermediate products.

## Carry a rolling window across batches

~~~js
const stream = lib.rolling(3)
stream.push(Float64Array.of(10, 12))
console.log([...stream.push(Float64Array.of(14, 16))])
// [3, 12, 2.6666666666666665, 3, 14, 2.6666666666666665]
stream.reset()
const readings = Float64Array.of(1, 2, 3, 4, 100)
console.log(lib.summary(readings).mean) // 22
console.log(lib.mad(readings)) // { median: 3, mad: 1, zeroSpread: false }
~~~

Each sample emits count, mean and population variance in a flat Float64Array. Early windows are partial. The tree uses 8 doubles per window slot and logarithmic work per observation. The JavaScript adapter copies state per batch for rollback, so group small reads into batches. Width is limited to one million and scratch to 128 MiB. Empty batches leave state unchanged. Reset clears history.

For C, zero 8 × width state doubles before the first mt_rolling call or reset. Pass three output doubles per input, with disjoint buffers. The state is opaque and must be reused with the same width. On numeric failure discard the output and reset the native state. The JS session retains its previous state on failure.

MAD is the unscaled median of absolute deviations from the median. A zero MAD can occur even with a few outliers. Check zeroSpread before dividing. Native mt_mad requires N+1 scratch doubles, two result slots and an internal N-value deviation vector. The workbench exports a rolling series and robust statistics alongside the forecast report.

## Estimate latency percentiles

Sort a copy once and read several percentiles in the requested order. Repeated probabilities are allowed.

~~~js
const ms = Float64Array.of(9, 1, 5, 3)
const qs = lib.quantiles(ms, Float64Array.of(0, .25, .5, 1))
console.log([...qs]) // [1, 2.5, 4, 9]
console.log(lib.median(ms)) // 4
~~~

The estimator interpolates between sorted neighbors at index (N−1)p. Use nonempty finite Float64Array inputs and probabilities from 0 to 1 inclusive. The result is an owned array. The demo shows the median, p95 and p99 of the measurement column.

Native mt_quantiles requires N + Q doubles of separate output storage for N observations and Q requests. The first Q elements contain results. The tail is scratch. Success returns 1. Invalid inputs, insufficient capacity or more than 2³²−1 values return −1 before writes. The iterative heap sort takes O(N log N + Q) time. The WebAssembly adapter counts the copy and workspace toward its 128 MiB cap.

## Weighted regression and forecast validation

Use weightedFit(x, y, weights) and weightedErrors(actual, predicted, weights) with equal-length finite Float64Array inputs. Weights must be finite, nonnegative and include at least one positive value. A fit needs two distinct x values with positive weight. Zero-weight rows are excluded after validating inputs. The scoring command accepts an optional weights array for predictions and baseline. It skips excluded rows when locating the largest absolute miss.

~~~js
const weights = Float64Array.of(1, 0, 1)
const fit = lib.weightedFit(Float64Array.of(1,2,3), Float64Array.of(3,99,7), weights)
// slope 2, intercept 1
~~~

Weights are normalized by the maximum. Native mt_weighted_fit and mt_weighted_errors write two and three doubles respectively with the same output order as their unweighted versions. Use separate buffers. A bad shape or weight returns −1. A degenerate fit, overflowing intermediate or positive weight that rounds to zero during normalization returns −2.

To test a linear trend on unseen observations, run the following.

~~~sh
node tools/analyze.mjs examples/backtest.json
~~~

Supply a finite series in chronological order, an initial training size and a fixed horizon. Each fold fits an unweighted line against sample index on earlier observations, then compares predictions against the last training value repeated over the horizon. Boundaries are zero-based and end-exclusive. Incomplete tails are counted and skipped. The command limits work to 10,000 folds and 50 million training observations across folds.

## Input contract

The summary uses compensated summation and Welford population variance. Least squares requires paired values and nonconstant x. Matrix inputs use row-major storage and positive dimensions. The browser adapter returns fresh typed arrays and caps scratch space at 128 MiB per call.

### Public functions

- `summary(values)` returns sum, mean, variance, min and max. Use a nonempty Float64Array.
- `fit(x,y)` returns slope and intercept for a line with an intercept. Both arrays must have equal length of at least two.
- `multiply(a,b,m,k,n)` multiplies an m × k matrix by a k × n matrix and returns an m × n Float64Array.

The JavaScript API rejects invalid shapes, nonfinite values, degenerate fits and arithmetic overflow. Except for the constant-series status described above, native functions return 1 on success, −1 for invalid input and −2 for numeric failure. Discard the output buffer after a failed native call. Floating-point rounding still applies.

## Native build

Use Blood 0.0.25 with Clang 16+ and wasm-ld on PATH. The compiler is pre-alpha. On Windows use the Visual Studio C++ tools, Windows SDK and lld-link. Run from the checkout root.

```sh
cd native
blood check
blood lint
blood test
blood build mathstride --emit cdylib --opt 3 --emit-header ../mathstride.h -o ../mathstride.so
blood build mathstride --emit cdylib --opt 3 --target wasm32-unknown-unknown -o ../web/mathstride.wasm
cd ..
clang -I. examples/basic.c ./mathstride.so -o basic
LD_LIBRARY_PATH="$PWD" ./basic
node tests/check.mjs
```

On Windows use a .dll output and compile with `clang -I. examples/basic.c mathstride.lib -o basic.exe`. Run `.\basic.exe`. The [verification workflow](.github/workflows/verify.yml) checks both targets.

[MIT license](LICENSE) · [Bloodstride Labs](https://bloodstride-labs.vercel.app/)

## Install a local release candidate

Use Node.js 22+ and npm. From this checkout run `npm pack --ignore-scripts`. In a separate project install the resulting file with `npm install --offline --ignore-scripts /path/to/package.tgz`, replacing the path with the printed tarball name. The package is marked private to prevent accidental publication. No registry release is implied.

~~~js
import {load} from '@bloodstride-labs/mathstride'
const api = await load()
console.log(Object.keys(api))
~~~

The workflow subpath exports run for the file workflow. Use `python tests/package_check.py` for a clean offline installation and consumer check.

## Test a calibration on later observations

Use `api.backtest(x, y, {initial:100, window:60, block:10})` with ordered Float64Arrays. The first fit uses rows 40–99 to predict 100–109. Each fold advances by ten and includes only earlier target observations. The last fold can be shorter. Inspect folds for training offsets, coefficients, MAE, RMSE and prediction bias. Overall metrics weight every held-out row equally. The Blood fitting kernel rejects constant predictors. Choose inputs available at prediction time and sort the data before calling.

## Calibrate with occasional outliers

Call `api.robustFit(x,y,{delta:1.345,maxIterations:50})` with paired Float64Arrays. Iteratively reweighted Blood least squares caps the influence of large vertical residuals using a fixed Huber threshold based on the first fit’s residual MAD. If the MAD vanishes, a machine-scale floor is used. Inspect converged and iterations before accepting a model. Weights are from the last fit and residuals are observed minus fitted. Extreme predictor leverage can still distort the estimate. The method is intended for finite, nonconstant predictors.

## Resample irregular observations

Use `api.interpolate(times,values,probes,{outside:'clamp'})` on three Float64Arrays. At least two observations are required with strictly increasing timestamps and finite adjacent spans. Blood performs a binary search per probe and preserves probe order. Out-of-range probes reject the whole batch by default. Clamping uses the closest endpoint. No missing values are imputed. For native mt_interpolate use mode 0 to reject or 1 to clamp and a separate output buffer.

## Fit several predictors at once

```js
const design = Float64Array.of(1,1,0, 1,0,1, 1,1,1, 1,2,-1)
const beta = api.leastSquares(design, Float64Array.of(5,2,4,8), 3)
// Approximately [3, 2, -1], with an explicit column of ones for the intercept.
```

Blood updates a triangular factor with Givens rotations using one working row. Use a row-major Float64Array with 1–64 columns and at least as many observations as columns. Scale predictors with very different magnitudes first. The unpivoted solver rejects a diagonal at or below tolerance times the largest diagonal (default 1e-12). This is a rank heuristic. No minimum-norm fallback is provided. Limits are one million rows and 100 million rows × columns² operations. The native output is untouched on failure.

## Regularize correlated measurements

```js
const model = api.ridge(training, outcomes, 3, {penalty:2})
const predicted = model.predict(heldOut)
console.log(model.intercept, model.coefficients)
```

Use row-major Float64Arrays and omit the intercept column. The model fits its scaler on training data, augments the standardized system with a square-root penalty and solves it with Blood QR. The intercept is unpenalized. Returned coefficients use original units. Prediction reuses private standardized parameters, including for constant columns. The objective is summed squared residuals plus penalty times squared standardized slopes. Set a positive penalty when the design is rank deficient. Use up to 63 predictors within the solver's workspace limits.

## Score a calibration against unchanged readings

Run <code>node examples/calibrate.mjs</code> from this checkout. The held-out mean absolute error drops from 7.5 to 1 in this constructed example. A fitted line can also make performance worse.

Pass two equal-length Float64Arrays and a training row count to <code>api.calibrate(readings, reference, train)</code>. Keep rows chronological. The first train observations fit the line. The remaining observations supply the baseline and calibrated MAE, RMSE and bias. Each residual is prediction minus reference in holdout order.

For mt_calibrate allocate a disjoint output of 8 + 2H doubles for H held-out rows. The layout is slope, intercept, three baseline metrics, three calibrated metrics, predictions and residuals. Require two training rows, nonconstant training inputs and at least one holdout. Status 1 means success. Discard the buffer on a negative status.

## Combine covariance matrices across batches

~~~js
import {load} from './node.mjs'
const api = await load()
const a = api.covariance(2).push(Float64Array.of(1, 4, 1, 4))
const b = api.covariance(2).push(Float64Array.of(3, 2, 3, 2))
const report = a.merge(b).summary(0)
console.log([...report.means])       // [2, 3]
console.log([...report.covariance])  // [1, -1, -1, 1]
console.log([...report.correlation]) // [1, -1, -1, 1]
~~~

Use one row per observation and keep the column order and units consistent. Each push consumes a row-major Float64Array of finite numbers. Processing a batch takes two passes over its values. The accumulator retains the count, means and centered products, so it needs space proportional to the square of the column count. Merge only disjoint observations from accumulators created by the same API instance. The right side remains unchanged.

summary() divides by the sample count minus one. summary(0) gives population covariance. Both return independent row-major matrices. A constant column has undefined correlation, represented by NaN. Input or numerical errors leave the prior accumulator intact. Different merge orders can differ slightly due to rounding.

Use 1 to 64 columns. Each batch is limited to eight million values and 100 million values times columns. The total count must fit a JavaScript safe integer. Native mt_cov_batch and mt_cov_merge write a count, p means and a row-major p by p matrix of unnormalized centered products into a separate buffer. Only merge states produced by these functions. They return 1 on success, −1 for invalid dimensions or inputs and −2 for numerical overflow.
