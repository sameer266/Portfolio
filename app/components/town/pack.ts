// Makes the pictures small in memory without making them small on screen. A graphics card can read pictures that are packed in
// blocks of 4 x 4 points, at a quarter of the size. Ready-made files of that kind are several times bigger to download than WebP,
// so the packing is done here, by the graphics card itself, when a picture has arrived: BC7 (its mode 6) for colours, BC5 for
// surface normals, whose third part follows from the other two. Cards without these formats, as in most phones, keep the pictures as they are.
import * as THREE from "three"

const VS = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D uPic; uniform int uLevel; uniform bool uCurve; out uvec4 block;
vec4 P[16];
void take() { ivec2 at = ivec2(gl_FragCoord.xy) * 4, last = textureSize(uPic, uLevel) - 1; for (int i = 0; i < 16; i++) { vec4 c = clamp(texelFetch(uPic, min(at + ivec2(i & 3, i >> 2), last), uLevel), 0., 1.); if (uCurve) c.rgb = mix(c.rgb * 12.92, 1.055 * pow(max(c.rgb, 1e-6), vec3(1. / 2.4)) - .055, step(.0031308, c.rgb)); P[i] = c * 255.; } }`
/** colours: two end colours of 7 bits and a shared last bit each, and for every point one of 16 steps between them */
const COLOUR = `${HEAD}
const int W[16] = int[16](0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64);
void fit(vec4 e, out ivec4 q, out int p, out vec4 v) { float best = 1e9; for (int k = 0; k < 2; k++) { ivec4 a = clamp(ivec4(floor((e - float(k)) * .5 + .5)), 0, 127); vec4 b = vec4(a * 2 + k), d = b - e; float m = dot(d, d); if (m < best) { best = m; q = a; p = k; v = b; } } }
float steps(vec4 a, vec4 b, out int s[16]) { vec4 d = b - a; float l = max(dot(d, d), 1e-4), sum = 0.; for (int i = 0; i < 16; i++) { int g = clamp(int(dot(P[i] - a, d) / l * 15. + .5), 0, 15), at = g; float best = 1e9; for (int k = max(g - 1, 0); k <= min(g + 1, 15); k++) { vec4 r = floor((a * float(64 - W[k]) + b * float(W[k]) + 32.) / 64.) - P[i]; float m = dot(r, r); if (m < best) { best = m; at = k; } } s[i] = at; sum += best; } return sum; }
void put(inout uvec4 o, inout int at, uint v, int n) { int w = at >> 5, b = at & 31; o[w] |= v << b; if (b + n > 32) o[w + 1] |= v >> (32 - b); at += n; }
void main() {
  take(); vec4 mid = vec4(0.), lo = vec4(255.), hi = vec4(0.); for (int i = 0; i < 16; i++) { mid += P[i] / 16.; lo = min(lo, P[i]); hi = max(hi, P[i]); }
  mat4 C = mat4(0.); for (int i = 0; i < 16; i++) { vec4 d = P[i] - mid; C += outerProduct(d, d); }
  vec4 dir = hi - lo + .01; { vec4 g = C * dir; int big = 0; for (int k = 1; k < 4; k++) if (C[k][k] > C[big][big]) big = k; if (C[big][big] > 0.) dir = C[big]; } for (int k = 0; k < 5; k++) { vec4 n = C * dir; float l = length(n); if (l < 1e-6) break; dir = n / l; } dir /= max(length(dir), 1e-6);
  float a = 1e9, b = -1e9; for (int i = 0; i < 16; i++) { float t = dot(P[i] - mid, dir); a = min(a, t); b = max(b, t); }
  ivec4 q0, q1; int p0, p1, s[16]; vec4 v0, v1; fit(clamp(mid + dir * a, 0., 255.), q0, p0, v0); fit(clamp(mid + dir * b, 0., 255.), q1, p1, v1); float err = steps(v0, v1, s);
  for (int k = 0; k < 1; k++) { // with the steps known, the best ends for them can be worked out
    float aa = 0., ab = 0., bb = 0.; vec4 ax = vec4(0.), bx = vec4(0.); for (int i = 0; i < 16; i++) { float t = float(W[s[i]]) / 64., u = 1. - t; aa += u * u; ab += u * t; bb += t * t; ax += u * P[i]; bx += t * P[i]; }
    float det = aa * bb - ab * ab; if (abs(det) < 1e-3) break; ivec4 r0, r1; int o0, o1, z[16]; vec4 w0, w1; fit(clamp((ax * bb - bx * ab) / det, 0., 255.), r0, o0, w0); fit(clamp((bx * aa - ax * ab) / det, 0., 255.), r1, o1, w1);
    float e = steps(w0, w1, z); if (e >= err) break; err = e; q0 = r0; q1 = r1; p0 = o0; p1 = o1; s = z;
  }
  if (s[0] > 7) { ivec4 t = q0; q0 = q1; q1 = t; int u = p0; p0 = p1; p1 = u; for (int i = 0; i < 16; i++) s[i] = 15 - s[i]; }
  uvec4 o = uvec4(0u); int at = 0; put(o, at, 64u, 7); for (int k = 0; k < 4; k++) { put(o, at, uint(q0[k]), 7); put(o, at, uint(q1[k]), 7); } put(o, at, uint(p0), 1); put(o, at, uint(p1), 1); put(o, at, uint(s[0]), 3); for (int i = 1; i < 16; i++) put(o, at, uint(s[i]), 4); block = o;
}`
/** normals: x and y each by themselves, with 8 steps between their smallest and largest value */
const NORMAL = `${HEAD}
uvec2 one(int c) { float lo = 255., hi = 0.; for (int i = 0; i < 16; i++) { lo = min(lo, P[i][c]); hi = max(hi, P[i][c]); } uint a = uint(hi + .5), b = uint(lo + .5); uvec2 o = uvec2(a | (b << 8), 0u); if (a == b) return o;
  for (int i = 0; i < 16; i++) { int k = clamp(int((float(a) - P[i][c]) / float(a - b) * 7. + .5), 0, 7), at = 16 + i * 3; uint v = k == 0 ? 0u : k == 7 ? 1u : uint(k + 1); if (at < 32) { o.x |= v << at; if (at > 29) o.y |= v >> (32 - at); } else o.y |= v << (at - 32); } return o; }
