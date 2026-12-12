# Development and testing report

## Iterations

- Reviewed the first Blender silhouettes and refined the eucalyptus root collars, bark, kangaroo geometry and limestone fractures. Used GLB bounds to check the passage under the arch.
- Compared the first ground-level frames against the route. The first pass lost detail in sunset haze. Reduced near-ground scattering, adjusted direct and indirect light, and added lighter mesh variants for distant vegetation and stone.
- Captured the critical framing positions. Tuned the relation between the opening and the Cross, the colour of the water and the lamp. Tested camera settings, portrait crop, JPEG export, the contact sheet and continuation after a page reload.
- The rendered reference film informed a second basin of open sand. The first test angle was blocked by a large central spire. Cleared the running corridor and rendered the pair of views again. The field guide points to this side route.
- A regression test found that returning to the title could pass the click event as the reset argument. Restricted reset to an explicit true value and tested cancelling a restart after the ending.

## Measured render cost

Chromium 156.0.8078.79 on Linux, ANGLE Vulkan with SwiftShader Subzero, two CPU equivalents, 8 GiB memory. The machine exposed no physical GPU. Each of the four cases warmed three frames then timed fifteen moving camera frames. A one-pixel synchronous readback forced completion. The median is the middle of the sorted timings and throughput is the reciprocal of the mean. Counts include the passes counted by Three.js, including the reflected camera over water.

| Buffer and scene | Median ms | Worst ms | Frames/s | Mean draws | Mean triangles |
|---|---:|---:|---:|---:|---:|
| 720 × 405, sunset | 442.8 | 614.3 | 2.17 | 210 | 549,134 |
| 720 × 405, spring at night | 589.3 | 649.8 | 1.71 | 145 | 784,508 |
| 960 × 540, sunset | 810.9 | 989.7 | 1.21 | 316 | 1,110,036 |
| 960 × 540, spring at night | 1,242.9 | 1,325.9 | 0.82 | 297 | 1,705,285 |

The 720 mode uses fewer nearby grass clumps, earlier mesh changes, a 1024 shadow map, less frequent shadow updates and a smaller mirror. The 960 test uses full scene detail and a 2048 shadow map. The cases compare two complete profiles. They cannot isolate resolution alone. CPU rendering is too slow for fluid real-time play on this host. Use hardware acceleration. No measured GPU or macOS throughput is claimed.

## Checks

| Exercise | Result |
|---|---|
| Offline bundle and model checks | Passed. Arch centre clearance 9.71 m, primary and distant meshes validated, continuous central walk tested. |
| Wildlife | Passed. Body and skin bounds, alert, feeding, escape, return and crouching were exercised in simulation. The bird departed, circled and settled again. |
| Browser journey | Reached the ending with four photos from a fresh start. The full browser recording and a final accelerated traversal both passed. |
| Rejection cases | A frame facing away, a misfocused kangaroo, a fast shutter on Crux and a moving two-second exposure all stayed as studies. |
| Storage and export | A reload restored four prints and four studies, including a 360 × 450 portrait. The four-print JPEG downloaded. Light selection and cancellation of a new journey passed. |
| Audio | Decoded all 25 regions and tested playback, phase changes and mute in Chromium. |
| Desktop wrappers | Linux and macOS packaging smoke tests passed on Linux with dummy browser commands. Linux payload extraction verified against the HTML. The managed Chrome policy blocks file URLs here, so the graphical game tests used HTTP. macOS launch and signing are unverified. |
| Media | Inspected in-engine stills, selected trailer and walkthrough frames, durations and audio streams. |

## Running the suite

Use Node 22 or newer, npm, Python 3 and a Chromium binary. Playwright is optional for playing and required for the browser scripts. If needed install it locally with `npm install --no-save --package-lock=false playwright`. Set `CHROMIUM` to the browser executable if it is outside /usr/bin/chromium. Run the following from the project root.

```sh
npm ci
npm run build
npm test
python3 desktop/smoke.py
node tools/sound-test.cjs
node tools/build.mjs --capture
python3 -m http.server 3100 --directory dist --bind 127.0.0.1
```

In another terminal, from the same directory, run

```sh
node tools/browser-test.cjs
node tools/browser-test.cjs --bench
node tools/playthrough.cjs --check
npm run build
```

The fast check suppresses drawing while running game logic. The browser regression and benchmark keep WebGL active. Run the benchmark by itself to minimise contention. The last command rebuilds without the capture hooks.

## Boundaries

This is a compact story and free walk. Visibility tests use approximate volumes, so thin leaves may overlap a valid subject. Wildlife can react through a rock. A paw or tail sometimes clips a slope, and the bird flies a predetermined circuit. The sky uses a fixed orientation. Aperture, sensor grain and motion averaging are stylistic approximations. Touch support is partial. The desktop control set is the intended experience.
