# Spacecraft models

From NASA 3D Resources (https://github.com/nasa/NASA-3D-Resources, https://science.nasa.gov/3d-resources/),
free for public use (NASA media usage guidelines: no endorsement implied).

Optimised with gltf-transform (Draco geometry, WebP textures): JWST and ISS simplified with meshoptimizer
(JWST 494k → 136k triangles, ISS 174k → 89k), Hubble/Voyager meshes joined and textures re-encoded.
At runtime they are re-centred, scaled to true size, oriented, recoloured where the file has no usable colours
(ISS, JWST) and merged by material (src/three/craftModels.js).

| file | source model |
| --- | --- |
| iss.glb | International Space Station (ISS) (B) — stray parts above the station dropped at load |
| hubble.glb | Hubble Space Telescope (A) |
| voyager.glb | Voyager Probe (B) |
| jwst.glb | James Webb Space Telescope (A) |

Re-create (originals in .texture-cache/craft/):
`npx @gltf-transform/cli optimize jwst.glb out.glb --compress draco --palette false --join true --weld true --simplify true --simplify-ratio 0.25 --simplify-error 0.002`;
ISS without dedup (keeps its 19 materials): `weld` → `simplify --ratio 0.5 --error 0.001` → `draco`;
Hubble/Voyager: `optimize … --compress draco --palette false --simplify false --texture-compress webp --texture-size 2048`.

Draco decoder in public/draco/ (from three.js, Apache-2.0).
