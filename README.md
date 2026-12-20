# PinProof AI

**The wrong part can still fit.** Can you design a pin fixture that rejects a plate with an extra opening while accepting the correct part?

[Download the standalone demo](https://github.com/Siddharth-Jamdhade/PinProof-AI/raw/refs/heads/main/index.html) · [Android demo APK](https://github.com/Siddharth-Jamdhade/PinProof-AI/raw/refs/heads/main/PinProof.apk) · [Test results](benchmark.csv)

Save **index.html** and open it in Chrome or Edge. Everything needed to run the demo is inside that file. No server, login, hardware or installation is needed. The Android build is a debug-signed WebView app using the same offline engine.

## Try it in 90 seconds

1. Click **Start demo** and choose **Try to stop the wrong plate**. Move the virtual pins. Every valid layout passes the part with the extra hole. Installing a pin at G stops the correct part too.
2. Click **Reveal G with the optical check**. The plate fits. Uncover the camera to see a neural network flag the opening at G. **Evidence** shows the actual raster input, predictions and threshold comparison.
3. Ask someone else to pick a hole to add or remove. Try H or I. The comparison works on unseen patterns without entering a variant label.
4. Open **Pin planner** to compare optimal layouts. Register another look-alike to recalculate the solution.
5. In **Validation**, try a blind sort, inject glare into a station challenge, then repeat the clean check. Export the local **Batch log** as CSV or print it.

## Why this matters

<table><tr><td width="43%"><img src="workshop.jpeg" alt="Two similarly shaped flat blanks in the workshop"></td><td>At a two-wheeler component workshop, similar blanks can be mixed before bending. A wrong part caught after forming can mean scrap or a batch sort. The opportunity is to check both whether the part fits and whether the hole map matches the job. This photograph shows the workshop context. The demonstration uses a separate nine-site test design.</td></tr></table>

## What the image engine sees

| Reference | Missing holes | Extra opening | Glare |
|---|---|---|---|
| ![Correct](reference.png) | ![V1](missing.png) | ![V6](extra.png) | ![Glare](glare.png) |
| Matches | Blocked at A and C | Fits, hold at G | Rescan |

These are generated test images with perspective and lighting variation. Download one and select **Scan image → Choose image**, or open it on a second screen and use the camera. Keep the four pink markers in view and the plate upright. Camera mode looks for five consistent readings. With no markers, tap the outer corners clockwise from the top left. Use a bright rectangular plate, dark through-holes and the same grid proportions. Review the alignment before saving. Arbitrary part geometries are outside this model.

## Two complementary checks

- **Pin optimization.** A pin can only go at a reference opening. For each variant, compute the reference holes it lacks. Enumerate subsets that intersect every nonempty missing-hole set. For A–F there are 64 possible layouts, 21 cover V1–V5, and the four smallest are ABC, ABE, AEF and BCD. V6 contains A–F plus G. Every valid layout admits it.
- **Image processing.** The engine identifies marker centres, solves a projective transform and samples nine regions of a 720 × 480 image. A 16–24–12–3 network with quantized weights reads radial-quadrant intensity features. Glare and low-confidence sites are deferred. Source images stay local.
- **Decision.** Virtual pins use known geometry in the simulator. For uploads, pin fit is inferred from the image itself. A separate physical confirmation is still required in a workshop. The camera checks missing and extra holes. V7 is a pending gauge challenge, since a matching pattern cannot verify diameter.
- **Records.** Records include time, operator code, batch, fixture revision, reference, pin layout, input and outcome. The station challenge exercises good, missing-hole and extra-hole cases. A failed challenge holds subsequent matches for review. The guided demo is a separate temporary job.

## Reproducible software validation

The benchmark uses 70 generated frames, 10 correct and 60 wrong, spanning clean, scratched, oily and glare conditions. Each method sees the same cases. A rescan is an unresolved inspection.

| Method | Wrong accepted / 60 | Good held / 10 | Rescans / 70 |
|---|---:|---:|---:|
| Virtual pins | 10 | 0 | 0 |
| Intensity threshold | 2 | 2 | 0 |
| Neural network | 0 | 0 | 14 |
| Hybrid | 0 | 0 | 4 |

[Per-image decisions](benchmark.csv) include Node alignment and classification time in milliseconds, excluding acquisition and image generation. On the recorded run, median processing time was 5.22 ms and p95 was 22.51 ms. These are laptop measurements. Phone latency, physical fit and production error rates remain unmeasured.

The synthetic training pool contained 5,400 patches including an internal early-stopping split. Quantized model top-class accuracy was 1,188 / 1,200 on separately generated patches. This is distinct from plate-level performance. Tests also exercise all 512 clean masks, giving 448 virtual blocks, 63 optical holds and one match.

The UI simulation generates its own images and includes device-specific compute timings. **Blind trial** records human decisions on 7 or 70 randomized images and compares them against three computed methods. A completed 70-image run yields 280 decisions. No operator results are prefilled.

## Build and verify

Use Node 24 for the tests. No npm install is required.

```sh
node build.js
node tests.js
node benchmark.js
```

The benchmark regenerates the four PNGs and CSV. For optional retraining use Python 3.12 with NumPy and scikit-learn, run `python train.py`, then rebuild and repeat the tests. The bundled model is ready to run.

For Android, install Android Studio with SDK platform 35 and Build Tools 35.0.0 on Windows, then run `.\build-android.ps1` in PowerShell after the web build. Adjust the SDK and JBR locations if necessary. The APK uses a local debug signing key and does not request network permission. The package has been built and signature-checked. Camera, storage and printing still need device testing.

| Phase | Delivered |
|---|---|
| 1 | Editable virtual fixture and nine-site samples |
| 2 | Marker detection, manual calibration and perspective correction |
| 3 | Exhaustive pin search and coverage matrix |
| 4 | Training code, weights and offline inference |
| 5 | Browser app and Android WebView source and APK |
| 6 | Fit prediction, comparison, image quality checks and alerts |
| 7 | Judge challenge, guided reveal, station checks and batch exports |
| 8 | Reproducible synthetic benchmark and live human trial recorder |

**Pilot boundary.** Before production use, validate tolerances, actual seating, separate lots and operators, and rescan handling on real plates. The prototype cannot certify part quality, material, depth, diameter or features outside the nine sites.
