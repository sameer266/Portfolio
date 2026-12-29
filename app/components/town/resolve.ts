// Turns the town, drawn at whatever size the machine can afford, into a full-size picture. Every frame is drawn a fraction of a
// pixel to one side and added to the frames before it, each moved to where it belongs now. Edges and leaves come out smooth, and
// a view that stands still becomes sharper than any single frame.
import * as THREE from "three"
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js"

const halton = (i: number, b: number) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b) } return r }
const ROUND = 32

export class Resolve {
  private a = target(); private b = target(); private n = 0; private fresh = true; private view = new THREE.Matrix4(); private keep = new THREE.Matrix4(); private keepInv = new THREE.Matrix4(); private jx = 0; private jy = 0
  private m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, tD: { value: null }, tH: { value: null }, uInv: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() }, uJ: { value: new THREE.Vector2() }, uLow: { value: new THREE.Vector2() }, uOut: { value: new THREE.Vector2() }, uFresh: { value: 1 } },
    vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `varying vec2 v; uniform sampler2D tC, tD, tH; uniform mat4 uInv, uPrev; uniform vec2 uJ, uLow, uOut; uniform float uFresh;
// very bright things count less, or the sun would crawl along every edge
vec3 squeeze(vec3 c){ if (!(c.r + c.g + c.b < 1e5)) c = vec3(0.); /* not a number: it must not stay in the picture */ c = clamp(c, 0., 60.); c /= 1. + max(c.r, max(c.g, c.b)); return vec3(dot(c, vec3(.25, .5, .25)), c.r - c.b, dot(c, vec3(-.5, 1., -.5))); }
vec3 release(vec3 y){ float t = y.x - y.z * .5, g = y.x + y.z * .5; vec3 c = max(vec3(t + y.y * .5, g, t - y.y * .5), 0.); return c / max(1. - max(c.r, max(c.g, c.b)), .016); }
// a soft-free lookup, so the picture does not blur each time it moves on
vec4 past(vec2 uv){ vec2 p = uv * uOut, c = floor(p - .5) + .5, f = p - c, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2, a = (c - 1.) / uOut, b = (c + w2 / w) / uOut, d = (c + 2.) / uOut;
  vec4 s = texture2D(tH, vec2(b.x, a.y)) * w.x * w0.y + texture2D(tH, vec2(a.x, b.y)) * w0.x * w.y + texture2D(tH, b) * w.x * w.y + texture2D(tH, vec2(d.x, b.y)) * w3.x * w.y + texture2D(tH, vec2(b.x, d.y)) * w.x * w3.y; return max(s / (w.x * w0.y + w0.x * w.y + w.x * w.y + w3.x * w.y + w.x * w3.y), 0.); }
void main(){
  vec2 lp = v * uLow + uJ, r = uOut / uLow; ivec2 c = ivec2(floor(lp)), top = ivec2(uLow) - 1; vec3 sum = vec3(0.), wide = vec3(0.), m1 = vec3(0.), m2 = vec3(0.); float ws = 0., ww = 0., near = 1., sure = 0., still = 1.;
  for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { ivec2 q = clamp(c + ivec2(i, j), ivec2(0), top); vec4 t = texelFetch(tC, q, 0); vec3 s = squeeze(t.rgb); still = min(still, t.a); vec2 d = vec2(q) + .5 - lp, o = d * r; float w = exp(-2.3 * dot(o, o)), x = exp(-1.6 * dot(d, d)); sum += s * w; ws += w; wide += s * x; ww += x; m1 += s; m2 += s * s; sure = max(sure, w); if ((i + j & 1) == 0) near = min(near, texelFetch(tD, q, 0).r); }
  vec3 now = (sum + wide * .03) / (ws + ww * .03); m1 /= 9.; vec3 dev = sqrt(max(m2 / 9. - m1 * m1, 0.));
  vec4 w4 = uInv * vec4(v * 2. - 1., near * 2. - 1., 1.), p = uPrev * vec4(w4.xyz / w4.w, 1.); vec2 u = p.xy / p.w * .5 + .5; float go = length((u - v) * uOut);
  if (uFresh > .5 || p.w <= 0. || any(lessThan(u, vec2(0.))) || any(greaterThan(u, vec2(1.)))) { gl_FragColor = vec4(release(wide / ww), .6 + sure); return; }
  // people and birds move by themselves (they leave alpha 0): what lies behind them in time is of no use there, nor where they just stood
  float had = texture2D(tH, u).a; if (!(had >= 0.)) had = 0.; float own = step(still, .5); if (own < .5 && had < .56) { gl_FragColor = vec4(release(wide / ww), .6 + sure); return; }
  vec4 h = past(u); if (!(h.a >= 0.)) h = vec4(0.); vec3 old = squeeze(h.rgb), e = dev * mix(1., mix(2.4, 1.15, min(1., go * .7)), 1. - own) + .003, kept = clamp(old, m1 - e, m1 + e); float off = length(old - kept) / (length(e) + .01);
  // leaves sway (alpha .75): a long memory would draw them out into strokes
  float leafy = (1. - own) * step(still, .9); e = mix(e, e * .6, leafy); kept = mix(kept, clamp(old, m1 - e, m1 + e), leafy);
  float age = min(had, mix(16., 7., min(1., go * .25))); age = mix(age, min(age, 3.), min(1., off * .5)); age = min(age, mix(99., 3.5, leafy)); float k = max(sure, .02);
  now = mix(wide / ww, now, (1. - own) * smoothstep(1., 5., age)); // with little to add up, a narrow look shows the grid of the small picture
  if (own > .5) { age = .4; k = max(sure, .25); } gl_FragColor = vec4(release(mix(kept, now, k / (age + k))), own > .5 ? .5 : age + k);
}` })
  private quad = new FullScreenQuad(this.m)
  setSize(w: number, h: number) { if (this.a.width === w && this.a.height === h) return; this.a.setSize(w, h); this.b.setSize(w, h); this.fresh = true }
  /** moves the view a part of a pixel; call after() once the town is drawn */
  before(cam: THREE.PerspectiveCamera, w: number, h: number) { this.n = (this.n % ROUND) + 1; this.jx = halton(this.n, 2) - 0.5; this.jy = halton(this.n, 3) - 0.5; this.keep.copy(cam.projectionMatrix); this.keepInv.copy(cam.projectionMatrixInverse); const e = cam.projectionMatrix.elements; e[8] -= (2 * this.jx) / w; e[9] -= (2 * this.jy) / h; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert() }
  after(cam: THREE.PerspectiveCamera) { cam.projectionMatrix.copy(this.keep); cam.projectionMatrixInverse.copy(this.keepInv) }
  render(r: THREE.WebGLRenderer, low: THREE.WebGLRenderTarget, colour: THREE.Texture, cam: THREE.PerspectiveCamera) {
    const u = this.m.uniforms; u.tC.value = colour; u.tD.value = low.depthTexture; u.tH.value = this.a.texture; u.uJ.value.set(this.jx, this.jy); u.uLow.value.set(low.width, low.height); u.uOut.value.set(this.a.width, this.a.height); u.uFresh.value = this.fresh ? 1 : 0; this.fresh = false
    u.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); u.uPrev.value.copy(this.view); this.view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    r.setRenderTarget(this.b); this.quad.render(r); [this.a, this.b] = [this.b, this.a]; return this.a.texture
  }
  dispose() { this.a.dispose(); this.b.dispose(); this.m.dispose(); this.quad.dispose() }
}
function target() { return new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }) }
