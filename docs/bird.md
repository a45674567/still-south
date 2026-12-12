# A honeyeater at the edge of the track

The reference still shows a bird in the fork of a pale, crooked sapling. Seen from below, a sliver of yellow catches the light against otherwise quiet grey plumage. The original model translates that contrast into separate wing coverts, yellow flight feathers, a dark eye stripe, a white ear patch, a decurved bill and a narrow, split tail. The sapling deliberately leaves a window around the head. No part of the photograph is mapped onto the geometry.

For a portrait, stand about three and a half metres from the perch, facing the bird from the positive Z side. Bring up a long lens and hold still. Under 2.4 m, the bird lifts into a banking circuit. Leave more than 3 m of space and it returns to the same twig on a subsequent approach.

## Source and runtime

- `art/bird.blend` contains the editable bird, sapling, pivot hierarchy and Pigment attribute. Inspect the colour in material preview.
- `assets/bird.glb` contains five meshes with a combined 20,788 triangles. Honeyeater pivots at the twig. Crown, Port and Starboard turn around the neck and two shoulders. PaleSapling stays fixed.
- `src/bird.js` articulates the head, body and wings. A shallow nod and intermittent scanning continue while perched. The flight path is a fixed circuit, so choose a location clear of obstacles. It has no collision detection. The returned `point` follows the breast for autofocus.
- `tools/bird.py` builds both sources from deterministic profiles. Running it replaces the Blender document and GLB. Preserve any manual edits before rebuilding.

From the project root with Blender 4.3.2 and installed Node dependencies, run

```sh
blender --background --factory-startup --python-exit-code 1 --python tools/bird.py
node tools/bird-test.mjs
```

The test loads the actual GLB and simulates a visitor approaching and retreating. It checks the initial world position, departure, orbit, landing and position and rotation continuity over twelve simulated seconds.
