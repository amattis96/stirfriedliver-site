/**
 * A pool of ink behind a card: a small fluid simulation (stable fluids, WebGL2) held to a shape.
 *
 * Ink enters where the pointer does and spreads behind the card until it shows as one stain around it.
 * The stain always wants to follow the card's outline (a signed distance), leaning towards the pointer;
 * the water carries it, so it lags, swells and curls when the pointer moves, then finds its shape again.
 * Because of that pull it stays in one piece: no splashes.
 *
 * One GL context serves every card and copies the result into the card's 2D canvas. Two pigments share
 * the water: the second gathers near the pointer and glazes the first (multiplied by day, screened by
 * night). Colours are read from CSS: `color` and `caret-color` of the canvas.
 *
 * Nothing loops: a pool is stepped while the ink moves, then it rests; when it has dried it is freed.
 */

const VERT = `#version 300 es
out vec2 uv;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); uv = p; gl_Position = vec4(p * 2. - 1., 0, 1); }`;

const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 uv; out vec4 o;
uniform sampler2D V, P, D; uniform vec2 px, size; uniform float dt, time;
uniform vec4 card; // half width, half height, corner (in canvas heights), reach of the water around the card
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
// Signed distance from the card's outline.
float away(vec2 p) {
  vec2 q = abs(p - size * .5) - card.xy + card.z;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - card.z;
}
`;

const PASSES = {
  // Water carries itself, breathes a little while the ink spreads, and is dragged by the pointer.
  velocity: `uniform vec4 stir; uniform vec2 pull;
float psi(vec2 p) { return .8 * noise(p * 6. + time * .4) + .4 * noise(p * 15. - time * .6); }
void main() {
  vec2 v = texture(V, uv - dt * texture(V, uv).xy / size).xy;
  vec2 p = uv * size, q = p - stir.xy; float e = .01, d = min(texture(D, uv).x, 1.);
  vec2 curl = vec2(psi(p + vec2(0, e)) - psi(p - vec2(0, e)), psi(p - vec2(e, 0)) - psi(p + vec2(e, 0))) / (2. * e);
  v += dt * d * curl * .16 * exp(-time * .9);
  v += pull * exp(-dot(q, q) / .045);
  o = vec4(v / (1. + dt * 2.4), 0, 0);
}`,
  divergence: `void main() {
  float r = texture(V, uv + vec2(px.x, 0)).x - texture(V, uv - vec2(px.x, 0)).x;
  float t = texture(V, uv + vec2(0, px.y)).y - texture(V, uv - vec2(0, px.y)).y;
  o = vec4(r / (2. * px.x * size.x) + t / (2. * px.y * size.y), 0, 0, 0);
}`,
  pressure: `float at(vec2 q) { return any(lessThan(q, vec2(0))) || any(greaterThan(q, vec2(1))) ? 0. : texture(P, q).x; }
void main() {
  vec2 h = px * size, w = 1. / (h * h);
  float s = (at(uv - vec2(px.x, 0)) + at(uv + vec2(px.x, 0))) * w.x + (at(uv - vec2(0, px.y)) + at(uv + vec2(0, px.y))) * w.y;
  o = vec4((s - texture(V, uv).x) / (2. * (w.x + w.y)), 0, 0, 0);
}`,
  project: `void main() {
  vec2 g = vec2(texture(P, uv + vec2(px.x, 0)).x - texture(P, uv - vec2(px.x, 0)).x, texture(P, uv + vec2(0, px.y)).x - texture(P, uv - vec2(0, px.y)).x);
  o = vec4((texture(V, uv).xy - g / (2. * px * size)), 0, 0);
}`,
  // The ink moves with the water and is drawn back to the stain: quickly where it is missing, slowly where it strayed.
  pigment: `uniform vec4 front, stir; // front: entry point, how far the ink has run, how open the stain is
void main() {
  vec2 d = texture(D, uv - dt * texture(V, uv).xy / size).xy;
  vec2 p = uv * size, c = size * .5, s = front.xy * 7.;
  float ragged = .65 * noise(p * 5. + s) + .35 * noise(p * 13. - s) - .5;
  vec2 to = (stir.xy - c) / card.xy, from = normalize((p - c) / card.xy + 1e-4), q = p - stir.xy;
  float lean = clamp(dot(from, to), -1., 1.), near = exp(-dot(q, q) / .05);
  float margin = card.w * (.33 + .34 * ragged + stir.z * (.17 * lean + .22 * near));
  margin *= 1. - .62 * smoothstep(.6, 1.05, (c.y - p.y) / card.y); // little below the card: text lives there
  margin = mix(-.05, margin, front.w);
  float stain = 1. - smoothstep(-.012, .012, away(p) - margin);
  stain *= 1. - smoothstep(-.05, .05, length(p - front.xy) + .16 * ragged - front.z);
  float load = mix(.16, .85, smoothstep(.2, .85, noise(p * 7. + s + 2.4 * noise(p * 4. - s))));
  vec2 want = stain * vec2(load, .42 * stir.z * exp(-dot(q, q) / .05));
  vec2 rate = mix(vec2(2.4), vec2(9., 4.), step(d, want));
  o = vec4(d + (want - d) * (1. - exp(-rate * dt)), 0, 0);
}`,
  // As watercolour dries it leaves a loaded rim, a paler body and some grain.
  paint: `uniform vec4 fade; uniform vec3 inkA, inkB; uniform float night;
