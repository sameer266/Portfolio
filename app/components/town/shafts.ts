// Light you can see in the air: walks along each line of sight and asks the sun's own shadow map whether that bit of air is lit.
import * as THREE from "three"
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js"
import { U } from "./materials"

const REACH = 48
export class Shafts {
  readonly rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false })
  on = true
  private m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tDepth: { value: null }, tShadow: { value: null }, uNoise: U.noise, uTime: U.time, uFrame: U.frame, uInv: { value: new THREE.Matrix4() }, uShadow: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3() } },
    vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `varying vec2 v; uniform sampler2D tDepth, uNoise; uniform sampler2DShadow tShadow; uniform mat4 uInv, uShadow; uniform vec3 uEye, uSun; uniform float uTime, uFrame;
void main(){
  vec4 p = uInv * vec4(v * 2. - 1., texture2D(tDepth, v).r * 2. - 1., 1.); vec3 ray = p.xyz / p.w - uEye; float len = length(ray); ray /= len; len = min(len, ${REACH}.);
  // few steps, at other depths each frame: the frames are added up later, see resolve.ts
  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + uFrame * .618034), sum = 0., n = 12.;
  for (float i = 0.; i < n; i++) { float t = (i + jit) / n; t *= t; vec3 w = uEye + ray * len * t; vec4 s = uShadow * vec4(w, 1.); s.xyz /= s.w; float lit = all(greaterThan(s.xy, vec2(0.))) && all(lessThan(s.xy, vec2(1.))) ? texture(tShadow, vec3(s.xy, s.z - .0006)) : 1.; float air = exp(-max(w.y, 0.) * .07) * (.55 + .9 * texture2D(uNoise, w.xz * .03 + vec2(w.y * .05 - uTime * .006, uTime * .003)).a); sum += lit * air * 2. * sqrt(t) / n; }
  float c = dot(ray, uSun), g = .62, hg = (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5); gl_FragColor = vec4(vec3(sum * len / ${REACH}. * (.035 + .22 * min(hg, 3.5))), 1.);
}` })
  private quad = new FullScreenQuad(this.m)
  /** starts the slow part, building the shader, early: it then runs beside the downloads instead of holding up the first picture */
  warm(r: THREE.WebGLRenderer) { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m)); r.setRenderTarget(this.rt); r.compile(s, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); r.setRenderTarget(null) }
  setSize(w: number, h: number) { this.rt.setSize(Math.max(2, Math.round(w * 0.36)), Math.max(2, Math.round(h * 0.36))) }
  render(r: THREE.WebGLRenderer, depth: THREE.Texture, cam: THREE.PerspectiveCamera, sun: THREE.DirectionalLight) {
    const map = sun.shadow.map?.depthTexture; if (!map) return false; const u = this.m.uniforms; u.tDepth.value = depth; u.tShadow.value = map; u.uShadow.value.copy(sun.shadow.matrix); u.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); u.uEye.value.copy(cam.position); u.uSun.value.copy(sun.position).sub(sun.target.position).normalize()
    r.setRenderTarget(this.rt); this.quad.render(r); return true
  }
  dispose() { this.rt.dispose(); this.m.dispose(); this.quad.dispose() }
}
