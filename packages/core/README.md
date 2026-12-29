# Selfglyph 1.1.0

The [schema](../packages/core/schema.json) defines the structural contract and all numeric ranges. Call validateAvatar for the additional graph, geometry and host budget checks. The original synthform 1.0.0 spelling is accepted and migrates to selfglyph. Unknown versions and fields fail closed.

Use right-handed meters with Y up and +Z forward. XYZ Euler angles are radians. Node transforms are relative to parent IDs. Omitted transforms are identity. Each document needs a name, a materials map and at least one visible mesh. Description is plain text. The optional uint32 seed defaults to zero. All V1 geometry is explicit.

Mesh nodes require a material ID. Colors are sRGB #RRGGBB. Controlled physical fields are metalness, roughness, emissive, emissiveIntensity and opacity. Four translucent meshes at most. A group has neither geometry nor material.

Use box, sphere, cylinder, cone, capsule, torus, octahedron or icosahedron for primitives. Tube paths interpolate centripetal Catmull–Rom points. Extrude closes its own simple 2D contour without holes. Omit a repeated endpoint, collinear corners and self intersections. Mesh uses flat XYZ positions, zero-based triangle index triples, optional normals and UV pairs. Missing normals are computed. Zero-area faces are rejected.

Time is seconds. Spin uses radians per second. Pulse, bob, sway, glow and oscillate use sinusoidal amplitude, frequency in Hz and optional phase in radians. Axes normalize to unit length. Oscillate chooses translation or rotation. At each step, base transforms are restored. Idle runs first, moving second, persistent state third and transient gesture last. Later writes to a channel win. Resting suppresses idle. Unmapped states safely do nothing. Locomotion modes are static, roll, walk, hover and glide. The host owns placement and collision.

Maximums are 128 KiB UTF-8 before and after normalization, 64 nodes, depth 8, 16 materials, 32 channels, 20,000 vertices and triangles, 32 mesh submissions. Profile overrides can tighten these. The runtime clamps every frame to 2.4 m above the anchor and 1.8 m horizontal diameter. Default target height is 1.5 m. Low and medium levels target 2,000 and 8,000 triangles. Unsimplifiable forms may display the neutral fallback. No scripts, external assets, keyframes or GLB support in this version.

## Surfaces in 1.1

| Field | Meaning and limits |
| --- | --- |
| `sweep.path` | 2–64 local XYZ points on a centripetal Catmull–Rom curve. Adjacent points must differ. The sweep has two flat caps. |
| `sweep.width` and optional `thickness` | One value per point, in local metres. Each is a radius in [0.001, 10]. The local cross section follows the tangent. |
| `sweep.profile` | `ellipse` uses thickness or defaults to equal radii. `circle` always uses equal radii. `ribbon` defaults to 9% thickness. |
| `sweep.twist` | Signed degrees over the entire path, −1080 to 1080. Zero by default. |
| `sweep.smoothness` | Low, medium (default) and high in lowercase request 8×16, 12×32 and 20×56 subdivisions. Length segments default to at least the number of spans. Override with `radialSegments` 4–32 and `tubularSegments` 4–128. |
| `metaball.balls` | 1–12 spheres with `center` XYZ and `radius` 0.01–5. Overlapping lobes merge. Keep small details close enough for the sampling grid. |
| `metaball.blend` and `resolution` | Smooth union distance as a fraction of the smallest radius, 0–1 (default 0.4). Each axis has 8–24 cells, default 16. At most four fields per avatar. Empty surfaces fail validation. Fine features may disappear at lower resolution. |
| `subdivision` | Supply `positions` and `indices` like mesh. Use consistent triangle winding and simple boundary loops. Loop subdivision performs 1–3 `iterations`, default 1, with 4× more faces per iteration. |
| `box.bevel` and `extrude.bevel` | Optional object with `radius` and 1–6 `segments` (default 3). Radius must be smaller than half the shortest edge and half the depth. On narrow concave extrusions use a smaller radius to avoid overlap. |
| `deform` | Animation on a mesh. The wave travels along a nonzero local `axis`, with transverse displacement, `amplitude` 0–0.2 m, `wavelength` 0.05–12 m, `frequency` 0.01–2 Hz and optional `phase` in radians. The last active track wins. Reduced motion keeps the rest surface. |
| `presentation.lod` | Optional pair of soft targets. `low` is 128–2,000 and `medium` is 128–8,000 triangles. Low may not exceed medium. The tier and host limits remain binding. |

Use [the seven examples](https://github.com/sinyaa/selfglyph/tree/main/examples) to compare paths and materials. All motion is declarative. No document supplies shader code or executable expressions.
