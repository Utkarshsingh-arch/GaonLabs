import * as THREE from 'three';
import { AnimatedMachineHandle } from './WeighingStation';

/** Area 5: Packaging Hopper, Sealing Machine & Animated Conveyor Sacks */
export function createPackagingMachine(): AnimatedMachineHandle {
  const group = new THREE.Group();
  group.position.set(11.4, 0, 0.4);
  group.userData = { interactKind: 'station', id: 'area_packaging' };

  // Overhead weighing chute
  const chute = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.4, 1.5, 10),
    new THREE.MeshLambertMaterial({ color: 0x16a34a })
  );
  chute.position.set(-1.1, 2.3, 0);
  chute.castShadow = true;

  // Conveyor belt frame
  const belt = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.35, 1.3),
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  );
  belt.position.set(0, 0.72, 0);
  belt.castShadow = true;

  const legGeo = new THREE.BoxGeometry(0.18, 0.7, 0.18);
  const legMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  [
    [-1.8, -0.5],
    [1.8, -0.5],
    [-1.8, 0.5],
    [1.8, 0.5],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, 0.35, lz);
    group.add(leg);
  });

  // Animated sealed white sacks traveling along belt
  const sackGeo = new THREE.BoxGeometry(0.68, 0.4, 0.52);
  const sackMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const sacks: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(sackGeo, sackMat);
    s.position.set(-1.4 + i * 1.3, 1.1, 0);
    s.castShadow = true;
    group.add(s);
    sacks.push(s);
  }

  const beacon = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.42, 24),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
  );
  beacon.rotation.x = -Math.PI / 2;
  beacon.position.set(-1.0, 0.04, 1.85);

  group.add(chute, belt, beacon);

  let isRunning = false;

  return {
    group,
    update: (dt, t) => {
      const speed = isRunning ? 1.6 : 0.45;
      sacks.forEach((s) => {
        s.position.x += speed * dt;
        if (s.position.x > 1.75) s.position.x = -1.75;
      });
      beacon.scale.setScalar(1 + Math.sin(t * 3.1) * 0.06);
    },
    setActiveVisual: (running, completed) => {
      isRunning = running;
      (beacon.material as THREE.MeshBasicMaterial).color.setHex(completed ? 0x10b981 : 0xf59e0b);
    },
  };
}
