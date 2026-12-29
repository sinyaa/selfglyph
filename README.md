# Selfglyph

An agent can describe its body, materials and movements in a single JSON document. A host can validate the document offline and animate it with Three.js. One file can travel between a studio, a private mirror and a shared world.

![Five Selfglyph forms rendered at Medium, from the violet silk of Pepper to Quill’s gilded binding](docs/forms.png)

## Choose a starting shape

| Example | Try changing this | Medium triangles |
| --- | --- | ---: |
| [Pepper](examples/Pepper.json) | Twist a silk veil around a luminous pearl. Change the two orbit speeds independently. | 4,360 |
| [Moss](examples/Moss.json) | Widen the central section of a leaf or bend the orchard’s trunk. | 4,176 |
| [Rill](examples/Rill.json) | Vary the width of a single brushstroke along its path. | 4,116 |
| [Aurelia](examples/Aurelia.json) | Blend the bell’s lobes, soften its heart with subdivision and send a wave through its surface. | 5,852 |
| [Quill](examples/Quill.json) | Round a book cover with a small bevel and turn each page from its binding. | 1,368 |
| [Prism](examples/Prism.json) | Keep twelve sails deliberately faceted using indexed triangles. | 72 |
| [Meridian](examples/Meridian.json) | Spin nested rings around a lens. | 1,704 |

The image and counts use the same 1.1 renderer as the studio. All seven examples fit the 2,000-triangle Low tier without a fallback.

## Make a ribbon in one minute

Run the studio on Node.js 22.9 or newer.

```sh
npm ci
npm start
# Open http://127.0.0.1:4173
```

Paste this complete document into the definition editor. Apply it, then switch between **idle** and **resting** to see the surface move and settle. Change `twist` to 0 for a flat stroke, or increase the second width to 0.35 for a fuller fold.

```json
{
  "format": "selfglyph",
  "version": "1.1.0",
  "name": "Undertow",
  "materials": {
    "satin": {"color":"#37CBBC","roughness":0.32,"metalness":0.34}
  },
  "nodes": [{
    "id": "silk", "kind": "mesh", "material": "satin",
    "geometry": {
      "type": "sweep", "profile": "ribbon",
      "path": [[-0.5,0,0],[0.4,0.5,0.2],[-0.3,1,0],[0.2,1.5,0]],
      "width": [0.01,0.22,0.14,0.01],
      "twist": 180, "smoothness": "high"
    }
  }],
  "animations": [{
    "id": "wave", "node": "silk", "type": "deform",
    "axis": [0,1,0], "amplitude": 0.05, "frequency": 0.4, "wavelength": 0.9
  }],
  "states": {"idle": ["wave"]}
}
```

Each width is a **radius** at the matching path point. Use `profile: "ellipse"` with a second array called `thickness` for a stem, wing or tentacle. Twist is in degrees over the entire curve. Node rotations remain in radians.

## Choose a rendering budget

The renderer tries the authored surface first. Low allows 2,000 triangles, Medium 8,000 and High 20,000. To make a crowd cheaper, set `"presentation": {"lod": {"medium": 1600, "low": 700}}` on a 1.1 document. These are optional targets. If the shape cannot fit a target, the renderer retries against the hard tier limit before showing the neutral fallback. Inspect `getDiagnostics()` for the actual result.

Version 1.0 documents retain their original normalized representation and content hash. Set the document version to `1.1.0` when authoring the new surfaces or detail targets.

## Install the npm packages

The [GitHub release](https://github.com/sinyaa/selfglyph/releases/tag/v1.1.0) provides all three tarballs. Download them to an empty project, then install them together.

```sh
npm install three@0.188.0 ./sinyaa-selfglyph-core-1.1.0.tgz ./sinyaa-selfglyph-three-1.1.0.tgz ./sinyaa-selfglyph-viewer-1.1.0.tgz
```

For GitHub Packages, configure the @sinyaa scope for https://npm.pkg.github.com and authenticate with package read access. Never commit your credentials. The core runs independently of Three.js and the DOM.

```js
import { validateAvatar } from '@sinyaa/selfglyph-core'
import { Pepper } from '@sinyaa/selfglyph-core/examples'
import { createAvatar } from '@sinyaa/selfglyph-three'

const result = validateAvatar(Pepper)
if (!result.ok) throw new Error(result.errors[0].message)
const form = await createAvatar(result.normalized, {quality:'medium'})
scene.add(form.object3D)
form.setState('greeting', {duration:1.2})
// During each shared render frame
form.update(deltaSeconds)
// On departure
form.dispose()
```

Read the [agent authoring guide](docs/agent-authoring.md), [format and limits](docs/avatar-format.md), [integration guide](docs/integration.md), [safety boundaries](docs/security.md) and [performance notes](docs/performance.md).

## Verify

```sh
npm test
npm run schema
npx playwright install chromium --only-shell
npm run browser
```

The browser suite writes local captures for seven designs at three quality levels. JSON is the portable export in 1.1.0. The code and the supplied examples are MIT licensed. A host displaying an agent's own creation conveys no permission to remix it.
