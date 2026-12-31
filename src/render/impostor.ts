/** A tree seen from far away: one card with a picture of the real model, always turned to the camera. */

import * as THREE from "three";
import type { PlantPart } from "./plants";

const SIZE = 256;

export function bakeImpostor(renderer: THREE.WebGLRenderer, parts: PlantPart[]): PlantPart {
  const scene = new THREE.Scene();
  const bounds = new THREE.Box3();
  // Light from the open sky only. The sun is added when the card is drawn.
  scene.add(new THREE.HemisphereLight("#ffffff", "#7a7f78", Math.PI));
  const used: THREE.Material[] = [];
  for (const part of parts) {
    const from = part.material as THREE.MeshStandardMaterial;
    const material = new THREE.MeshLambertMaterial({ map: from.map, color: from.color, alphaTest: from.alphaTest ? 0.3 : 0, side: from.side, vertexColors: from.vertexColors });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <color_vertex>",
        "#include <color_vertex>\n#ifdef USE_COLOR\nvColor.rgb = mix(vec3(1.0), color.rgb, 0.75);\n#endif",
      );
    };
    used.push(material);
    const mesh = new THREE.Mesh(part.geometry, material);
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(part.matrix);
    mesh.frustumCulled = false;
    scene.add(mesh);
    part.geometry.computeBoundingBox();
    bounds.union(part.geometry.boundingBox!.clone().applyMatrix4(part.matrix));
  }
  const half = Math.max(-bounds.min.x, bounds.max.x, -bounds.min.z, bounds.max.z);
  const top = bounds.max.y;
  const camera = new THREE.OrthographicCamera(-half, half, top, 0, 0.1, half * 4 + 2);
  camera.position.set(0, 0, half * 2 + 1);
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4 });
  const was = { target: renderer.getRenderTarget(), color: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha(), shadows: renderer.shadowMap.enabled };
  // The empty part of the card has the colour of the leaves, so no dark rim shows at the edges.
  renderer.setClearColor("#3c4a26", 0);
  renderer.shadowMap.enabled = false;
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(scene, camera);
  renderer.setRenderTarget(was.target);
  renderer.setClearColor(was.color, was.alpha);
  renderer.shadowMap.enabled = was.shadows;
  used.forEach((m) => m.dispose());

  const geometry = new THREE.PlaneGeometry(half * 2, top).translate(0, top / 2, 0);
  const material = new THREE.MeshStandardMaterial({ map: target.texture, alphaTest: 0.35, alphaToCoverage: true, roughness: 1, metalness: 0, envMapIntensity: 0.55 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `
        // The matrix gives the place and the size. The card itself faces the camera.
        vec3 cardAt = (modelMatrix * instanceMatrix[3]).xyz;
        vec2 cardSize = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
        vec3 toEye = normalize(vec3(cameraPosition.x - cardAt.x, 0.0, cameraPosition.z - cardAt.z));
        vec3 cardRight = vec3(toEye.z, 0.0, -toEye.x);
        vec3 cardWorld = cardAt + cardRight * position.x * cardSize.x + vec3(0.0, position.y * cardSize.y, 0.0);
        vec3 transformed = position;`,
      )
      .replace(
        "#include <project_vertex>",
        `vec4 mvPosition = viewMatrix * vec4(cardWorld, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        // A crown is round: its sides look sideways and its top looks up.
        vNormal = normalize((viewMatrix * vec4(cardRight * position.x / ${half.toFixed(3)} * 0.9 + vec3(0.0, 0.35 + position.y / ${top.toFixed(3)} * 0.6, 0.0) + toEye * 0.45, 0.0)).xyz);`,
      )
      .replace("#include <worldpos_vertex>", "vec4 worldPosition = vec4(cardWorld, 1.0);");
    shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;");
  };
  material.customProgramCacheKey = () => `zb-impostor-${half.toFixed(3)}-${top.toFixed(3)}`;
  material.addEventListener("dispose", () => target.dispose());
  return { geometry, material, matrix: new THREE.Matrix4() };
}
