import * as THREE from 'three';

/**
 * Low-overhead warm factory lighting aligned with GaonLabs ivory/saffron tones.
 * Uses 1 hemisphere light, 1 key directional sun with modest 1024 shadow map,
 * and 1 warm industrial bounce fill — avoiding expensive multi-shadow lights.
 */
export function setupFactoryLighting(scene: THREE.Scene): void {
  const hemi = new THREE.HemisphereLight(0xfffbeb, 0x92400e, 0.85);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff7ed, 1.25);
  sun.position.set(16, 26, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 1024;
  sun.shadow.mapSize.height = 1024;
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 70;
  sun.shadow.camera.left = -22;
  sun.shadow.camera.right = 22;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -18;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0xe0f2fe, 0.35);
  fill.position.set(-14, 12, -14);
  scene.add(fill);
}