void main() {
  vec2 d = texture(D, uv).xy, p = uv * size;
  vec2 body = 1. - exp(-2. * d), rim = smoothstep(.04, .14, d) * (1. - smoothstep(.14, .45, d));
  float grain = noise(p * 190.) * .6 + noise(p * 70.) * .4, bloom = noise(p * 9. + 4.);
  vec2 a = smoothstep(.012, .09, d) * (body * mix(.8, 1.05, bloom) + .24 * rim) * mix(.84, 1.06, grain);
  float edge = 1. - smoothstep(card.w * .72, card.w * .98, away(p));
  a = clamp(a * edge * fade.x * smoothstep(fade.z, fade.w, uv.y), 0., 1.);
  vec3 day = mix(vec3(1), inkA, a.x) * mix(vec3(1), inkB, a.y);
  vec3 dark = 1. - (1. - inkA * a.x) * (1. - inkB * a.y);
  o = vec4(mix(day, dark, night), 1);
}`,
};

type Pass = keyof typeof PASSES;
interface Tex { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number }
interface Program { id: WebGLProgram; at: Record<string, WebGLUniformLocation | null> }

const REST = 2.2; // seconds without change after which the water is still

/** Returns null where the browser cannot run it: the caller keeps the still wash. */
export function createInk() {
  const surface = document.createElement('canvas');
  const gl = surface.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' })!;
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    return s;
  };
  const programs = {} as Record<Pass, Program>;
  try {
    const vert = compile(gl.VERTEX_SHADER, VERT);
    for (const name of Object.keys(PASSES) as Pass[]) {
      const id = gl.createProgram()!;
      gl.attachShader(id, vert);
      gl.attachShader(id, compile(gl.FRAGMENT_SHADER, `${HEAD}\n${PASSES[name]}`));
      gl.linkProgram(id);
      if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(id) ?? 'link');
      const at: Program['at'] = {};
      for (const u of ['V', 'P', 'D', 'px', 'size', 'dt', 'time', 'front', 'stir', 'pull', 'fade', 'card', 'inkA', 'inkB', 'night']) at[u] = gl.getUniformLocation(id, u);
      programs[name] = { id, at };
    }
  } catch (e) {
    if (!gl.isContextLost()) console.warn('Ink disabled:', e);
    return null;
  }
  gl.bindVertexArray(gl.createVertexArray());

  const texture = (w: number, h: number, two = false): Tex => {
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, two ? gl.RG16F : gl.R16F, w, h);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
    for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fbo, w, h };
  };
  const free = (t: Tex) => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); };

  /* Drivers compile on first use, once per kind of target, and that can cost a second: get it done early. */
  const warm = () => {
    const probes = [texture(1, 1), texture(1, 1, true), texture(1, 1)]; // the last one stays bound, to be read
    for (const fbo of [null, probes[0].fbo, probes[1].fbo]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, 1, 1);
      for (const { id } of Object.values(programs)) { gl.useProgram(id); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    }
    gl.flush();
    probes.forEach(free);
  };

  let lost = false;
  const pools = new Set<{ step(dt: number): boolean }>();
  let frame = 0;
  let last = 0;
  const loop = (now: number) => {
    const dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000));
    last = now;
    if (!lost) pools.forEach((p) => { if (!p.step(dt)) pools.delete(p); });
    frame = pools.size && !lost ? requestAnimationFrame(loop) : 0;
  };
  const wake = (p: { step(dt: number): boolean }) => {
    pools.add(p);
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(loop); }
  };

  /** `margin`: how far the water reaches beyond the card, in CSS pixels; `bottom`: how far below the card it may show before it clears for the text. */
  const pool = (canvas: HTMLCanvasElement, margin: () => { side: number; bottom: number }) => {
    const ctx = canvas.getContext('2d')!;
    let w = 0, h = 0, side = 0, bottom = 0;
    let vel: [Tex, Tex] | undefined, prs: [Tex, Tex], dye: [Tex, Tex], div: Tex;
    let time = 0, still = 0, drying = false;
    let run = 0, open = 0; // how far the ink has run, how wide the stain is
    let entry = [0, 0], aim = [0, 0], at = [0, 0], pull = [0, 0];

    /** Any CSS colour to 0..1 channels, through one painted pixel. */
    let tints: number[][] = [];
    let night = 0;
    const tint = () => {
      const px = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
      const css = getComputedStyle(canvas);
      tints = [css.color, css.caretColor].map((c) => {
        px.fillStyle = c;
        px.fillRect(0, 0, 1, 1);
        return [...px.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((n) => n / 255);
      });
      night = css.mixBlendMode === 'screen' ? 1 : 0;
    };

    const fill = () => {
      ({ side, bottom } = margin());
      w = canvas.clientWidth; h = canvas.clientHeight;
      const scale = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
      const fit = (n: number): [number, number] => { const k = n / Math.sqrt(w * h); return [Math.round(w * k), Math.round(h * k)]; };
      const [a, b] = fit(112), [c, d] = fit(400);
      vel = [texture(a, b, true), texture(a, b, true)];
      prs = [texture(a, b), texture(a, b)];
      div = texture(a, b);
      dye = [texture(c, d, true), texture(c, d, true)];
      tint();
      
    };
    const close = () => {
      if (!vel) return;
      [...vel, ...prs, ...dye, div].forEach(free);
      vel = undefined;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    const pass = (name: Pass, to: Tex | null, tex: Partial<Record<'V' | 'P' | 'D', Tex>>, set?: (at: Program['at']) => void, dt = 0) => {
      const { id, at } = programs[name];
      gl.useProgram(id);
      let unit = 0;
      for (const [k, t] of Object.entries(tex)) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, t.tex);
        gl.uniform1i(at[k], unit++);
      }
      gl.uniform2f(at.px, 1 / vel![0].w, 1 / vel![0].h);
      gl.uniform2f(at.size, w / h, 1);
      gl.uniform1f(at.dt, dt);
      gl.uniform1f(at.time, time);
      gl.uniform4f(at.card, (w / 2 - side) / h, (h / 2 - side) / h, 34 / h, side / h);
      set?.(at);
      gl.bindFramebuffer(gl.FRAMEBUFFER, to?.fbo ?? null);
      gl.viewport(0, 0, to?.w ?? canvas.width, to?.h ?? canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const paint = () => {
      if (!vel) return;
      if (surface.width < canvas.width) surface.width = canvas.width;
      if (surface.height < canvas.height) surface.height = canvas.height;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clear(gl.COLOR_BUFFER_BIT);
      pass('paint', null, { D: dye[0] }, (at) => {
        gl.uniform4f(at.fade, Math.min(1, open * 1.8), 0, (side - bottom) / h, (side + 2) / h);
        gl.uniform3fv(at.inkA, tints[0]);
        gl.uniform3fv(at.inkB, tints[1]);
        gl.uniform1f(at.night, night);
      });
      ctx.globalCompositeOperation = 'copy';
      ctx.drawImage(surface, 0, surface.height - canvas.height, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    };

    const ease = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt));
    const self = {
      step(dt: number) {
        if (!vel) return false;
        time += dt; still += dt;
        run = ease(run, 1.75, 0.95, dt);
        open = ease(open, drying ? 0 : 1, drying ? 2.6 : 2.4, dt);
        at = at.map((v, i) => ease(v, aim[i], 5, dt)); // the stain follows the pointer with some lag
        if (drying && open < 0.02) { close(); return false; }

        const pointer = (u: Program['at']) => gl.uniform4f(u.stir, at[0], at[1], 1, 0);
        pass('velocity', vel[1], { V: vel[0], D: dye[0] }, (u) => {
          gl.uniform4f(u.stir, aim[0], aim[1], 1, 0);
          gl.uniform2f(u.pull, pull[0], pull[1]);
        }, dt);
        pull = [0, 0];
        vel.reverse();
        pass('divergence', div, { V: vel[0] });
        for (let i = 0; i < 18; i++) { pass('pressure', prs[1], { P: prs[0], V: div }); prs.reverse(); }
        pass('project', vel[1], { V: vel[0], P: prs[0] });
        vel.reverse();
        pass('pigment', dye[1], { V: vel[0], D: dye[0] }, (u) => {
          pointer(u);
          gl.uniform4f(u.front, entry[0], entry[1], run, open);
        }, dt);
        dye.reverse();
        paint();
        return drying || still < REST;
      },
    };

    const place = (x: number, y: number) => [x / h, 1 - y / h];

    return {
      /** Ink enters at (x, y), in CSS pixels from the canvas corner. If some is still wet, it just opens again. */
      pour(x: number, y: number) {
        if (lost) return;
        if (!vel || canvas.clientWidth !== w || canvas.clientHeight !== h) {
          close();
          fill();
          run = time = 0;
          open = 0.4;
          entry = at = place(x, y);
        }
        aim = place(x, y);
        still = -2.5; drying = false;
        wake(self);
      },
      /** The pointer drags the water and the stain leans after it. Positions and deltas in CSS pixels. */
      stir(x: number, y: number, dx: number, dy: number) {
        if (!vel || drying) return;
        const cap = (n: number) => Math.max(-0.5, Math.min(0.5, n));
        aim = place(x, y);
        pull = [cap(pull[0] + (dx / h) * 3.6), cap(pull[1] - (dy / h) * 3.6)];
        still = Math.min(still, 0);
        wake(self);
      },
      /** The stain draws back under the card and dries. */
      dry() { if (vel) { drying = true; wake(self); } },
      repaint() { if (vel) { tint(); paint(); } },
    };
  };

  return {
    pool,
    warm,
    onLost(run: () => void) { surface.addEventListener('webglcontextlost', () => { lost = true; run(); }); },
  };
}
