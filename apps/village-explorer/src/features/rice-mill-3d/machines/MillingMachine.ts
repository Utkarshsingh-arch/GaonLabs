import * as THREE from 'three';
import { AnimatedMachineHandle } from './WeighingStation';

/** Area 4: Cylindrical Rice Polisher Mill + White Grain Collector + QA Inspection Table */
export function createMillingMachine(): AnimatedMachineHandle {
  const group = new THREE.Group();
  group.position.set(6.6, 0, -5.6);
  group.userData = { interactKind: 'station', id: 'area_milling' };

  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.15, 2.4, 12),
    new THREE.MeshLambertMaterial({ color: 0x4f46e5 })
  );
  drum.position.set(-0.6, 1.2, 0);
  drum.castShadow = true;

  const capRotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.6, 0.35, 8),
    new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
  );
  capRotor.position.set(-0.6, 2.55, 0);

  // Quality Inspection Table next to polisher
  const tableTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.14, 1.2),
    new THREE.MeshLambertMaterial({ color: 0xfef3c7 })
  );
  tableTop.position.set(1.2, 0.9, 0.4);
  tableTop.castShadow = true;

  const tableBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.85, 0.9),
    new THREE.MeshLambertMaterial({ color: 0x92400e })
  );
  tableBase.position.set(1.2, 0.42, 0.4);

  // Rice sample bowls
  const sampleWhite = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.2, 0.14, 10),
    new THREE.MeshLambertMaterial({ color: 0xffffff })
  );
  sampleWhite.position.set(0.85, 1.04, 0.4);

  const sampleBrown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.2, 0.14, 10),
    new THREE.MeshLambertMaterial({ color: 0xd97706 })
  );
  sampleBrown.position.set(1.5, 1.04, 0.4);

  const beacon = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.42, 24),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
  );
  beacon.rotation.x = -Math.PI / 2;
  beacon.position.set(0, 0.04, 1.8);

  group.add(drum, capRotor, tableTop, tableBase, sampleWhite, sampleBrown, beacon);

  let isRunning = false;

  return {
    group,
    update: (dt, t) => {
      capRotor.rotation.y += (isRunning ? 8 : 1.2) * dt;
      beacon.scale.setScalar(1 + Math.sin(t * 2.9) * 0.06);
    },
    setActiveVisual: (running, completed) => {
      isRunning = running;
      (beacon.material as THREE.MeshBasicMaterial).color.setHex(completed ? 0x10b981 : 0xf59e0b);
    },
  };
}
