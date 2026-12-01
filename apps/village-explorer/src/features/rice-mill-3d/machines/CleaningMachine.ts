import * as THREE from 'three';
import { AnimatedMachineHandle } from './WeighingStation';

/** Area 2: Inclined Vibratory Grain Cleaner, Cyclone Hood, Impurity Bin & Belt */
export function createCleaningMachine(): AnimatedMachineHandle {
  const group = new THREE.Group();
  group.position.set(-10.4, 0, -5.5);
  group.userData = { interactKind: 'station', id: 'area_cleaning' };

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 1.8, 2.0),
    new THREE.MeshLambertMaterial({ color: 0x0284c7 })
  );
  body.position.set(0, 1.0, 0);
  body.castShadow = true;

  // Vibrating angled sieve deck
  const sieve = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.22, 1.4),
    new THREE.MeshLambertMaterial({ color: 0x7dd3fc })
  );
  sieve.position.set(0, 2.05, 0.2);
  sieve.rotation.z = -0.18;
  sieve.castShadow = true;

  // Cyclone dust collector cone on top
  const cyclone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.25, 1.4, 10),
    new THREE.MeshLambertMaterial({ color: 0x38bdf8 })
  );
  cyclone.position.set(-0.9, 2.7, -0.3);
  cyclone.castShadow = true;

  // Spinning blower fan blades inside front grill
  const fanGroup = new THREE.Group();
  fanGroup.position.set(1.52, 1.2, 0);
  const bladeGeo = new THREE.BoxGeometry(0.08, 0.72, 0.14);
  const bladeMat = new THREE.MeshLambertMaterial({ color: 0xfef08a });
  const b1 = new THREE.Mesh(bladeGeo, bladeMat);
  const b2 = new THREE.Mesh(bladeGeo, bladeMat);
  b2.rotation.x = Math.PI / 2;
  fanGroup.add(b1, b2);

  // Impurity & chaff collection bin beside cleaner
  const wasteBin = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.7, 0.9),
    new THREE.MeshLambertMaterial({ color: 0x78350f })
  );
  wasteBin.position.set(-1.9, 0.35, 0.7);
  wasteBin.castShadow = true;

  const beacon = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.42, 24),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
  );
  beacon.rotation.x = -Math.PI / 2;
  beacon.position.set(0, 0.04, 1.9);

  group.add(body, sieve, cyclone, fanGroup, wasteBin, beacon);

  let isRunning = false;

  return {
    group,
    update: (dt, t) => {
      const speed = isRunning ? 10 : 2.2;
      fanGroup.rotation.x += speed * dt;
      sieve.position.x = isRunning ? Math.sin(t * 28) * 0.06 : 0;
      beacon.scale.setScalar(1 + Math.sin(t * 3.1) * 0.06);
    },
    setActiveVisual: (running, completed) => {
      isRunning = running;
      (beacon.material as THREE.MeshBasicMaterial).color.setHex(completed ? 0x10b981 : 0xf59e0b);
    },
  };
}
