/** Compiles programs without making the page wait, and keeps each one for reuse. */
class ShaderStore {
  static VERTEX = '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}';
  constructor(gl) { this.gl = gl; this.parallel = gl.getExtension('KHR_parallel_shader_compile'); this.map = new Map(); }
  has(key) { return this.map.has(key); }
  /** Starts compiling and returns at once. Asking for the result here would freeze the page until it is done. */
  request(key, source) {
    if (this.map.has(key)) return this.map.get(key);
    const g = this.gl, p = g.createProgram(), add = (type, src) => { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); g.attachShader(p, s); return s; };
    const e = { key, state: 'compiling', age: 0, t0: performance.now(), program: p, parts: [add(g.VERTEX_SHADER, ShaderStore.VERTEX), add(g.FRAGMENT_SHADER, source())], u: null, error: '' };
    g.linkProgram(p); g.flush(); this.map.set(key, e); return e;
  }
  /** Moves a program forward; call once per frame. */
  poll(e) {
    if (e.state !== 'compiling') return e.state; const g = this.gl; e.age++;
    if (this.parallel ? !g.getProgramParameter(e.program, this.parallel.COMPLETION_STATUS_KHR) : e.age < 3) return e.state;
    if (g.getProgramParameter(e.program, g.LINK_STATUS)) {
      e.u = {}; for (let i = g.getProgramParameter(e.program, g.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = g.getActiveUniform(e.program, i).name.replace(/\[0\]$/, ''); e.u[n] = g.getUniformLocation(e.program, n); }
      e.state = 'ready';
    } else if (!g.isContextLost()) { e.error = e.parts.map(s => g.getShaderInfoLog(s)).join('') || g.getProgramInfoLog(e.program); e.state = 'failed'; g.deleteProgram(e.program); }
    if (e.state !== 'compiling') { for (const s of e.parts) g.deleteShader(s); e.parts = []; }
    return e.state;
  }
  pollAll() { for (const e of this.map.values()) if (e.state === 'compiling') this.poll(e); }
  get(key) { const e = this.map.get(key); return e?.state === 'ready' ? e : null; }
}
