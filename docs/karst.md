# Salt and shell

The stone library is original work for Still South. It imagines a remnant sea arch standing among calcarenite pinnacles on a retreating coastline in Western Australia. The arch has a raised left shoulder, a low saddle over the opening and two smaller windows on the right. Those breaks in the silhouette keep it identifiable at dusk. Each pinnacle has a different erosion profile, from a hard cap balanced on a narrow stem to two columns sharing a foot.

## Editing and export

Open `art/karst.blend` in Blender 4.3 or later. The nine models form a small landscape with a preview camera, light and sand plane. The camera faces the taller shoulder of the arch from the old shoreline. The ground cuts through the feet of the rocks to make slope placement easier. Select a rock and use local view to inspect the whole mesh. Use vertex painting on the **Shell** point colour attribute to retouch the pigment. Keep asset names intact and preserve their origins at sand level.

To publish edits from the saved scene, run this from the repository root.

```sh
blender -b art/karst.blend -P tools/karst.py -- --export-only
```

The script exports the named rock meshes to `assets/karst.glb` and the eight smaller rock variants to `assets/karst-low.glb`. The distance models share the originals’ object names, origins and bounds. Staging translations, camera, light and plane stay in Blender. The scene in the GLB contains separate unparented Y-up meshes at the origin, ready to instance. The preferred angle on the arch is from positive Z looking down negative Z. All dimensions are in metres.

To regenerate the entire library from scratch, use this command. **This replaces the Blender file and both GLBs.** Save any hand edits separately first.

```sh
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/karst.py
```

Blender's bundled Python and NumPy suffice. For a small Cycles proof, append `-- --proof` to the generation command. The resulting `karst.png` is written beside the repository.

## Meshes

| Name | Visible height | Depth below sand | Triangles | Distance triangles |
| --- | ---: | ---: | ---: | ---: |
| arch | 14.78 | 1.56 | 27,500 | — |
| spire0 | 5.83 | 0.66 | 3,810 | 300 |
| spire1 | 4.59 | 0.66 | 3,400 | 280 |
| spire2 | 3.29 | 0.66 | 3,150 | 240 |
| spire3 | 2.55 | 0.67 | 2,410 | 190 |
| spire4 | 1.58 | 0.67 | 2,130 | 156 |
| stone0 | 1.30 | 0.74 | 1,320 | 104 |
| stone1 | 0.90 | 0.40 | 960 | 72 |
| stone2 | 0.48 | 0.26 | 660 | 52 |

Run `node tools/karst-test.mjs` after installing the project dependencies. This loads both GLBs in Three.js, checks their attributes and matching bounds, and casts rays through an eight-metre-wide walking corridor. The supplied arch has 9.71 m of clearance at its centre.

## How the rocks are made

The script carves an implicit volume with a sloping mineral bed, a worn vault, narrow openings, buttresses and layers of harder and softer rock. Spatial noise at several scales erodes the profile and leaves irregular ribs and pockets. A surface net extracts the skin. Saddle checks resolve ambiguous contacts before smoothing and triangle reduction.

A near-field visibility bake tests 36 directions around every vertex. The trapped light in pits, silt near the foot, streaks of oxidised minerals and pale calcite deposits are encoded together in `COLOR_0`. Preserve this attribute and the authored normals when instancing. The material uses white base colour with high roughness and needs no bitmap textures or external compression decoder.
