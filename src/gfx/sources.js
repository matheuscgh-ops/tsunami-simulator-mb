/** Shader text. The first-person program is built for one map and one vehicle at a time, so each one is small. */
const SHADERS = { cut: `{{shaders/cut.glsl}}`, view: `{{shaders/view.glsl}}`, tunnel: `{{shaders/tunnel.glsl}}`, post: `{{shaders/post.glsl}}` };
const VEHICLE = { foot: 0, rail: 1, road: 2, maglev: 3, plane: 4 };
const viewKey = (map, vehicle, light) => `view:${map}:${VEHICLE[vehicle]}:${light ? 1 : 0}`;
function shaderSource(key) {
  if (SHADERS[key] && key !== 'view') return SHADERS[key];
  const [, map, veh, light] = key.split(':').map(Number), def = { MAP: map, VEH: veh, OCT: light ? 3 : 4, WALK: light ? 34 : 64, REAL: (map === 1 || map === 4) && veh !== 4 ? 1 : 0, BRG: [2, 4].includes(map) ? 1 : 0, plc: map + '.', conif: map === 1 ? '1.' : '0.', deck: (veh === 4 ? 0 : veh) + '.', fly: veh === 4 ? '1.' : '0.' };
  return '#version 300 es\n' + Object.entries(def).map(([k, v]) => `#define ${k} ${v}`).join('\n') + '\n' + SHADERS.view;
}
