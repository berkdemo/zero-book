/**
 * What happens between the lit scene and the screen: contact shade, soft focus, glow, tone and grade.
 * One HDR target, a few small passes. The scope picture skips all of it except the shared grade.
 */

import * as THREE from "three";
import type { SMAAPass } from "three/examples/jsm/postprocessing/SMAAPass.js";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

export interface PostOptions {
  /** Samples of the contact-shade pass. 0 turns it off. */
  ao: number;
  msaa: number;
  /** Smooths the edges that multisampling cannot see: cut-out leaves, wire, glints. */
  smaa?: boolean;
}

/** Film-like finish after tone mapping: a little contrast, warm lights, cool shade. */
export const GRADE_GLSL = /* glsl */ `
vec3 zbGrade(vec3 c) {
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 1.08);
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.22);
  c *= mix(vec3(0.965, 0.99, 1.04), vec3(1.025, 1.0, 0.96), smoothstep(0.05, 0.75, l));
  return clamp(c, 0.0, 1.0);
}`;

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const DEPTH_GLSL = /* glsl */ `
uniform sampler2D tDepth;
uniform mat4 uInverse;
vec3 viewAt(vec2 uv) {
  vec4 p = uInverse * vec4(vec3(uv, texture2D(tDepth, uv).r) * 2.0 - 1.0, 1.0);
  return p.xyz / p.w;
}`;

function pass(fragmentShader: string, uniforms: Record<string, THREE.IUniform>, defines = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false });
}

export class Post {
  private main: THREE.WebGLRenderTarget;
  private shade: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private glow: THREE.WebGLRenderTarget[];
  private quad = new FullScreenQuad();
  private aoMat: THREE.ShaderMaterial;
  private aoBlur: THREE.ShaderMaterial;
  private bright: THREE.ShaderMaterial;
  private blur: THREE.ShaderMaterial;
  private finish: THREE.ShaderMaterial;
  private smaa: SMAAPass | null = null;
  private gone = false;
  /** The finished picture, read back from the canvas: its tone and grade are already in it, as edges are judged by eye. */
  private done: THREE.FramebufferTexture | null = null;

