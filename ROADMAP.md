# Mathstride roadmap

Start with a pair of measurements. The goal is to calibrate a sensor, score its predictions on unseen readings and understand how the error changes over time. Keep calculations in Blood and use the same numerical conventions in native and browser builds.

## First milestone — compare two series

Use [paired statistics](README.md#paired-measurements) to check whether two series move together. Try the [browser lab](https://mathstride.vercel.app/#demo) with an independent x axis. The next question is how far the prediction is from the observed value. High correlation alone cannot answer that.

## Implementation order

Work from the top down. Tasks without shared prerequisites can proceed independently. Each linked issue includes its own acceptance checks.

### Score a calibration

- [#13 · Document when to use sample versus population statistics](https://github.com/Bloodstride-Labs/mathstride/issues/13) — after [#8](https://github.com/Bloodstride-Labs/mathstride/issues/8).
- [#14 · Compute MAE, RMSE and signed bias for predictions](https://github.com/Bloodstride-Labs/mathstride/issues/14) — after [#8](https://github.com/Bloodstride-Labs/mathstride/issues/8).
- [#15 · Add a worked calibration example with held-out measurements](https://github.com/Bloodstride-Labs/mathstride/issues/15) — after [#14](https://github.com/Bloodstride-Labs/mathstride/issues/14).

### Describe the distribution and prepare features

- [#16 · Add interpolated quantiles and a median for latency reports](https://github.com/Bloodstride-Labs/mathstride/issues/16) — after [#8](https://github.com/Bloodstride-Labs/mathstride/issues/8).
- [#17 · Summarize tail latency by median and median absolute deviation](https://github.com/Bloodstride-Labs/mathstride/issues/17) — after [#16](https://github.com/Bloodstride-Labs/mathstride/issues/16).
- [#18 · Standardize feature matrices column by column](https://github.com/Bloodstride-Labs/mathstride/issues/18) — after [#8](https://github.com/Bloodstride-Labs/mathstride/issues/8).

### Handle live readings and unequal weights

- [#19 · Add rolling statistics for streaming sensor measurements](https://github.com/Bloodstride-Labs/mathstride/issues/19) — after [#8](https://github.com/Bloodstride-Labs/mathstride/issues/8).
- [#20 · Fit a weighted line for uneven measurement quality](https://github.com/Bloodstride-Labs/mathstride/issues/20) — after [#8](https://github.com/Bloodstride-Labs/mathstride/issues/8).

### Ship an end-to-end lab and reproducible measurements

- [#21 · Create a CSV calibration lab with residuals and export](https://github.com/Bloodstride-Labs/mathstride/issues/21) — after [#15](https://github.com/Bloodstride-Labs/mathstride/issues/15).
- [#22 · Publish a reproducible numerical accuracy and timing suite](https://github.com/Bloodstride-Labs/mathstride/issues/22) — after [#14](https://github.com/Bloodstride-Labs/mathstride/issues/14), [#16](https://github.com/Bloodstride-Labs/mathstride/issues/16).
