import * as THREE from 'three';
import { RICE_MILL_STATIONS, RiceMillStationDef } from '../learning/FactoryInteractions';
import { EXIT_DOOR_POS, LAKSHMI_NPC_POS } from '../world/FactoryLayout';
import { InteractiveTargetRef } from '../world/FactoryEnvironment';

export type NearbyTarget =
  | { kind: 'station'; station: RiceMillStationDef }
  | { kind: 'npc'; id: 'supervisor_lakshmi'; name: string }
  | { kind: 'exit'; id: 'exit_door'; name: string }
  | null;

/**
 * Combines 3D spatial distance proximity prompts with Three.js THREE.Raycaster
 * pointer picking for mouse click & touch inspection inside the Rice Mill.
 */
export class InteractionRaycaster {
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();

  public findClosestTarget(playerPos: { x: number; z: number }): NearbyTarget {
    // Check Exit doorway
    const exitDist = Math.hypot(playerPos.x - EXIT_DOOR_POS.x, playerPos.z - EXIT_DOOR_POS.z);
    if (exitDist <= 2.3) {
      return { kind: 'exit', id: 'exit_door', name: 'Exit Rice Mill to Village' };
    }

    // Check Supervisor Lakshmi NPC
    const npcDist = Math.hypot(playerPos.x - LAKSHMI_NPC_POS.x, playerPos.z - LAKSHMI_NPC_POS.z);
    if (npcDist <= 2.4) {
      return {
        kind: 'npc',
        id: 'supervisor_lakshmi',
        name: 'Lakshmi – Rice Mill Supervisor',
      };
    }

    // Check closest of the 6 production stations
    let nearest: RiceMillStationDef | null = null;
    let best = Infinity;
    for (const st of RICE_MILL_STATIONS) {
      const d = Math.hypot(playerPos.x - st.position.x, playerPos.z - st.position.z);
      if (d <= st.interactRadius && d < best) {
        best = d;
        nearest = st;
      }
    }
    if (nearest) {
      return { kind: 'station', station: nearest };
    }
    return null;
  }

  public pickInteractiveAtPointer(
    clientX: number,
    clientY: number,
    canvasRect: DOMRect,
    camera: THREE.Camera,
    targets: InteractiveTargetRef[]
  ): NearbyTarget {
    if (canvasRect.width <= 0 || canvasRect.height <= 0) return null;
    this.ndc.x = ((clientX - canvasRect.left) / canvasRect.width) * 2 - 1;
    this.ndc.y = -((clientY - canvasRect.top) / canvasRect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.ndc, camera);
    const meshes = targets.map((t) => t.mesh);
    const hits = this.raycaster.intersectObjects(meshes, true);
    if (hits.length === 0) return null;

    // Walk ancestors up to find tagged target ref
    let obj: THREE.Object3D | null = hits[0].object;
    while (obj) {
      if (obj.userData?.interactKind) {
        const kind = obj.userData.interactKind as 'station' | 'npc' | 'exit';
        const id = obj.userData.id as string;
        if (kind === 'exit') {
          return { kind: 'exit', id: 'exit_door', name: 'Exit Rice Mill to Village' };
        }
        if (kind === 'npc') {
          return {
            kind: 'npc',
            id: 'supervisor_lakshmi',
            name: 'Lakshmi – Rice Mill Supervisor',
          };
        }
        const st = RICE_MILL_STATIONS.find((s) => s.id === id);
        if (st) return { kind: 'station', station: st };
      }
      obj = obj.parent;
    }
    return null;
  }
}
