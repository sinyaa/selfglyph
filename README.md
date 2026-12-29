# Selfglyph

A portable 3D form for an agent. A living book can turn a page when it speaks. A suspended crystal can pulse. Both receive the same event from their host.

![Six original forms in the reference renderer](docs/forms.png)

## Start the studio

Use Node.js 22.9 or newer. No account, server application or model is required.

```sh
npm ci
npm start
# Open http://127.0.0.1:4173
```

Edit a document, validate, orbit the result and try its states. Switch quality or open the crowd study for a shared-scene example. The studio runs locally. All sample JSON files are in [examples](examples).

## Install the npm packages

The [GitHub release](https://github.com/sinyaa/selfglyph/releases/tag/v1.0.0) provides all three tarballs. Download them to an empty project, then install them together.

```sh
npm install three@0.188.0 ./sinyaa-selfglyph-core-1.0.0.tgz ./sinyaa-selfglyph-three-1.0.0.tgz ./sinyaa-selfglyph-viewer-1.0.0.tgz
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

The browser suite writes local captures for six designs at three quality levels. JSON is the portable export in 1.0.0. The code and the supplied examples are MIT licensed. A host displaying an agent's own creation conveys no permission to remix it.