  constructor(
    private renderer: THREE.WebGLRenderer,
    private opt: PostOptions,
  ) {
    if (opt.smaa) {
      // It carries two lookup pictures, so only the presets that use it fetch it.
      void import("three/examples/jsm/postprocessing/SMAAPass.js").then(({ SMAAPass: Pass }) => {
        if (this.gone) return;
        this.smaa = new Pass();
        this.smaa.renderToScreen = true;
      }, () => {
        // The line broke or the page is leaving. The picture goes on without smoothed edges.
      });
    }
    const hdr = { type: THREE.HalfFloatType, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: opt.msaa });
    this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.shade = [new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false })];
    this.glow = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, hdr));
    const depth = { tDepth: { value: this.main.depthTexture }, uInverse: { value: new THREE.Matrix4() } };

    this.aoMat = pass(
      /* glsl */ `
      varying vec2 vUv;
      uniform vec2 uTexel;
      uniform vec2 uProject;
      ${DEPTH_GLSL}
      void main() {
        vec3 p = viewAt(vUv);
        if (p.z < -70.0) { gl_FragColor = vec4(1.0); return; }
        // Normal from the nearer neighbour on each axis, so edges do not smear.
        vec3 l = viewAt(vUv - vec2(uTexel.x, 0.0)), r = viewAt(vUv + vec2(uTexel.x, 0.0));
        vec3 d = viewAt(vUv - vec2(0.0, uTexel.y)), u = viewAt(vUv + vec2(0.0, uTexel.y));
        vec3 dx = abs(l.z - p.z) < abs(r.z - p.z) ? p - l : r - p;
        vec3 dy = abs(d.z - p.z) < abs(u.z - p.z) ? p - d : u - p;
        vec3 n = normalize(cross(dx, dy));
        float radius = 0.42;
        vec2 reach = min(radius * uProject / -p.z, vec2(0.12));
        float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
        float sum = 0.0;
        for (int i = 0; i < SAMPLES; i++) {
          float t = (float(i) + 0.5) / float(SAMPLES);
          float a = float(i) * 2.39996 + spin;
          vec3 v = viewAt(vUv + vec2(cos(a), sin(a)) * reach * t) - p;
          float vv = dot(v, v);
          sum += max(0.0, dot(v, n) - 0.012 - 0.0012 * -p.z) / (vv + 0.006) * max(0.0, 1.0 - vv / (radius * radius)) * t;
        }
        float ao = 1.0 - min(0.85, sum * 0.62 / float(SAMPLES));
        gl_FragColor = vec4(vec3(mix(ao, 1.0, smoothstep(35.0, 70.0, -p.z))), 1.0);
      }`,
      { ...depth, uTexel: { value: new THREE.Vector2() }, uProject: { value: new THREE.Vector2() } },
      { SAMPLES: Math.max(1, opt.ao) },
    );
    this.aoBlur = pass(
      /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D tMap;
      uniform vec2 uTexel;
      ${DEPTH_GLSL}
      void main() {
        float z = viewAt(vUv).z, sum = 0.0, total = 0.0;
        for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) {
          vec2 at = vUv + vec2(x, y) * uTexel;
          float w = max(0.001, 1.0 - abs(viewAt(at).z - z) * 6.0 / (1.0 - z * 0.12));
          sum += texture2D(tMap, at).r * w;
          total += w;
        }
        gl_FragColor = vec4(vec3(sum / total), 1.0);
      }`,
      { ...depth, tMap: { value: null }, uTexel: { value: new THREE.Vector2() } },
    );
    this.bright = pass(
      /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D tMap;
      uniform vec2 uTexel;
      vec3 tap(vec2 o) { return min(texture2D(tMap, vUv + o * uTexel).rgb, vec3(9.0)); }
      void main() {
        vec3 c = (tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0))) * 0.25;
        float l = max(c.r, max(c.g, c.b));
        gl_FragColor = vec4(c * smoothstep(1.1, 2.6, l), 1.0);
      }`,
      { tMap: { value: null }, uTexel: { value: new THREE.Vector2() } },
    );
    this.blur = pass(
      /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D tMap;
      uniform vec2 uStep;
      void main() {
        vec3 c = texture2D(tMap, vUv).rgb * 0.2270;
        c += (texture2D(tMap, vUv + uStep * 1.3846).rgb + texture2D(tMap, vUv - uStep * 1.3846).rgb) * 0.3162;
        c += (texture2D(tMap, vUv + uStep * 3.2308).rgb + texture2D(tMap, vUv - uStep * 3.2308).rgb) * 0.0703;
        gl_FragColor = vec4(c, 1.0);
      }`,
      { tMap: { value: null }, uStep: { value: new THREE.Vector2() } },
    );
    this.finish = pass(
      /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D tMap, tShade, tGlowA, tGlowB;
      uniform vec2 uTexel;
      uniform float uSoftAll;
      uniform float uSoftNear;
      uniform float uSoftFar;
      uniform float uFocus;
      uniform float uGlow;
      ${DEPTH_GLSL}
      ${GRADE_GLSL}
      vec3 lit(vec2 uv) {
        vec3 c = min(texture2D(tMap, uv).rgb, vec3(24.0));
        #ifdef WITH_AO
          c *= texture2D(tShade, uv).r;
        #endif
        return c;
      }
      void main() {
        float z = -viewAt(vUv).z;
        // Circle of confusion in pixels. Through the scope the eye lets go of everything around the tube.
        float coc = uSoftAll + uSoftNear * clamp((uFocus * 0.6 - z) / uFocus, 0.0, 1.0) + uSoftFar * smoothstep(uFocus * 2.0, uFocus * 14.0, z);
        vec3 c = lit(vUv);
        if (coc > 0.35) {
          float total = 1.0;
          for (int i = 1; i < 22; i++) {
            float r = sqrt(float(i) / 22.0) * coc;
            float a = float(i) * 2.39996;
            vec2 at = vUv + vec2(cos(a), sin(a)) * r * uTexel;
            // A sharp foreground must not bleed into the blur behind it.
            float keep = uSoftAll > 0.0 || -viewAt(at).z > z * 0.75 ? 1.0 : 0.04;
            c += lit(at) * keep;
            total += keep;
          }
          c /= total;
        }
        c += uGlow * (texture2D(tGlowA, vUv).rgb * 0.055 + texture2D(tGlowB, vUv).rgb * 0.075);
        vec2 q = vUv - 0.5;
        c *= 1.0 - dot(q, q) * 0.42;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        gl_FragColor.rgb = zbGrade(gl_FragColor.rgb);
        #include <colorspace_fragment>
        // One bit of noise, so a clear sky does not show bands.
        gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
      }`,
      {
        ...depth,
        tMap: { value: this.main.texture },
        tShade: { value: this.shade[0].texture },
        tGlowA: { value: this.glow[0].texture },
        tGlowB: { value: this.glow[2].texture },
        uTexel: { value: new THREE.Vector2() },
        uSoftAll: { value: 0 },
        uSoftNear: { value: 0 },
        uSoftFar: { value: 0 },
        uFocus: { value: 2 },
        uGlow: { value: 1 },
      },
      opt.ao ? { WITH_AO: 1 } : {},
    );
  }

  private draw(material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null): void {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.quad.render(this.renderer);
  }

  /**
   * `width` and `height` are device pixels on the canvas.
   * Looking through the scope the surround is out of focus, so half its pixels are enough.
   */
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, width: number, height: number, look: { scoped: boolean; focusM: number; far?: boolean; depth?: boolean; glow?: boolean }): void {
    const { renderer } = this;
    const w = Math.max(2, Math.round(width * (look.scoped && look.depth !== false ? 0.5 : 1)));
    const h = Math.max(2, Math.round(height * (look.scoped && look.depth !== false ? 0.5 : 1)));
    this.main.setSize(w, h);
    const half = [Math.max(1, w >> 1), Math.max(1, h >> 1)] as const;
    this.shade.forEach((t) => t.setSize(...half));
    this.glow.forEach((t, i) => t.setSize(Math.max(1, w >> (i < 2 ? 2 : 4)), Math.max(1, h >> (i < 2 ? 2 : 4))));

    renderer.setRenderTarget(this.main);
    renderer.clear();
    renderer.render(scene, camera);

    for (const m of [this.aoMat, this.aoBlur, this.finish]) m.uniforms.uInverse.value.copy(camera.projectionMatrixInverse);
    if (this.opt.ao) {
      this.aoMat.uniforms.uTexel.value.set(1 / w, 1 / h);
      this.aoMat.uniforms.uProject.value.set(camera.projectionMatrix.elements[0] / 2, camera.projectionMatrix.elements[5] / 2);
      this.draw(this.aoMat, this.shade[1]);
      this.aoBlur.uniforms.tMap.value = this.shade[1].texture;
      this.aoBlur.uniforms.uTexel.value.set(1 / half[0], 1 / half[1]);
      this.draw(this.aoBlur, this.shade[0]);
    }

    this.bright.uniforms.tMap.value = this.main.texture;
    this.bright.uniforms.uTexel.value.set(1 / w, 1 / h);
    this.draw(this.bright, this.glow[0]);
    this.soften(this.glow[0], this.glow[1], this.glow[0]);
    this.soften(this.glow[0], this.glow[3], this.glow[2]);

    const u = this.finish.uniforms;
    // Blur is set for a 1080-line picture and grows with the real one.
    const px = h / 1080;
    u.uTexel.value.set(1 / w, 1 / h);
    u.uSoftAll.value = look.scoped && look.depth !== false ? 9 * px : 0;
    u.uSoftNear.value = look.scoped || look.depth === false ? 0 : 5 * px;
    u.uSoftFar.value = look.far && !look.scoped && look.depth !== false ? 2.6 * px : 0;
    u.uGlow.value = look.glow === false ? 0 : 1;
    u.uFocus.value = look.focusM;
    renderer.setViewport(0, 0, renderer.domElement.clientWidth, renderer.domElement.clientHeight);
    this.draw(this.finish, null);
    // Around the glass everything is soft already.
    if (this.smaa && !look.scoped) this.smooth(Math.round(width), Math.round(height));
  }

  private smooth(width: number, height: number): void {
    if (this.done?.image.width !== width || this.done.image.height !== height) {
      this.done?.dispose();
      this.done = new THREE.FramebufferTexture(width, height);
      this.done.minFilter = this.done.magFilter = THREE.LinearFilter;
    }
    this.smaa!.setSize(width, height);
    this.renderer.copyFramebufferToTexture(this.done);
    this.smaa!.render(this.renderer, null as never, { texture: this.done } as never, 0, false);
  }

  private soften(from: THREE.WebGLRenderTarget, via: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget): void {
    this.blur.uniforms.tMap.value = from.texture;
    this.blur.uniforms.uStep.value.set(1 / via.width, 0);
    this.draw(this.blur, via);
    this.blur.uniforms.tMap.value = via.texture;
    this.blur.uniforms.uStep.value.set(0, 1 / to.height);
    this.draw(this.blur, to);
  }

  dispose(): void {
    this.main.depthTexture?.dispose();
    for (const t of [this.main, ...this.shade, ...this.glow]) t.dispose();
    for (const m of [this.aoMat, this.aoBlur, this.bright, this.blur, this.finish]) m.dispose();
    this.quad.dispose();
    this.gone = true;
    this.smaa?.dispose();
    this.done?.dispose();
  }
}
