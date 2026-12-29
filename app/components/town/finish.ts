// The last step, done in one go so the full-size picture is only written once: glow around bright things, film-like tones,
// a little sharpening, and the colours of the hour.
import * as THREE from "three"
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js"
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js"
import { U } from "./materials"

const TONES = `#include <tonemapping_pars_fragment>
vec3 film(vec3 c){ c = AgXToneMapping(c); return mix(1.055 * pow(max(c, 0.), vec3(.41666)) - .055, c * 12.92, vec3(lessThanEqual(c, vec3(.0031308)))); }`

export class Finish {
  readonly bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.1, 0.6, 1)
  private seed = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false })
  private copy = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null } }, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: "varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor = vec4(texture2D(t, v).rgb, 1.); }" }))
  readonly m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tFull: { value: null }, tGlow: { value: null }, toneMappingExposure: { value: 1 }, uFade: { value: 1 }, uNight: U.night, uDay: U.day, uSharp: { value: 1.15 }, uGlow: { value: 1 }, uSunP: { value: new THREE.Vector4() } },
    vertexShader: `varying vec2 vU; varying float vGl; uniform sampler2D tFull; uniform vec4 uSunP;
${TONES}
void main(){ vU = uv; vGl = 0.; if (uSunP.z > 0.) { for (int i = 0; i < 5; i++) { vec2 o = i == 0 ? vec2(0.) : vec2(i < 3 ? .012 : -.012, (i == 1 || i == 3) ? .02 : -.02); vec3 q = film(textureLod(tFull, clamp(uSunP.xy + o, .002, .998), 0.).rgb); vGl += smoothstep(.62, .88, dot(q, vec3(.4, .5, .1))) * .2; } vGl *= uSunP.z; } gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `varying vec2 vU; varying float vGl; uniform vec4 uSunP; uniform sampler2D tFull, tGlow; uniform float uFade, uNight, uDay, uSharp, uGlow;
${TONES}
// close to what the eye sees, but cheap to undo: sharpening in this space treats dark and bright edges alike
vec3 near(ivec2 p){ vec3 c = texelFetch(tFull, clamp(p, ivec2(0), textureSize(tFull, 0) - 1), 0).rgb * toneMappingExposure; return c / (c + .2); }
void main(){ ivec2 p = ivec2(gl_FragCoord.xy); vec3 c = near(p), n = near(p + ivec2(0, 1)), s = near(p - ivec2(0, 1)), e = near(p + ivec2(1, 0)), w = near(p - ivec2(1, 0)), lo = min(c, min(min(n, s), min(e, w))), hi = max(c, max(max(n, s), max(e, w)));
  c = clamp(c + (c - (n + s + e + w) * .25) * uSharp, max(lo - .03, 0.), min(hi + .03, .9985)); c = film(.2 * c / (1. - c) / toneMappingExposure + (uGlow > 0. ? texture2D(tGlow, vU).rgb : vec3(0.)));
  float l = dot(c, vec3(.3, .55, .15)); c = mix(vec3(l), c, mix(mix(1.05, 1.12, uDay), 1.08, uNight)); c = mix(c, c * c * (3. - 2. * c), .42); c *= mix(mix(mix(vec3(.95, .97, 1.07), vec3(1.02, 1.0, .965), smoothstep(.12, .7, l)), vec3(1.0, 1.0, .99), uDay), vec3(.96, .99, 1.06), uNight);
  if (vGl > 0.) { float q = length((vU - uSunP.xy) * vec2(uSunP.w, 1.)); c += (1. - c) * vec3(1., .46, .13) * vGl * (.15 * exp(-q * 3.4) + .24 * exp(-q * 13.)); }
  float d = length((vU - .5) * vec2(1.05, .9)); c *= 1. - smoothstep(.38, .95, d) * mix(mix(.32, .20, uDay), .55, uNight); gl_FragColor = vec4(c * uFade + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255., 1.); }` })
  private quad = new FullScreenQuad(this.m)
  setSize(w: number, h: number) { w = Math.max(8, Math.round(w * 0.26)); h = Math.max(8, Math.round(h * 0.26)); this.seed.setSize(w, h); this.bloom.setSize(w, h) }
  render(r: THREE.WebGLRenderer, full: THREE.Texture) {
    if (this.bloom.enabled) { (this.copy.material as THREE.ShaderMaterial).uniforms.t.value = full; r.setRenderTarget(this.seed); this.copy.render(r); this.bloom.render(r, this.seed, this.seed, 0, false) }
    const u = this.m.uniforms; u.tFull.value = full; u.uGlow.value = this.bloom.enabled ? 1 : 0; u.tGlow.value = this.bloom.renderTargetsHorizontal[0].texture; u.toneMappingExposure.value = r.toneMappingExposure; r.setRenderTarget(null); this.quad.render(r)
  }
  dispose() { this.seed.dispose(); this.bloom.dispose(); (this.copy.material as THREE.Material).dispose(); this.copy.dispose(); this.m.dispose(); this.quad.dispose() }
}
