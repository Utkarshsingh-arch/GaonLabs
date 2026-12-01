import * as THREE from 'three';

/**
 * Elevated isometric-style 3D perspective camera with smooth follow lerping,
 * controlled zoom clamp [0.75, 1.45], and optional gentle rotation offset.
 */
export class RiceMillCamera {
  public readonly camera: THREE.PerspectiveCamera;
  private zoomLevel = 1.05;
  private yawOffsetRad = 0;
  private readonly baseDist = 17.5;
  private readonly baseHeight = 14.5;
  private currentLookAt = new THREE.Vector3(-12, 0.8, 7.5);

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(42, aspect, 0.5, 120);
    this.camera.position.set(-2, this.baseHeight, 21);
    this.camera.lookAt(this.currentLookAt);
  }

  public setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  public adjustZoom(delta: number): void {
    this.zoomLevel = Math.max(0.75, Math.min(1.45, this.zoomLevel + delta));
  }

  public adjustYaw(deltaRad: number): void {
    this.yawOffsetRad = Math.max(-0.55, Math.min(0.55, this.yawOffsetRad + deltaRad));
  }

  public update(targetPos: THREE.Vector3, dt: number): void {
    const smooth = 1 - Math.exp(-6.5 * dt);
    this.currentLookAt.lerp(new THREE.Vector3(targetPos.x, 1.0, targetPos.z), smooth);

    const dist = this.baseDist / this.zoomLevel;
    const height = this.baseHeight / this.zoomLevel;
    const angle = Math.PI / 4 + this.yawOffsetRad;

    const desiredPos = new THREE.Vector3(
      this.currentLookAt.x + Math.sin(angle) * dist * 0.72,
      height,
      this.currentLookAt.z + Math.cos(angle) * dist
    );

    this.camera.position.lerp(desiredPos, smooth);
    this.camera.lookAt(this.currentLookAt);
  }
}
