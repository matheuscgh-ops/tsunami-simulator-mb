// Puts the source tree together as one self-contained page. Use: node build.mjs [--test]
import { readFileSync as rd, writeFileSync as wr, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const root = dirname(fileURLToPath(import.meta.url)), src = p => rd(join(root, 'src', p), 'utf8');
export const shader = p => src(p).replace(/^\/\/#include (\S+)$/gm, (_, n) => shader(`shaders/${n}.glsl`)).replace(/^\s*\/\/(?!#).*\n/gm, '').trim();
const expand = t => t.replace(/\{\{(shaders\/[\w-]+\.glsl)\}\}/g, (_, p) => shader(p)).replace(/\{\{(data\/[\w-]+\.json)\}\}/g, (_, p) => src(p).trim()).replace(/\{\{(data\/[\w-]+\.webp)\}\}/g, (_, p) => rd(join(root, 'src', p)).toString('base64'));
export const GFX = ['frame-governor', 'crash-guard', 'shader-store', 'renderer', 'sources'];
export const AUDIO = ['sound-stage'];
// the special stage of Ocean City: its own closed scope, so that it cannot touch the rest of the game
export const OCEAN = ['plan', 'view', 'walk', 'stage'];
export const oceanCity = (test = false) => `const OceanCity = (() => {\n${OCEAN.map(f => src(`oceancity/${f}.js`)).join('\n')}\nreturn { open: openStage, isOpen: () => ST.open, resting: () => !live()${test ? ', ST, advance, begin, finish, at, wayOf, escape, compare, get eyes() { return eyes; }, get map() { return map; }' : ''} };\n})();`;
export const appFiles = () => readdirSync(join(root, 'src/app')).filter(f => f.endsWith('.js')).sort();
// everything the tests may look at, only in the test page
const HOOK = `window.T = { OceanCity, get shp() { return shp; }, set boltAt(v) { boltAt = v; bolt = 0; }, route, landZ, landOf, settled, gameOver, roundOver, seeUI, eyeKm, eyeOf, airAt, overLand, wx, qx, lookAt, bendAt, capAt, roadKm, longer, sight, bendNow, BEND, get tilt() { return tilt; }, rainLevel, skyMix, thick, aloft, CLOUD, SKIES, skyNow, set sky(v) { skyPick = v; }, set rain(v) { rainPick = v; }, SKY, ROADS, climbStep, get WR() { return WR; }, wreckStart, wreckStep, climbing, climbPress, climbRelease, climbWay, onWay, powerAt, shelters, nearShelter, goUp, goDown, upNow, gives, myFoot, balance, COCKPIT, swept, shore, edgeAt, depthAt, flowAt, wetOver, balNow, paceOf, stayPlan, downFor, frontSmooth, spans, footZ, spanAt, flatSpeed, bikePlan, runPlan, BIKE, waveGap, PLANES, flyOnce, newFlight, waveAir, flyStep, SoundStage, soundState, sound, get snd() { return snd; }, S, HUM, R3, guard, $, SITES, FLEET, get site() { return site; }, get n() { return n; }, get km() { return km; }, get z() { return z; }, get frames() { return frames; }, get res() { return res; }, get FL() { return FL; }, set FL(v) { FL = v; }, get GL() { return GL; }, get tubes() { return tubes; }, get cam() { return cam; }, get light() { return light; }, humanAt, waveGap, frontKm, waterTop, railZ, lin, povOn, viewNow, drawPov, drawTunnelGL, setHuman, loadSite, inTunnel, eyeKm, target, curvOn, sagOf, get dirty() { return dirty; }, set dirty(v) { dirty = v; } };`;
export function build({ test = false } = {}) {
  const [first, ...rest] = appFiles(), files = rest.map(f => src('app/' + f)); if (test) files[files.length - 1] = files.at(-1).trimEnd().replace(/\}$/, HOOK + '\n}');
  const app = expand([src('app/' + first), ...GFX.map(f => src(`gfx/${f}.js`)), ...AUDIO.map(f => src(`audio/${f}.js`)), oceanCity(test), ...files].join('\n')), sim = src('sim/solver.js');
  for (const [name, code] of [['solver', sim], ['app', app]]) new vm.Script(code, { filename: name + '.js' }); // stops here on a syntax error
  return src('page.html').replace('/*{{CSS}}*/', () => `${src('style.css').trim()}\n${src('oceancity/stage.css').trim()}`).replace('{{OCEAN}}', () => src('oceancity/stage.html').trim()).replace('/*{{SIM}}*/', () => sim).replace('/*{{APP}}*/', () => app);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const test = process.argv.includes('--test'), out = join(root, 'dist'); mkdirSync(out, { recursive: true }); const html = build({ test }); wr(join(out, test ? 'test.html' : 'index.html'), html); console.log(`${test ? 'test.html' : 'index.html'}: ${(html.length / 1024).toFixed(0)} KB`); }
