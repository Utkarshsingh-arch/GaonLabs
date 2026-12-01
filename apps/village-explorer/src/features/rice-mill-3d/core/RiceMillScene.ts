import * as THREE from 'three';
import { AvatarCustomization } from '../../../game/graphics/avatarAppearance';
import { createRiceMillRenderer, disposeThreeResources } from './RiceMillRenderer';
import { RiceMillCamera } from './RiceMillCamera';
import { movePlayer3DWithCollision } from './PlayerController';
import { InteractionRaycaster, NearbyTarget } from './InteractionRaycaster';
import { setupFactoryLighting } from '../world/FactoryLighting';
import { FACTORY_COLLIDERS } from '../world/FactoryLayout';
import { buildFactoryEnvironment, InteractiveTargetRef } from '../world/FactoryEnvironment';
import { AnimatedMachineHandle, createWeighingStation } from '../machines/WeighingStation';
import { createCleaningMachine } from '../machines/CleaningMachine';
import { createDehuskingMachine } from '../machines/DehuskingMachine';
import { createMillingMachine } from '../machines/MillingMachine';
import { createPackagingMachine } from '../machines/PackagingMachine';
import { createFactoryPlayer3D } from '../characters/FactoryPlayer';
import { createSupervisorLakshmi3D } from '../characters/SupervisorLakshmi';
import { RiceMillStationId } from '../learning/FactoryInteractions';
import type { RiceMillProcessState } from '../../../environments/rice-mill/RiceMillSimulation';

export interface RiceMillSceneCallbacks {
  onNearbyChange: (target: NearbyTarget) => void;
  onActivateTarget: (target: NonNullable<NearbyTarget>) => void;
  onPlayerMoveSave: (pos: { x: number; z: number }) => void;
  onContextLost: (reason: string) => void;
}

/**
 * Isolated Three.js scene controller managing the low-poly 3D Rice Mill world,
 * player kinematics/collision, camera following, machine animations, raycasting,
 * and strict GPU resource disposal.
 */
