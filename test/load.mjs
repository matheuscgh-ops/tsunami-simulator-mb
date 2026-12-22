// Loads parts of the source without a browser
import { readFileSync } from 'node:fs';
import { shader } from '../build.mjs';
export const src = p => readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');
export function load(files, names, globals = {}) { // plain functions run at full speed; a vm context would make the wave solver 20 times slower
  const code = files.map(src).join('\n').replace(/\{\{(shaders\/[\w-]+\.glsl)\}\}/g, (_, p) => shader(p));
  return new Function(...Object.keys(globals), code + `\n;return {${names}}`)(...Object.values(globals));
}
export const solver = () => load(['sim/solver.js'], 'makeGrid,landCover,dragOf,valleyFlow,makeSolver,runScenario,applyQuake,quakeFault,makeFx,FRAME');
export function sites() {
  const text = src('app/10-sites.js').replace(/\{\{(data\/[\w-]+\.json)\}\}/g, (_, p) => src(p));
  return new Function('FRAME', 'FPM', 'nf', text + '\n;return SITES')(5, 12, v => String(Math.round(v * 10) / 10));
}
