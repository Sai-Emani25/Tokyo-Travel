import * as THREE from 'three';
import { ANIME_PALETTE } from './ToonMaterial';

const outlineGeometryCache = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();

/**
 * Computes averaged vertex normals per shared spatial position so inverted-hull
 * outlines extrude cleanly without splitting at sharp cube/building edges.
 */
export function getSmoothOutlineGeometry(
  source: THREE.BufferGeometry
): THREE.BufferGeometry {
  const cached = outlineGeometryCache.get(source);
  if (cached) return cached;

  const clone = source.clone();
  const posAttr = clone.getAttribute('position');
  const normAttr = clone.getAttribute('normal');

  if (!posAttr || !normAttr) {
    outlineGeometryCache.set(source, clone);
    return clone;
  }

  const accum = new Map<string, THREE.Vector3>();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i);
    n.fromBufferAttribute(normAttr, i);
    const key = `${Math.round(v.x * 1000)}_${Math.round(v.y * 1000)}_${Math.round(v.z * 1000)}`;
    const existing = accum.get(key);
    if (existing) {
      existing.add(n);
    } else {
      accum.set(key, n.clone());
    }
  }

  const smoothNormals = new Float32Array(posAttr.count * 3);
  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i);
    const key = `${Math.round(v.x * 1000)}_${Math.round(v.y * 1000)}_${Math.round(v.z * 1000)}`;
    const avg = accum.get(key)!.clone().normalize();
    smoothNormals[i * 3] = avg.x;
    smoothNormals[i * 3 + 1] = avg.y;
    smoothNormals[i * 3 + 2] = avg.z;
  }

  clone.setAttribute('aOutlineNormal', new THREE.BufferAttribute(smoothNormals, 3));
  outlineGeometryCache.set(source, clone);
  return clone;
}

const outlineMaterialCache = new Map<string, THREE.ShaderMaterial>();

export function getOutlineMaterial(
  thickness = 0.026,
  colorHex = ANIME_PALETTE.ink
): THREE.ShaderMaterial {
  const key = `${thickness.toFixed(4)}_${colorHex}`;
  const cached = outlineMaterialCache.get(key);
  if (cached) return cached;

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uOutlineWidth: { value: thickness },
      uOutlineColor: { value: new THREE.Color(colorHex) },
      uFogColor: { value: new THREE.Color(ANIME_PALETTE.fog) },
      uFogNear: { value: 38.0 },
      uFogFar: { value: 145.0 },
    },
    vertexShader: `
      attribute vec3 aOutlineNormal;
      uniform float uOutlineWidth;
      varying float vFogDepth;

      void main() {
        vec3 n = length(aOutlineNormal) > 0.001 ? normalize(aOutlineNormal) : normalize(normal);
        vec3 extruded = position + n * uOutlineWidth;
        vec4 mvPosition = modelViewMatrix * vec4(extruded, 1.0);
        vFogDepth = -mvPosition.z;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uOutlineColor;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      varying float vFogDepth;

      void main() {
        float fogFactor = smoothstep(uFogNear, uFogFar, vFogDepth);
        vec3 col = mix(uOutlineColor, uFogColor, fogFactor);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.BackSide,
    depthWrite: true,
  });

  outlineMaterialCache.set(key, mat);
  return mat;
}

export interface OutlinedMeshOptions {
  outlineWidth?: number;
  outlineColor?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

/**
 * Creates a Group containing both the cel-shaded front mesh and the inverted-hull
 * charcoal ink outline pass so any architectural prop or character limb reads like anime line art.
 */
export function createOutlinedMesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  options: OutlinedMeshOptions = {}
): THREE.Group {
  const {
    outlineWidth = 0.025,
    outlineColor = ANIME_PALETTE.ink,
    castShadow = true,
    receiveShadow = true,
  } = options;

  const group = new THREE.Group();

  const mainMesh = new THREE.Mesh(geometry, material);
  mainMesh.castShadow = castShadow;
  mainMesh.receiveShadow = receiveShadow;
  group.add(mainMesh);

  const outlineGeo = getSmoothOutlineGeometry(geometry);
  const outlineMat = getOutlineMaterial(outlineWidth, outlineColor);
  const outlineMesh = new THREE.Mesh(outlineGeo, outlineMat);
  outlineMesh.castShadow = false;
  outlineMesh.receiveShadow = false;
  group.add(outlineMesh);

  return group;
}

/**
 * Adds inverted-hull ink outlines as child meshes to every Mesh in an existing Group.
 */
export function addOutlinesToGroup(
  root: THREE.Object3D,
  outlineWidth = 0.024,
  outlineColor = ANIME_PALETTE.ink
): void {
  const meshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && !obj.userData.skipOutline) {
      meshes.push(obj as THREE.Mesh);
    }
  });

  const outlineMat = getOutlineMaterial(outlineWidth, outlineColor);
  for (const mesh of meshes) {
    const outlineGeo = getSmoothOutlineGeometry(mesh.geometry);
    const outlineMesh = new THREE.Mesh(outlineGeo, outlineMat);
    outlineMesh.userData.skipOutline = true;
    outlineMesh.castShadow = false;
    outlineMesh.receiveShadow = false;
    mesh.add(outlineMesh);
  }
}
