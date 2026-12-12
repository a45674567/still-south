# Engineering guide

## Engine choice

The runtime is a custom game layer on Three.js r180 with WebGL 2, ES modules and Web Audio. One self-contained HTML file runs without a server, downloads, or a build tool on the player's machine. The same runtime supports a local desktop app window and deterministic browser tests.

The build machine had Blender 4.3.2, Godot 4.7.2, Chromium and FFmpeg, two CPU equivalents, 8 GiB of memory and no exposed graphics device. Godot offered scene authoring and useful native export targets, but the export templates were absent. Unity and Unreal were absent. Unreal's terrain and lighting systems would require a much heavier development and verification environment. Unity would require a separate editor and target toolchain. The browser route exposed depth, custom sky and material shaders, rigged glTF models and planar reflection directly. It also allowed a single portable build to be exercised end to end. Apple Silicon can run the browser version in principle. There was no Mac test machine.

## Control flow

1. `tools/build.mjs` packages the modules with esbuild. Binary GLBs, the music and atmosphere sprite, two font families and the NASA atlas are embedded. Normal builds omit the testing interface.
2. `src/main.js` owns input, browser lifecycle, save state and the clock. It steps travel, eases the camera height, runs a bounded exposure meter, renders the world and then evaluates the viewfinder. `src/book.js` manages the title, guide, journal and ending overlays. The walk pauses when a modal opens.
3. `src/world.js` wires the scene. `src/math.js` shares a deterministic height function between player and wildlife. Units are metres. Positive Y points up. The starting view looks down negative Z. `src/land.js` instances models in 19 m cells, chooses distance variants, paints contact shadows into the ground, handles circular obstacles and reflects a second camera in the water. The walker's x and z axes are tested separately for sliding.
4. `src/light.js` maps sky rays to an equatorial atlas using an observer latitude of −30.6° and an illustrative local sidereal time of 19.35 hours. A yaw rotation centres Crux along the track. Five RA and declination pairs define both luminous highlights and the puzzle. Clouds, aerial perspective, rock mottling, wind ripples and the aurora share a repeating texture generated at startup.
5. `src/film.js` renders to a colour and depth target, then applies variable-radius defocus, sun scatter, a photographic response curve and moving grain. The HDR buffer falls back to 8-bit when half-float render targets are unavailable. `src/audio.js` mixes location, speed, surface and weather cues from the synthesised assets.
6. `src/story.js` projects subjects, applies the crop, checks distance and focus and casts rays on shutter release. In a two-second exposure the game averages rendered frames in an offscreen canvas. A movement threshold disqualifies a shaken shot for story progression. The player still keeps the study. The shorter shutter settings change the meter and ISO noise. They do not integrate sub-frame motion. The optics are approximations.
7. `src/prints.js` applies portrait cropping, attaches memories and lays out the contact sheet. The four chapter prints and the latest eighteen studies use IndexedDB. The small progress record and preferences use localStorage. The app attempts localStorage alone if IndexedDB is unavailable. These stores are local, separate and subject to browser quota. No account or telemetry is required.

## Extending the walk

**Add a prop.** Put a GLB under `assets/`, import it in `land.js` and register its bytes in `glbs`. Keep pivots at ground level. For instancing, use a mesh with identity transforms. Register a sample with a buffer geometry and a material passed through `tint`, then stamp it before the cell batches are built. The fog shader depends on the uniforms injected by `tint`. Supply a collision radius for a solid obstacle.

**Add an optional photograph.** In `sight`, project the subject or derive the direction from the camera. Assign a name and focus distance when it is in view. In `memory`, attach a short text for that subject. Test a near and far composition in both sensor formats. Use a secondary sight ray for a story objective that must reject occlusion.

**Add a chapter.** Update the chapter list, acceptance and guidance logic, the progression clock, the music cues and contact sheet together. The ending and the four protected slots are currently explicit. Update the storage version and make a migration before changing the meaning of a saved chapter.

**Change the light.** Each daylight anchor supplies colours for horizon, twilight, zenith, sun, bounce and ground. Work first at the starting bend, the vault and the near bank. Check black levels under the gum and through the cloud layer. Test a night reflection with the aperture wide open.

## Reproduction

The checked-in assets suffice for normal builds. Run `npm ci`, then `npm run build`. Node and Python commands run from the root. `npm start` serves only dist. See [Desktop editions](desktop.md), [Asset catalogue](assets.md), [Testing](testing.md) and [Films](films.md) for optional tools and procedures. Keep full-size media outside Git when preparing a release.
