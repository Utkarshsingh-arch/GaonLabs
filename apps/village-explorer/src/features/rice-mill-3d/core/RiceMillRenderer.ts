import * as THREE from 'three';

export interface WebGLCheckResult {
  supported: boolean;
  reason?: string;
}

/**
 * Checks whether WebGL2 (or WebGL fallback) can be created safely on this device.
 */
export function detectWebGL2Support(): WebGLCheckResult {
  if (typeof document === 'undefined') {
    return { supported: false, reason: 'No DOM document context available.' };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl2 = canvas.getContext('webgl2');
    if (gl2) return { supported: true };
    const gl1 = canvas.getContext('webgl');
    if (gl1) return { supported: true };
    return {
      supported: false,
      reason: 'Hardware WebGL context is disabled or unsupported in this browser.',
    };
  } catch (err) {
    return {
      supported: false,
      reason: err instanceof Error ? err.message : 'Unable to probe WebGL support.',
    };
  }
}

export function createRiceMillRenderer(container: HTMLElement): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'default',
    alpha: false,
  });

  // Cap DPR for crispness without draining affordable Android GPUs
  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.75) : 1;
  renderer.setPixelRatio(dpr);
  renderer.setSize(
    Math.max(320, container.clientWidth || 960),
    Math.max(240, container.clientHeight || 600)
  );
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';

  container.appendChild(renderer.domElement);
  return renderer;
}

export function disposeThreeResources(scene: THREE.Scene, renderer: THREE.WebGLRenderer): void {
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((mat) => {
        if (!mat) return;
        const m = mat as THREE.Material & { map?: THREE.Texture | null };
        m.map?.dispose?.();
        mat.dispose();
      });
    }
  });
  renderer.dispose();
  if (renderer.domElement.parentElement) {
    renderer.domElement.parentElement.removeChild(renderer.domElement);
  }
}
