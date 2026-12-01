import * as THREE from 'three';
import { LAKSHMI_NPC_POS } from '../world/FactoryLayout';

export interface LakshmiNPCHandle {
  group: THREE.Group;
  update: (time: number) => void;
}

/**
 * Area 1 Factory Supervisor NPC: "Lakshmi – Rice Mill Supervisor".
 * Stylized low-poly 3D guide welcoming the explorer in Reception.
 */
export function createSupervisorLakshmi3D(): LakshmiNPCHandle {
  const group = new THREE.Group();
  group.position.set(LAKSHMI_NPC_POS.x, 0, LAKSHMI_NPC_POS.z);
  group.rotation.y = -Math.PI / 5;
  group.userData = { interactKind: 'npc', id: 'supervisor_lakshmi' };

  const skinMat = new THREE.MeshLambertMaterial({ color: 0xd99b66 });
  const tunicMat = new THREE.MeshLambertMaterial({ color: 0x059669 }); // GaonLabs Emerald
  const sashMat = new THREE.MeshLambertMaterial({ color: 0xf59e0b }); // Saffron
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x1c1917 });
  const capMat = new THREE.MeshLambertMaterial({ color: 0xfbbf24 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.95, 8), tunicMat);
  body.position.set(0, 0.48, 0);
  body.castShadow = true;

  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.34), sashMat);
  sash.position.set(0, 0.72, 0.04);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.42), skinMat);
  head.position.set(0, 1.24, 0);
  head.castShadow = true;

  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.45), hairMat);
  hair.position.set(0, 1.38, -0.02);

  // Safety supervisor helmet cap
  const helmet = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.16, 10), capMat);
  helmet.position.set(0, 1.52, 0);

  // Clipboard held in right hand
  const clipboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.36, 0.06),
    new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  );
  clipboard.position.set(0.34, 0.84, 0.22);
  clipboard.rotation.x = -0.35;

  // Floating subtle beacon ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.7, 0.9, 20),
    new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;

  group.add(body, sash, head, hair, helmet, clipboard, ring);

  return {
    group,
    update: (t) => {
      head.position.y = 1.24 + Math.sin(t * 2.2) * 0.02;
      helmet.position.y = 1.52 + Math.sin(t * 2.2) * 0.02;
      ring.scale.setScalar(1 + Math.sin(t * 2.8) * 0.06);
    },
  };
}
