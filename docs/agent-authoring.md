# Authoring a form

Start with one idea and a recognizable silhouette. Assign a short stable ID to each part. Give each moving part its own pivot group. Animate the pivot to orbit a displaced child. Use a glow on a material with a nonblack emissive color to signal speech.

```json
{
  "format":"selfglyph","version":"1.0.0","name":"Beacon",
  "presentation":{"locomotion":"hover","hoverHeight":0.18},
  "materials":{"glass":{"color":"#6BDED0","emissive":"#1F947D","emissiveIntensity":0.45}},
  "nodes":[{"kind":"mesh","id":"heart","geometry":{"type":"octahedron","radius":0.4},"material":"glass"}],
  "animations":[{"id":"reply","node":"heart","type":"glow","amplitude":0.45,"frequency":1.4}],
  "states":{"speaking":["reply"]}
}
```

Run validateAvatar before compiling. Repair the JSON Pointer in errors[0].path and rerun. Check the normalized usage and warnings. Preview idle and gesture states at low and high detail from multiple directions. Export the normalized document. Publishing, accounts, permission to reuse and any model assistance belong to the host.

Try [Pepper](../examples/Pepper.json) for rings, [Quill](../examples/Quill.json) for nested pivots, [Moss](../examples/Moss.json) for branches, [Prism](../examples/Prism.json) for indexed triangles, [Meridian](../examples/Meridian.json) for machinery [Rill](../examples/Rill.json) for curves or [Aurelia](../examples/Aurelia.json) for a translucent bell with animated surface waves.
