import * as THREE from 'three';
import { AnimatedMachineHandle } from './WeighingStation';

/** Area 3: Twin Rubber-Roll Dehusking Machine + Rotating Rollers + Husk Bin */
export function createDehuskingMachine(): AnimatedMachineHandle {
  const group = new THREE.Group();
  group.position.set(-1.9, 0, -5.8);
  group.userData = { interactKind: 'station', id: 'area_dehusking' };

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 1.9, 2.0),
    new THREE.MeshLambertMaterial({ color: 0xea580c })
  );
  chassis.position.set(0, 0.95, 0);
  chassis.castShadow = true;

  // Overhead grain feed hopper
  const hopper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.35, 1.1, 8),
    new THREE.MeshLambertMaterial({ color: 0xfbbf24 })
  );
  hopper.position.set(0, 2.45, 0);
  hopper.castShadow = true;

  // Counter-rotating visible rubber dehusking rollers
  const rollerMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const rollerL = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.3, 12), rollerMat);
  rollerL.rotation.x = Math.PI / 2;
  rollerL.position.set(-0.42, 1.35, 1.02);
  const rollerR = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.3, 12), rollerMat);
  rollerR.rotation.x = Math.PI / 2;
  rollerR.position.set(0.42, 1.35, 1.02);

  // Golden husk discharge bin
  const huskBin = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.8, 1.0),
    new THREE.MeshLambertMaterial({ color: 0xfde047 })
  );
  huskBin.position.set(1.9, 0.4, 0.3);
  huskBin.castShadow = true;

  const beacon = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.42, 24),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
  );
  beacon.rotation.x = -Math.PI / 2;
  beacon.position.set(0, 0.04, 1.85);

  group.add(chassis, hopper, rollerL, rollerR, huskBin, beacon);

  let isRunning = false;

  return {
    group,
    update: (dt, t) => {
      const omega = isRunning ? 12 : 1.5;
      rollerL.rotation.y += omega * dt;
      rollerR.rotation.y -= omega * 1.25 * dt;
      beacon.scale.setScalar(1 + Math.sin(t * 3.0) * 0.06);
    },
    setActiveVisual: (running, completed) => {
      isRunning = running;
      (beacon.material as THREE.MeshBasicMaterial).color.setHex(completed ? 0x10b981 : 0xf59e0b);
    },
  };
}
