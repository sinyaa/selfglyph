# Integration

Use ES modules and one Three.js 0.188.x engine instance. TypeScript projects can install matching @types/three. The core package uses no dependencies. The browser needs a secure context or loopback for Web Crypto.

createAvatar validates, computes a content hash of normalized JSON with sorted object keys, and returns an independent instance. Use safeAvatar when a neutral fallback is preferable. compileAvatar is a synchronous uncached path. The application places object3D, calls setMotion with moving and speed, calls setState with an optional intensity or transient duration, advances update(seconds) once per frame and disposes on exit. Timesteps clamp at 250 ms. getBounds returns local dimensions, bottom, top and nameplate height. getDiagnostics reports compiled costs and active channels. Use setQuality to swap geometry while retaining placement. See [the crowd sample](../examples/crowd.mjs).

The optional viewer mounts a single standalone canvas.

```js
import { mountViewer } from '@sinyaa/selfglyph-viewer'
const view = mountViewer(canvas, {quality:'medium'})
await view.load(definition)
view.setState('speaking')
view.turn(.35)
const png = view.capture(384)
view.pause()
view.dispose()
```

Give the canvas explicit CSS width and height. Arrow keys orbit, plus and minus zoom, Home resets. Invisible canvases suspend rendering. The viewer releases the WebGL context on disposal. Reuse one viewer for successive forms and avoid a canvas per guest card.
