# Asset catalogue and reference study

## Source artwork

| Editable file | Published data | Pipeline |
|---|---|---|
| `art/karst.blend` | `assets/karst.glb`, `karst-low.glb` | [Weathered arch, pinnacles and stones](karst.md) |
| `art/gum.blend` | `assets/gum.glb`, `gum-low.glb` | [Bark, spray cutouts and four tree silhouettes](gum.md) |
| `art/roo.blend` | `assets/roo.glb` | [Western grey, skinned near and distant models](wildlife.md) |
| `art/bird.blend` | `assets/bird.glb` | [Honeyeater, articulated wings and sapling](bird.md) |
| `src/land.js`, `math.js` | Generated at startup | Sand, mountains, grasses, reed beds, water plane, lamp and plate camera |
| `src/light.js`, `film.js` | Generated at startup | Sky, wind, dust motes, distant birds, film response and lens |
| `tools/soundscape.py` | `assets/sound.mp3`, `sound.json` | [Score, foley and ambience](sound.md) |

The four Blender documents are originals for this game. Blender 4.3.2 authored the GLBs. The environmental surfaces and small props listed as generated are authored in code. Their source is the generator. Save hand edits separately before running a Blender generator, which rewrites the corresponding output. Animal movement runs in the game using joints and behavioural state.

## Looking at the reference

The large uploaded Blender source could not be transferred into the build environment. No source meshes, materials or animation curves were extracted. A related rendered 10-second, 240-frame ident and key stills in the existing AndréDJ Anthology site project were reviewed visually during the later art pass. The camera follows a hopping animal across ivory ridges of sand, passes close between tall eroded pillars and tilts into a blue sky. Long shadows darken into a thin amber horizon. The last frames place the Cross in open space above a band of silhouettes. The resulting white pan in the game uses variable-width ripples, narrow limestone pairs, an open run for the mob and a sightline above the stones.

The [public photographs of André de Jager](https://www.instagram.com/andredjcreative/) informed a second set of choices. The Perth Hills aurora suggested rose light over dark ground. The bird framed by a pale fork inspired a small honeyeater model and a vertical crop. The waterfall portraits suggested using close foreground foliage to separate subjects from the background. No Instagram image, private reference film, logo or original Blender file is included.

![The small subject in the fork](stills/03-In-the-branches.jpg)

## External resources

- Star atlas credit goes to NASA’s Scientific Visualization Studio, Ernie Wright, [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/), using Gaia and Hipparcos data. `tools/sky.sh` encodes the 4096 × 2048 equatorial EXR for local use. The sky is art directed, with exaggerated Crux highlights and a fixed rotation. It is unsuitable for real navigation.
- Three.js r180, including the GLTFLoader and Reflector helpers, is distributed under the [MIT licence](licenses/three.txt).
- [Cormorant Garamond](licenses/cormorantgaramond.txt) and [DM Sans](licenses/dmsans.txt) are locally subset font files under the SIL Open Font License. The game includes the licence texts.
