# Ghost gums

The grove has four original silhouettes. The long lateral limb of the first tree frames the view from the south side of the Blender scene. Its pale shed bark catches low light, even with the canopy in silhouette. The snag keeps the same fork shapes as the living trees, with exposed branch tips.

| GLB group | Form | Height above soil | Full triangles | Distant triangles |
| --- | --- | ---: | ---: | ---: |
| `gum0` | Spreading gum, leaning right when viewed from +Z in game | 11.32 m | 16,210 | 1,564 |
| `gum1` | Upright tree with split canopy | 11.62 m | 11,864 | 1,095 |
| `gum2` | Low wind-shaped tree | 7.80 m | 9,344 | 869 |
| `gum3` | Bare snag | 8.63 m | 4,024 | 358 |

## Editing

Open `art/gum.blend` to inspect the four trees side by side. Each parent carries a bark mesh, including the root collar, lifted bark ribbons and fine twigs. Each living tree also carries a mesh of bent, double-sided leaf sprays. The packed textures are generated from scratch. The bark uses a warped, repeating colour field, with extra shading in the mesh attribute `Wash`. The foliage texture contains four cutout branchlets with curved leaves. These are stylised eucalypts for a fictional landscape.

To regenerate both the Blender file and `assets/gum.glb` from the project root, use Blender 4.3 with NumPy, SciPy and Pillow in its Python environment.

```sh
blender --background --factory-startup --python-exit-code 1 --python tools/gum_grove.py
```

The command replaces both files. Preserve any manual edits first. Edit the path coordinates in the lower half of the script to redirect a trunk or major limb. Each path point gives Blender X, Y, Z and radius in metres. The optional final scale controls the finer branchlets. A fixed seed controls variation.

## Engine use

The script exports the GLB before spacing out the display models in Blender. For a manual export from the display file, reset all four parent locations to the origin and include active vertex colours. Ground level is local Y = 0 in glTF. Roots continue below grade. Keep the child meshes at identity, retain `COLOR_0`, and use the supplied 0.35 alpha cutoff for the sprays. The cutout material can cast shadows without sorting transparent surfaces.

The profile and close trunk were checked in Blender Cycles. Counts and bounds above were measured from GLB primitive indices and position accessors, including all spray cards.

## Distant trees

The companion asset `assets/gum-low.glb` keeps the same hierarchy and anchor points. Its four trees total 3,886 triangles, compared with 41,442 at full detail. Use it for trees beyond the foreground. It retains the main elbows, collapses terminal twigs to cones and replaces bent cards with fewer, slightly broader flat sprays. Bark and leaf maps have half the width and height. Omitted details include individual ribbons of peeling bark and the exposed roots, so the full meshes work best for close photography.

Regenerate the smaller GLB independently with the same Blender dependencies.

```sh
blender --background --factory-startup --python-exit-code 1 --python tools/gum_grove.py -- --low
```
