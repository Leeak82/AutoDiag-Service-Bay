# Asset licenses

The engine bays, cabins, undersides, fuse and relay panels, instrument faces, and customer figures in this project are original artwork.

The WebGL service bay is original procedural geometry: castings, bolts, hoses, and wiring looms built in code with `three.js` meshes and `MeshStandardMaterial`. No downloaded engine, vehicle, or tool mesh is in the repository. No Electude file, screenshot, trademark, or other copyrighted trainer asset is used.

`three.js` is an MIT-licensed library used only as a renderer. It is not game art.

| Asset | Where | License |
| --- | --- | --- |
| Bay, cabin, underside, and fuse-panel illustrations | `app/public/bays.js`, `app/public/scene.js` | Original work, project-owned. SVG remains the tap layer and the fallback when WebGL is unavailable. |
| Metal, rubber, plastic, glass, and LCD gradients | `app/public/materials.js` | Original work, project-owned |
| Meter, scan-tool, scope, and gauge chrome | `app/public/style.css`, `app/public/ui.js` | Original work, project-owned |
| Customer figures | `app/public/customers.js` | Original work, project-owned |
| Procedural 3D service bay | `app/public/bay3d.js` | Original work, project-owned |
| three.js renderer | `app/node_modules/three` | MIT, https://github.com/mrdoob/three.js |

CC0 and CC-BY model libraries (Poly Haven, Sketchfab downloadable CC models, Kenney, ambientCG) were checked as possible sources. No model from those libraries was imported, because a free mesh that matched each of these five powertrains, connectors, and test points closely enough to keep the diagnostic taps was not found without spending money. The bay is modeled in code instead. There is no CC-BY credit in the game because no CC-BY asset is shipped.
