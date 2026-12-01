import * as THREE from 'three';

export interface AnimatedMachineHandle {
  group: THREE.Group;
  update: (dt: number, time: number) => void;
  setActiveVisual: (running: boolean, completed: boolean) => void;
}

function createBeaconRing(color: number): THREE.Mesh {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.42, 24),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  return ring;
}

/** Area 1: Platform Weighing Scale + Upright Dial Pillar + Sample Paddy Bag */
export function createWeighingStation(): AnimatedMachineHandle {
  const group = new THREE.Group();
  group.position.set(-11.0, 0, 4.3);
  group.userData = { interactKind: 'station', id: 'area_receiving' };

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.25, 1.6),
    new THREE.MeshLambertMaterial({ color: 0x64748b })
  );
  base.position.set(0, 0.13, 0);
  base.castShadow = true;
  base.receiveShadow = true;

  const bag = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.5, 0.7),
    new THREE.MeshLambertMaterial({ color: 0xd97706 })
  );
  bag.position.set(-0.2, 0.5, 0);
  bag.castShadow = true;

  const pole = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 1.9, 0.2),
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  );
  pole.position.set(0.8, 0.95, -0.5);
  pole.castShadow = true;

  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.48, 0.25),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  screen.position.set(0.8, 1.95, -0.45);

  const beacon = createBeaconRing(0xf59e0b);
  beacon.position.set(0, 0.04, 1.25);

  group.add(base, bag, pole, screen, beacon);

  return {
    group,
    update: (_dt, t) => {
      beacon.scale.setScalar(1 + Math.sin(t * 3.2) * 0.06);
    },
    setActiveVisual: (running, completed) => {
      (screen.material as THREE.MeshBasicMaterial).color.setHex(running ? 0xfacc15 : 0x22c55e);
      (beacon.material as THREE.MeshBasicMaterial).color.setHex(completed ? 0x10b981 : 0xf59e0b);
    },
  };
}
