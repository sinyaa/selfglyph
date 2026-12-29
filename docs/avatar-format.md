# Selfglyph 1.0.0

The [schema](../packages/core/schema.json) defines the structural contract and all numeric ranges. Call validateAvatar for the additional graph, geometry and host budget checks. The original synthform 1.0.0 spelling is accepted and migrates to selfglyph. Unknown versions and fields fail closed.

Use right-handed meters with Y up and +Z forward. XYZ Euler angles are radians. Node transforms are relative to parent IDs. Omitted transforms are identity. Each document needs a name, a materials map and at least one visible mesh. Description is plain text. The optional uint32 seed defaults to zero. All V1 geometry is explicit.

Mesh nodes require a material ID. Colors are sRGB #RRGGBB. Controlled physical fields are metalness, roughness, emissive, emissiveIntensity and opacity. Four translucent meshes at most. A group has neither geometry nor material.

Use box, sphere, cylinder, cone, capsule, torus, octahedron or icosahedron for primitives. Tube paths interpolate centripetal Catmull–Rom points. Extrude closes its own simple 2D contour without holes or bevels. Omit a repeated endpoint, collinear corners and self intersections. Mesh uses flat XYZ positions, zero-based triangle index triples, optional normals and UV pairs. Missing normals are computed. Zero-area faces are rejected.

Time is seconds. Spin uses radians per second. Pulse, bob, sway, glow and oscillate use sinusoidal amplitude, frequency in Hz and optional phase in radians. Axes normalize to unit length. Oscillate chooses translation or rotation. At each step, base transforms are restored. Idle runs first, moving second, persistent state third and transient gesture last. Later writes to a channel win. Resting suppresses idle. Unmapped states safely do nothing. Locomotion modes are static, roll, walk, hover and glide. The host owns placement and collision.

Maximums are 128 KiB UTF-8 before and after normalization, 64 nodes, depth 8, 16 materials, 32 channels, 20,000 vertices and triangles, 32 mesh submissions. Profile overrides can tighten these. The runtime clamps every frame to 2.4 m above the anchor and 1.8 m horizontal diameter. Default target height is 1.5 m. Low and medium levels target 2,000 and 8,000 triangles. Unsimplifiable forms may display the neutral fallback. No scripts, external assets, keyframes or GLB support in this version.
