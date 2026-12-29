# Performance sample

Measured on Windows with an Intel Core i9-10900K running headless Chromium 161.0.8219.4 using ANGLE SwiftShader software WebGL. Three.js 0.188.0. One shared scene, all forms visible, up to seven alternating 1.1 documents. The frame sample counts animation frames over at least 1.3 seconds. Compilation includes validation and hashing, excluding the first GPU draw.

| Forms | Quality | Pixel size | Frames/s | Draw calls | Build ms |
|---:|---|---|---:|---:|---:|
| 6 | high | 1170 × 780 | 57.0 | 89 | 19.2 |
| 25 | medium | 1050 × 1050 | 50.9 | 392 | 85.1 |
| 10 | low | 750 × 300 | 56.2 | 162 | 41.4 |

These are short standalone desktop samples. They do not establish physical mobile or full-world frame rates. The low-tier path needs validation on target handheld hardware. The disposal test creates 100 distinct instances, switches levels and confirms zero cache references after cleanup. This tests resource ownership and does not measure driver memory directly.

Run npm run browser locally to repeat and view the PNG contact sheets and individual quality-level captures in artifacts.
