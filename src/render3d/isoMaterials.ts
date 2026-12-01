import * as THREE from 'three';

const materialCache = new Map<string, THREE.MeshStandardMaterial>();

export const windowGlowMaterial = new THREE.MeshStandardMaterial({
  color: '#dbeafe',
  emissive: '#f59e0b',
  emissiveIntensity: 0,
  roughness: 0.35,
  metalness: 0.1
});

export const lanternBulbMaterial = new THREE.MeshStandardMaterial({
  color: '#e2e8f0',
  emissive: '#fde047',
  emissiveIntensity: 0.08,
  roughness: 0.3
});

export const headlightGlowMaterial = new THREE.MeshStandardMaterial({
  color: '#fef9c3',
  emissive: '#fde047',
  emissiveIntensity: 0.35,
  roughness: 0.25
});

export function setEveningGlowFactor(factor: number): void {
  const clamped = Math.max(0, Math.min(1, factor));
  windowGlowMaterial.color.set(clamped > 0.35 ? '#fef08a' : '#dbeafe');
  windowGlowMaterial.emissiveIntensity = clamped * 1.35;
  lanternBulbMaterial.color.set(clamped > 0.35 ? '#fef9c3' : '#e2e8f0');
  lanternBulbMaterial.emissiveIntensity = 0.08 + clamped * 1.65;
  headlightGlowMaterial.emissiveIntensity = 0.35 + clamped * 1.4;
}

export function getMat(
  colorHex: string,
  opts: {
    roughness?: number;
    metalness?: number;
    emissive?: string;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
  } = {}
): THREE.MeshStandardMaterial {
  const r = opts.roughness ?? 0.76;
  const m = opts.metalness ?? 0.05;
  const em = opts.emissive ?? '#000000';
  const ei = opts.emissiveIntensity ?? 0;
  const tr = opts.transparent ? 1 : 0;
  const op = opts.opacity ?? 1;
  const key = `${colorHex}|${r}|${m}|${em}|${ei}|${tr}|${op}`;

  let mat = materialCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: r,
      metalness: m,
      emissive: em,
      emissiveIntensity: ei,
      transparent: Boolean(opts.transparent),
      opacity: op
    });
    materialCache.set(key, mat);
  }
  return mat;
}