void main() { take(); block = uvec4(one(0), one(1)); }`

export class Packer {
  private gl: WebGL2RenderingContext; private bc7: EXT_texture_compression_bptc | null; private bc5: EXT_texture_compression_rgtc | null; private made = new Map<string, WebGLProgram>(); private fine = new Set<WebGLProgram>(); private done = new Map<WebGLTexture, WebGLTexture>()
  constructor(private r: THREE.WebGLRenderer) { this.gl = r.getContext() as WebGL2RenderingContext; this.bc7 = this.gl.getExtension("EXT_texture_compression_bptc"); this.bc5 = this.gl.getExtension("EXT_texture_compression_rgtc"); if (this.bc7) this.start(COLOUR); if (this.bc5) this.start(NORMAL) }
  /** Windows takes seconds to translate these programs, so it starts while the files are still on their way */
  private start(fs: string) { const gl = this.gl, p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]] as const) { const q = gl.createShader(t)!; gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); gl.deleteShader(q) } gl.linkProgram(p); this.made.set(fs, p) }
  /** without waiting: is it done? */
  private ready(fs: string) { const p = this.made.get(fs); return !!p && !!this.gl.getExtension("KHR_parallel_shader_compile") && this.gl.getProgramParameter(p, 0x91b1 /* COMPLETION_STATUS_KHR */) }
  private good(fs: string) { const p = this.made.get(fs)!; if (!this.fine.has(p)) { if (!this.gl.getProgramParameter(p, this.gl.LINK_STATUS)) { console.warn("pictures stay unpacked:", this.gl.getProgramInfoLog(p)); this.bc7 = this.bc5 = null; return null } this.fine.add(p) } return p }
  /** a picture that has just arrived: packed at once if that is possible by now, otherwise left for all() */
  early(t: THREE.Texture, normal: boolean) { if (this.ready(normal ? NORMAL : COLOUR)) this.pack(t, normal) }
  /** uploads a picture if need be, then puts a packed one in its place. Must run before the scene is first drawn with it, or between two frames */
  pack(t: THREE.Texture, normal: boolean) {
    const { gl, r } = this, i = t.image as { width: number; height: number } | undefined, ext = normal ? this.bc5 : this.bc7; if (!i || !ext || t.type !== THREE.UnsignedByteType || i.width % 4 || i.height % 4 || i.width * i.height < 200000 || t.mipmaps?.length) return
    const p = this.good(normal ? NORMAL : COLOUR); if (!p) return
    r.initTexture(t); const kept = r.properties.get(t) as { __webglTexture: WebGLTexture }, old = kept.__webglTexture; if (!old) return; if ([...this.done.values()].includes(old)) return; const same = this.done.get(old); if (same) { gl.getError() /* three has just asked for the picture that is gone, as this one shares its file */; kept.__webglTexture = same; return }
    const srgb = t.colorSpace === THREE.SRGBColorSpace, format = normal ? this.bc5!.COMPRESSED_RED_GREEN_RGTC2_EXT : srgb ? this.bc7!.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT : this.bc7!.COMPRESSED_RGBA_BPTC_UNORM_EXT, w = i.width, h = i.height, levels = t.generateMipmaps ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1
    const room = gl.createTexture()!, f = gl.createFramebuffer()!, b = gl.createBuffer()!, v = gl.createVertexArray()!, neu = gl.createTexture()!
    gl.activeTexture(gl.TEXTURE0); for (const u of [gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL]) gl.pixelStorei(u, false)
    gl.bindTexture(gl.TEXTURE_2D, room); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, w / 4, h / 4); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, room, 0)
    gl.bindTexture(gl.TEXTURE_2D, neu); gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h, gl.STREAM_COPY); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
    for (const c of [gl.BLEND, gl.DEPTH_TEST, gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.CULL_FACE]) gl.disable(c); gl.colorMask(true, true, true, true); gl.useProgram(p); gl.bindVertexArray(v); gl.uniform1i(gl.getUniformLocation(p, "uPic"), 0); gl.uniform1i(gl.getUniformLocation(p, "uCurve"), srgb && !normal ? 1 : 0)
    for (let l = 0; l < levels; l++) {
      const lw = Math.max(1, w >> l), lh = Math.max(1, h >> l), bw = Math.ceil(lw / 4), bh = Math.ceil(lh / 4); gl.bindTexture(gl.TEXTURE_2D, old); gl.uniform1i(gl.getUniformLocation(p, "uLevel"), l); gl.viewport(0, 0, bw, bh); gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.readPixels(0, 0, bw, bh, gl.RGBA_INTEGER, gl.UNSIGNED_INT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindTexture(gl.TEXTURE_2D, neu); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, b); gl.compressedTexSubImage2D(gl.TEXTURE_2D, l, 0, 0, lw, lh, format, bw * bh * 16, 0); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null)
    }
    // the way it is read (repeat, smoothing, sharpness at a slant) stays the same; asking the card for it would mean waiting for it each time
    const W: Record<number, number> = { [THREE.RepeatWrapping]: gl.REPEAT, [THREE.ClampToEdgeWrapping]: gl.CLAMP_TO_EDGE, [THREE.MirroredRepeatWrapping]: gl.MIRRORED_REPEAT }, F: Record<number, number> = { [THREE.NearestFilter]: gl.NEAREST, [THREE.LinearFilter]: gl.LINEAR, [THREE.NearestMipmapNearestFilter]: gl.NEAREST_MIPMAP_NEAREST, [THREE.NearestMipmapLinearFilter]: gl.NEAREST_MIPMAP_LINEAR, [THREE.LinearMipmapNearestFilter]: gl.LINEAR_MIPMAP_NEAREST, [THREE.LinearMipmapLinearFilter]: gl.LINEAR_MIPMAP_LINEAR }, slant = gl.getExtension("EXT_texture_filter_anisotropic"), set = (k: number, v: number) => gl.texParameteri(gl.TEXTURE_2D, k, v)
    gl.bindTexture(gl.TEXTURE_2D, neu); set(gl.TEXTURE_WRAP_S, W[t.wrapS]); set(gl.TEXTURE_WRAP_T, W[t.wrapT]); set(gl.TEXTURE_MIN_FILTER, F[t.minFilter]); set(gl.TEXTURE_MAG_FILTER, F[t.magFilter]); if (slant && t.anisotropy > 1) set(slant.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(t.anisotropy, r.capabilities.getMaxAnisotropy()))
    gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteVertexArray(v); gl.deleteFramebuffer(f); gl.deleteBuffer(b); gl.deleteTexture(room); gl.deleteTexture(old); r.resetState(); this.done.set(old, neu); kept.__webglTexture = neu
  }
  /** every picture in the scene: packed where possible, and the copy in ordinary memory given back, except of those that are drawn from again later */
  async all(scene: THREE.Object3D, keep: THREE.Texture[], plain: THREE.Texture[], breathe: () => Promise<unknown>) {
    const found = new Map<THREE.Texture, boolean>(); scene.traverse((o) => { for (const m of [(o as THREE.Mesh).material].flat()) if (m) for (const [k, x] of Object.entries(m)) if (x instanceof THREE.Texture && x.image instanceof ImageBitmap) found.set(x, k === "normalMap") })
    let n = 0; for (const [t, normal] of found) { if (!plain.includes(t)) this.pack(t, normal); this.r.initTexture(t); if (++n % 4 === 0) await breathe() }
    const kept = new Set(keep.map((t) => t.source)); for (const t of found.keys()) { const i = t.source.data as ImageBitmap; if (kept.has(t.source) || !(i instanceof ImageBitmap)) continue; t.source.data = { width: i.width, height: i.height }; i.close() }
    for (const p of this.made.values()) this.gl.deleteProgram(p); this.made.clear(); this.done.clear()
  }
}
