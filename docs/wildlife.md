# Western greys

The adult in the first group rises to roughly 1.72 m at the ears. A feeding animal stays close to 0.70 m. It is often easier to photograph an individual from the side. Get low and give the rest of the group room. An animal startled just outside your viewfinder can warn its neighbours.

## Asset pipeline

`art/roo.blend` contains the original editable mesh, the Fur colour attribute, a Principled material and a twenty-bone armature. The Blender axes are +X forward and +Z up. The tail has a second pivot so the tip can settle independently. The wrist, shin and ear joints rotate separately. All postures are driven in `src/wildlife.js`. The source opens in the standing rest pose.

To regenerate both the Blender source and the GLB, run the following command from the project root with Blender 4.3.2. Save a separate copy of manual changes first, because the generator rebuilds the source file.

```sh
blender --background --factory-startup --python-exit-code 1 --python tools/roo.py
node tools/roo-test.mjs
```

`tools/roo.py` joins spline lofts and ellipsoids into one rigged mesh with a single material. Its profile rows record forward position, elevation, half-width, depth and lateral displacement in metres. The brush functions assign local colours in sRGB, then convert to linear values for storage. After saving the editable source, the generator decimates a duplicate to make a distance mesh using the same joint indices. The two meshes overlap in a generic GLB viewer. Hide GreyFar to inspect the full model.

| Mesh | Vertices | Triangles | Use |
| --- | ---: | ---: | --- |
| Grey | 4,440 | 8,744 | At close range |
| GreyFar | 802 | 1,456 | Beyond 32 m, returning to full detail inside 29 m |

Each animal draws one of these meshes. Materials and skeletons are per animal, geometry is shared. A short-range shadow grounds the paws and tail. Dust from recent landings shares a single pool of 32 particles.

## Behaviour and pose

Each herd has a home patch. Animals feed, watch, shift patch and flee, with feeding bouts lasting longer at night. The first individual starts upright. Others begin low. At 10 m a standing visitor draws attention, and at 6.8 m the group can flee. Crouching lowers those ranges to 5.4 m and 3.3 m. Nearby animals in the same group share the alarm. These ranges tune the photographic encounter and do not model field safety distances.

The movement planner samples a fan of landing directions, checking the midpoint and end against the world, rejecting abrupt height changes and avoiding other intended landings. A two-link leg solve locates the knee between hip and ankle in a local vertical plane. Each hop uses a compressed stance, parabolic airborne path, synchronized foot sweep and counter-swinging tail. Small head turns, breathing, nibbles and asymmetric ears continue between hops. The model follows the average slope across its length. Uneven ground can still intersect paws or tail. Animals do not test whether rocks block their view.

The array returned by `createWildlife` exposes ground positions, `userData.state` and a monotonically increasing `userData.landings` counter. The Node regression script loads the GLB, simulates forty seconds, checks alarm and crouch responses, samples deformed vertices in both levels of detail and verifies the four behaviour states. The test uses a flat surface and a boundary.