export class RiceMillSceneController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camCtrl: RiceMillCamera;
  private raycaster = new InteractionRaycaster();
  private callbacks: RiceMillSceneCallbacks;

  private playerPos = new THREE.Vector3(-12, 0, 7.5);
  private facingRad = 0;
  private touchVec = { x: 0, y: 0 };
  private keysDown = new Set<string>();
  private paused = false;
  private disposed = false;
  private animFrameId: number | null = null;
  private lastTimeMs = 0;
  private elapsedSec = 0;
  private posSaveAccumSec = 0;
  private lastNearbyKey = '';

  private interactiveRefs: InteractiveTargetRef[] = [];
  private stationHandles: Partial<Record<RiceMillStationId, AnimatedMachineHandle>> = {};
  private warehouseRing!: THREE.Mesh;
  private playerHandle!: ReturnType<typeof createFactoryPlayer3D>;
  private lakshmiHandle!: ReturnType<typeof createSupervisorLakshmi3D>;
  private resizeObserver?: ResizeObserver;
  private batchMeshes: Map<number, THREE.Mesh> = new Map();
  private faultRings: Partial<Record<'drying' | 'husking' | 'polishing', THREE.Mesh>> = {};
  private conveyorPellets: THREE.Mesh[] = [];
  private conveyorRunning = true;

  constructor(params: {
    container: HTMLElement;
    appearance: AvatarCustomization;
    initialPlayerPos?: { x: number; z: number };
    completedStationIds: RiceMillStationId[];
    callbacks: RiceMillSceneCallbacks;
  }) {
    this.container = params.container;
    this.callbacks = params.callbacks;

    if (params.initialPlayerPos) {
      this.playerPos.set(params.initialPlayerPos.x, 0, params.initialPlayerPos.z);
    }

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1e293b);

    this.renderer = createRiceMillRenderer(this.container);
    const aspect =
      Math.max(320, this.container.clientWidth || 960) /
      Math.max(240, this.container.clientHeight || 600);
    this.camCtrl = new RiceMillCamera(aspect);

    setupFactoryLighting(this.scene);
    const env = buildFactoryEnvironment(this.scene);
    this.interactiveRefs.push(...env.interactiveRefs);

    // Mount all 5 machine stations + Area 6 Warehouse dispatch beacon
    const weigh = createWeighingStation();
    const clean = createCleaningMachine();
    const dehusk = createDehuskingMachine();
    const mill = createMillingMachine();
    const pack = createPackagingMachine();

    const machineList: Array<[RiceMillStationId, AnimatedMachineHandle]> = [
      ['area_receiving', weigh],
      ['area_cleaning', clean],
      ['area_dehusking', dehusk],
      ['area_milling', mill],
      ['area_packaging', pack],
    ];
    machineList.forEach(([id, handle]) => {
      this.scene.add(handle.group);
      this.stationHandles[id] = handle;
      this.interactiveRefs.push({ kind: 'station', id, label: id, mesh: handle.group });
    });

    // Area 6 Warehouse interactive beacon ring & dispatch crate trigger
    this.warehouseRing = new THREE.Mesh(
      new THREE.RingGeometry(1.25, 1.55, 24),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    this.warehouseRing.rotation.x = -Math.PI / 2;
    this.warehouseRing.position.set(3.0, 0.04, 6.0);
    this.warehouseRing.userData = { interactKind: 'station', id: 'area_warehouse' };
    this.scene.add(this.warehouseRing);
    this.interactiveRefs.push({
      kind: 'station',
      id: 'area_warehouse',
      label: 'Warehouse & Dispatch',
      mesh: this.warehouseRing,
    });

    // Supervisor Lakshmi 3D NPC
    this.lakshmiHandle = createSupervisorLakshmi3D();
    this.scene.add(this.lakshmiHandle.group);
    this.interactiveRefs.push({
      kind: 'npc',
      id: 'supervisor_lakshmi',
      label: 'Supervisor Lakshmi',
      mesh: this.lakshmiHandle.group,
    });

    // Stylized Low-Poly 3D Student Avatar
    this.playerHandle = createFactoryPlayer3D(params.appearance);
    this.playerHandle.group.position.copy(this.playerPos);
    this.scene.add(this.playerHandle.group);

    this.syncCompletedVisuals(params.completedStationIds);
    this.buildProcessConveyorVisuals();
    this.bindEvents();

    this.lastTimeMs = performance.now();
    this.loop(this.lastTimeMs);
  }

  private sampleConveyorPoint(progress: number): THREE.Vector3 {
    // Path: Intake (-11.0, 2.0) -> Drying (-10.5, -4.8) -> Husking (-2.0, -5.4) -> Polishing (6.5, -5.2) -> Output (11.0, 0.8)
    const p = Math.max(0, Math.min(1, progress));
    const pts = [
      new THREE.Vector3(-11.0, 1.05, 1.5),
      new THREE.Vector3(-10.5, 1.05, -4.8),
      new THREE.Vector3(-2.0, 1.05, -5.4),
      new THREE.Vector3(6.5, 1.05, -5.2),
      new THREE.Vector3(11.0, 1.05, 0.8),
    ];
    const scaled = p * (pts.length - 1);
    const idx = Math.min(pts.length - 2, Math.floor(scaled));
    const localT = scaled - idx;
    return new THREE.Vector3().lerpVectors(pts[idx], pts[idx + 1], localT);
  }

  private buildProcessConveyorVisuals(): void {
    const beltMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const segments: Array<[number, number, number, number]> = [
      [-10.75, -1.65, 0.75, 6.8],
      [-6.25, -5.1, 8.6, 0.75],
      [2.25, -5.3, 8.6, 0.75],
      [8.75, -2.2, 0.75, 6.6],
    ];
    segments.forEach(([x, z, w, d]) => {
      const belt = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), beltMat);
      belt.position.set(x, 0.82, z);
      this.scene.add(belt);
    });

    // Moving grain pellets along the belt
    const pelletGeo = new THREE.SphereGeometry(0.12, 8, 8);
    const pelletMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    for (let i = 0; i < 16; i++) {
      const pellet = new THREE.Mesh(pelletGeo, pelletMat);
      pellet.userData.offset = i / 16;
      const pt = this.sampleConveyorPoint(i / 16);
      pellet.position.copy(pt);
      this.scene.add(pellet);
      this.conveyorPellets.push(pellet);
    }

    // Batch carrier crates (Batch #1, #2, #3)
    [1, 2, 3].forEach((id) => {
      const batchMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.36, 0.65),
        new THREE.MeshLambertMaterial({ color: 0xf59e0b })
      );
      batchMesh.visible = false;
      this.scene.add(batchMesh);
      this.batchMeshes.set(id, batchMesh);
    });

    // Fault alarm halo rings for Drying (area_cleaning), Husking (area_dehusking), Polishing (area_milling)
    const ringTargets: Array<['drying' | 'husking' | 'polishing', number, number]> = [
      ['drying', -10.5, -4.8],
      ['husking', -2.0, -5.4],
      ['polishing', 6.5, -5.2],
    ];
    ringTargets.forEach(([st, x, z]) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(2.1, 2.45, 24),
        new THREE.MeshBasicMaterial({
          color: 0xef4444,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 0.08, z);
      this.scene.add(ring);
      this.faultRings[st] = ring;
    });
  }

  public syncProcessSimulation(simState: RiceMillProcessState): void {
    this.conveyorRunning = simState.controls.conveyorRunning && simState.status === 'running';

    // Animate machines while conveyor runs
    this.stationHandles.area_cleaning?.setActiveVisual(this.conveyorRunning, false);
    this.stationHandles.area_dehusking?.setActiveVisual(this.conveyorRunning, false);
    this.stationHandles.area_milling?.setActiveVisual(this.conveyorRunning, false);

    // Position batches along the 3D conveyor path
    simState.batches.forEach((b) => {
      const mesh = this.batchMeshes.get(b.id);
      if (!mesh) return;
      if (b.progress < 0 || b.stage === 'completed') {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      const pt = this.sampleConveyorPoint(b.progress);
      mesh.position.set(pt.x, pt.y + 0.14, pt.z);
      const color =
        b.stage === 'polishing'
          ? 0xf8fafc
          : b.stage === 'husking'
          ? 0xd97706
          : 0xfbbf24;
      (mesh.material as THREE.MeshLambertMaterial).color.setHex(color);
    });

    // Update fault halo rings per station
    (['drying', 'husking', 'polishing'] as const).forEach((st) => {
      const ring = this.faultRings[st];
      if (!ring) return;
      const stationFault = simState.faults.find((f) => f.station === st);
      const mat = ring.material as THREE.MeshBasicMaterial;
      if (!stationFault) {
        mat.opacity = 0;
      } else {
        mat.color.setHex(stationFault.severity === 'critical' ? 0xef4444 : 0xf59e0b);
        mat.opacity = 0.72;
      }
    });
  }

  public syncCompletedVisuals(completedIds: RiceMillStationId[], activeRunningId?: RiceMillStationId | null): void {
    const set = new Set(completedIds);
    (Object.keys(this.stationHandles) as RiceMillStationId[]).forEach((sid) => {
      this.stationHandles[sid]?.setActiveVisual(activeRunningId === sid, set.has(sid));
    });
    if (this.warehouseRing) {
      (this.warehouseRing.material as THREE.MeshBasicMaterial).color.setHex(
        set.has('area_warehouse') ? 0x10b981 : 0xf59e0b
      );
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) this.keysDown.clear();
  }

  public setTouchVector(vec: { x: number; y: number }): void {
    this.touchVec = vec;
  }

  public adjustZoom(delta: number): void {
    this.camCtrl.adjustZoom(delta);
  }

  public adjustOrbit(deltaRad: number): void {
    this.camCtrl.adjustYaw(deltaRad);
  }

  public triggerNearbyInteraction(): void {
    const target = this.raycaster.findClosestTarget({ x: this.playerPos.x, z: this.playerPos.z });
    if (target) this.callbacks.onActivateTarget(target);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (k === 'e' || k === ' ') {
      if (!this.paused) {
        this.triggerNearbyInteraction();
      }
      return;
    }
    if (k === 'q') this.camCtrl.adjustYaw(-0.12);
    if (k === 'r') this.camCtrl.adjustYaw(0.12);
    this.keysDown.add(k);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysDown.delete(e.key.toLowerCase());
  };

  private onWheel = (e: WheelEvent) => {
    this.camCtrl.adjustZoom(e.deltaY > 0 ? -0.08 : 0.08);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.paused) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const picked = this.raycaster.pickInteractiveAtPointer(
      e.clientX,
      e.clientY,
      rect,
      this.camCtrl.camera,
      this.interactiveRefs
    );
    if (picked) {
      this.callbacks.onActivateTarget(picked);
    }
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.keysDown.clear();
    }
  };

  private onWebGLContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost('WebGL graphics context was interrupted by the device.');
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(320, this.container.clientWidth || 960);
    const h = Math.max(240, this.container.clientHeight || 600);
    this.camCtrl.setAspect(w / h);
    this.renderer.setSize(w, h);
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.handleResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.renderer.domElement.addEventListener('wheel', this.onWheel, { passive: true });
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onWebGLContextLost);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(this.handleResize);
      this.resizeObserver.observe(this.container);
    }
  }

  private loop = (nowMs: number) => {
    if (this.disposed) return;
    this.animFrameId = requestAnimationFrame(this.loop);

    if (typeof document !== 'undefined' && document.hidden) {
      this.lastTimeMs = nowMs;
      return;
    }

    const dt = Math.min((nowMs - this.lastTimeMs) / 1000, 0.05);
    this.lastTimeMs = nowMs;
    this.elapsedSec += dt;

    // Update machine idle/running animations
    (Object.values(this.stationHandles) as AnimatedMachineHandle[]).forEach((h) =>
      h.update(dt, this.elapsedSec)
    );
    this.lakshmiHandle.update(this.elapsedSec);
    this.warehouseRing.scale.setScalar(1 + Math.sin(this.elapsedSec * 3.0) * 0.06);

    // Animate 3D conveyor pellets & fault ring pulse
    this.conveyorPellets.forEach((pellet) => {
      const baseOffset = (pellet.userData.offset as number) || 0;
      const t = this.conveyorRunning ? (baseOffset + this.elapsedSec * 0.14) % 1 : baseOffset;
      const pt = this.sampleConveyorPoint(t);
      pellet.position.copy(pt);
    });
    Object.values(this.faultRings).forEach((ring) => {
      if (ring && (ring.material as THREE.MeshBasicMaterial).opacity > 0) {
        ring.scale.setScalar(1 + Math.sin(this.elapsedSec * 6.0) * 0.07);
      }
    });

    if (!this.paused) {
      let ix = 0;
      let iz = 0;
      if (this.keysDown.has('a') || this.keysDown.has('arrowleft')) ix -= 1;
      if (this.keysDown.has('d') || this.keysDown.has('arrowright')) ix += 1;
      if (this.keysDown.has('w') || this.keysDown.has('arrowup')) iz -= 1;
      if (this.keysDown.has('s') || this.keysDown.has('arrowdown')) iz += 1;

      if (Math.abs(this.touchVec.x) > 0.05 || Math.abs(this.touchVec.y) > 0.05) {
        ix = this.touchVec.x;
        iz = this.touchVec.y;
      }

      const moving = ix !== 0 || iz !== 0;
      if (moving) {
        const mag = Math.hypot(ix, iz) || 1;
        const speed = 5.8;
        const next = movePlayer3DWithCollision(
          { x: this.playerPos.x, z: this.playerPos.z },
          (ix / mag) * speed * dt,
          (iz / mag) * speed * dt,
          FACTORY_COLLIDERS
        );
        this.playerPos.set(next.x, 0, next.z);
        this.facingRad = Math.atan2(ix, iz);

        this.posSaveAccumSec += dt;
        if (this.posSaveAccumSec >= 1.2) {
          this.posSaveAccumSec = 0;
          this.callbacks.onPlayerMoveSave({ x: next.x, z: next.z });
        }
      }

      this.playerHandle.group.position.copy(this.playerPos);
      this.playerHandle.updateAnimation(moving, this.facingRad, dt);

      const nearby = this.raycaster.findClosestTarget({
        x: this.playerPos.x,
        z: this.playerPos.z,
      });
      const nearbyKey = nearby
        ? nearby.kind === 'station'
          ? `st:${nearby.station.id}`
          : `${nearby.kind}:${nearby.id}`
        : '';
      if (nearbyKey !== this.lastNearbyKey) {
        this.lastNearbyKey = nearbyKey;
        this.callbacks.onNearbyChange(nearby);
      }
    }

    this.camCtrl.update(this.playerPos, dt);
    this.renderer.render(this.scene, this.camCtrl.camera);
  };

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onWebGLContextLost);
    this.resizeObserver?.disconnect();

    disposeThreeResources(this.scene, this.renderer);
  }
}
