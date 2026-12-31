/** Meadow floor: two grass photos and bare earth, mixed by height so one grows into the other and no tile repeats. */

import * as THREE from "three";

export interface GroundMaps {
  lawn: THREE.Texture;
  worn: THREE.Texture;
  wornNormal: THREE.Texture;
  earth: THREE.Texture;
}

export function meadowMaterial(maps: GroundMaps, dry: boolean): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0, envMapIntensity: 0.25, vertexColors: true });
  const uniforms = {
    tLawn: { value: maps.lawn },
    tWorn: { value: maps.worn },
    tWornNormal: { value: maps.wornNormal },
    tEarth: { value: maps.earth },
    // Tints bring each photo to the colour of the grass models that stand on it.
    uLawnTint: { value: dry ? new THREE.Color(0.92, 0.84, 0.72) : new THREE.Color(0.72, 0.8, 0.66) },
    uWornTint: { value: dry ? new THREE.Color(0.66, 0.6, 0.36) : new THREE.Color(0.43, 0.52, 0.3) },
    uWear: { value: dry ? 0.12 : -0.04 },
  };
  // Out of sight inside the shader. Named here so a map change can take them off the card.
  material.userData.textures = [maps.lawn, maps.worn, maps.wornNormal, maps.earth];
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGround;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        varying vec3 vGround;
        uniform sampler2D tLawn, tWorn, tWornNormal, tEarth;
        uniform vec3 uLawnTint, uWornTint;
        uniform float uWear;
        float gHash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
        float gNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(gHash(i), gHash(i + vec2(1.0, 0.0)), f.x), mix(gHash(i + vec2(0.0, 1.0)), gHash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        // Two turned copies at unrelated sizes. Where one repeats the other does not.
        vec3 gTwice(sampler2D map, vec2 p, float size, float pick) {
          vec2 q = mat2(0.819, 0.574, -0.574, 0.819) * p;
          return mix(texture2D(map, p / size).rgb, texture2D(map, q / (size * 1.73) + 0.37).rgb, pick);
        }
        float gLum(vec3 c) { return dot(c, vec3(0.3, 0.6, 0.1)); }`,
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
        vec2 gp = vGround.xz;
        float gFar = length(vGround - cameraPosition);
        float broad = gNoise(gp / 31.0) * 0.6 + gNoise(gp / 9.7 + 3.0) * 0.4;
        float fine = gNoise(gp / 2.3 + 11.0);
        float pick = smoothstep(0.3, 0.7, gNoise(gp / 5.3 + 19.0));
        vec3 lawn = gTwice(tLawn, gp, 5.2, pick) * uLawnTint;
        vec3 worn = gTwice(tWorn, gp, 3.7, 1.0 - pick) * uWornTint;
        vec3 earth = texture2D(tEarth, gp / 2.9).rgb * vec3(0.86, 0.8, 0.72);
        // Height blend: the taller material wins at the seam, so grass ends in blades and not in a fade.
        float wornIn = smoothstep(0.44, 0.6, broad + uWear + (gLum(worn) - gLum(lawn)) * 0.9 + (fine - 0.5) * 0.16);
        float earthIn = smoothstep(0.8, 0.87, broad * 0.62 + fine * 0.4 + uWear + (gLum(earth) - 0.22) * 0.3);
        vec3 meadow = mix(mix(lawn, worn, wornIn), earth, earthIn * 0.75);
        // Cloud-sized changes of tone keep a kilometre of pasture from going flat.
        meadow *= 0.8 + 0.42 * gNoise(gp / 74.0 + 5.0);
        diffuseColor.rgb *= meadow;`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        /* glsl */ `#include <normal_fragment_maps>
        #ifdef GROUND_NORMALS
        {
          // Blade relief beside the bench only. Farther out it would shimmer at this grazing angle.
          float near = 1.0 - smoothstep(6.0, 26.0, gFar);
          if (near > 0.0) {
            vec2 g = (texture2D(tWornNormal, gp / 3.7).xy * 2.0 - 1.0) * near * 0.8;
            normal = normalize(normal + (viewMatrix * vec4(g.x, 0.0, -g.y, 0.0)).xyz);
          }
        }
        #endif`,
      );
  };
  material.customProgramCacheKey = () => "zb-meadow";
  return material;
}
