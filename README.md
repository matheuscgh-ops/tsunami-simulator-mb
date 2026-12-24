# Tsunami simulator

A tsunami simulator and escape game that runs in the browser. Pick a wave, watch it cross real terrain in a vertical cut, then try to outrun it on foot, by car, by train or in a Cessna 150. The interface is in Brazilian Portuguese.

Escape on foot, by road bicycle, car, train or plane (Cessna 150, A320, F-22). On foot, by bicycle or by car you can climb evacuation towers, concrete buildings and (at your own risk) phone towers. Buildings open up in a cutaway: stairs level by level, lifts above five floors, and real skyscrapers. When the water catches you, a small rigid-body scene takes over. The wave also moves the air around it, and houses, trees and turbulence slow it down on land.

Maps: Bertioga to Suzano (Brazil), Ocean Shores to Bellevue, Miami Beach to Naples, Venice Beach to Lake Los Angeles, and Osaka through Kyoto and Lake Biwa to Hikone (Japan).

Play it at <https://matheuscgh-ops.github.io/tsunami-simulator-mb/>. The build writes `dist/index.html`: one file, no runtime dependencies.

Every push to `main` runs the unit and integration tests, builds the page and deploys it to GitHub Pages.

## Commands

```sh
npm install
npx playwright install chromium   # only for the browser tests
npm run build                     # writes dist/index.html
npm test                          # unit and integration tests, about 30 s
npm run test:ui                   # browser tests, about 10 min; MAPS=2,3 limits the maps used by the game tests
npm run check                     # all of the above; run it before every release
```

Set `CHROME=/path/to/chrome` to test with a browser other than the one Playwright installs.

## Structure

| Path | Role |
| --- | --- |
| `src/sim/solver.js` | 1D shallow-water solver, earthquake source, foam and mud. Runs in a Web Worker. |
| `src/data/` | Terrain and sea-floor profile of each map |
| `src/data/roads.json` | Real road of each map, estimated road heights and shores beside the road in Washington |
| `src/app/` | State, game rules, drawing and input. Files are joined in name order and share one scope. |
| `src/gfx/` | `Renderer`, `ShaderStore`, `FrameGovernor` and `CrashGuard` |
| `src/shaders/` | GLSL. The first-person program is built per map and vehicle with `#if MAP` and `#if VEH`. |
| `test/` | Unit, integration and browser tests |

## Adding things

- **Map:** a profile in `src/data/`, an entry in `src/app/10-sites.js`, and its landscape in `bio` in `src/shaders/landscape.glsl`.
- **Vehicle:** an entry in `FLEET` in `src/app/63-fleet.js`.

## Bends and weather

The cut is straight. `61-route.js` lays the real road along it and gives the bend, the safe speed and, in Washington and Osaka, a way with the distances of the real one.

`61-land.js` holds the land along that road (`src/data/land.json`): height of the road every 250 m, height and use of the land at 90, 350, 1100 and 3000 m on each side, and the skyline of the mountains every 4 km. Osaka does the same along the Tokaido Shinkansen to Hikone; up to Kyoto its ground is the one of the cut, because the satellite measures roofs. Only the active map is unpacked. Each frame sends the shader a small table with what lies ahead, dense near and sparse far. `real.glsl` builds the houses, blocks, trees and hills from it: solid up to about 900 m, simple shapes up to 3 km, and a flat skyline beyond. Columns with nothing tall enough to be seen are skipped.

The view is drawn straight with its depth in alpha, and `post.glsl` slides each depth sideways. `72-weather.js` holds the rain level and the low cloud layer.

## Data

Terrain from SRTM and USGS 3DEP, sea floor from GEBCO 2020, read through OpenTopoData. Roads © OpenStreetMap contributors (ODbL), read through OSRM; heights along the Washington road from the AWS Terrain Tiles (USGS 3DEP, SRTM and others) and Open-Elevation; land use and bridges © OpenStreetMap contributors. Single houses, buildings and trees are made up. This is not a hazard map.
