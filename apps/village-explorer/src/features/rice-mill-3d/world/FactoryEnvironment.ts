import * as THREE from 'three';
import { EXIT_DOOR_POS } from './FactoryLayout';

export interface InteractiveTargetRef {
  kind: 'station' | 'npc' | 'exit';
  id: string;
  label: string;
  mesh: THREE.Object3D;
}

/**
 * Builds the low-poly 3D Rice Mill building shell:
 * - Warm concrete floor + colour-coded production floor pads + workflow arrows
 * - Back & Side 3D factory walls with clerestory windows + structural pillars
 * - Overhead steel trusses + inter-machine transfer pipes + warehouse racks + Exit arch
 */
export function buildFactoryEnvironment(scene: THREE.Scene): {
  interactiveRefs: InteractiveTargetRef[];
} {
  const interactiveRefs: InteractiveTargetRef[] = [];

  // 1. Factory Ground Floor Slab (35 x 25)
  const floorGeo = new THREE.BoxGeometry(36, 0.4, 25);
  const floorMat = new THREE.MeshLambertMaterial({ color: 0xe7e0d4 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.set(0, -0.2, 0);
  floor.receiveShadow = true;
  scene.add(floor);

  // Subtle floor grid markings & safety aisle border
  const aisleMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.45 });
  const safetyLine = new THREE.Mesh(new THREE.PlaneGeometry(28, 0.16), aisleMat);
  safetyLine.rotation.x = -Math.PI / 2;
  safetyLine.position.set(0, 0.02, 1.5);
  scene.add(safetyLine);

  // Zone floor pads for visual spatial grouping
  const zonePads: Array<{ x: number; z: number; w: number; d: number; color: number }> = [
    { x: -12.0, z: 5.0, w: 6.8, d: 6.6, color: 0xfde68a }, // Area 1 Receiving
    { x: -10.5, z: -4.8, w: 6.2, d: 5.2, color: 0xbae6fd }, // Area 2 Cleaning
    { x: -2.0, z: -5.4, w: 6.0, d: 5.2, color: 0xfed7aa }, // Area 3 Dehusking
    { x: 6.5, z: -5.2, w: 6.4, d: 5.4, color: 0xc7d2fe }, // Area 4 Milling & QA
    { x: 11.4, z: 0.8, w: 6.2, d: 5.8, color: 0xbbf7d0 }, // Area 5 Packaging
    { x: 4.5, z: 7.0, w: 11.0, d: 5.6, color: 0xfecdd3 }, // Area 6 Warehouse
  ];
  zonePads.forEach((zp) => {
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(zp.w, zp.d),
      new THREE.MeshLambertMaterial({ color: zp.color })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(zp.x, 0.012, zp.z);
    pad.receiveShadow = true;
    scene.add(pad);
  });

  // 2. Back & Side 3D Walls (keep South-East low/open for unobstructed isometric camera)
  const wallMat = new THREE.MeshLambertMaterial({ color: 0xfaf5ef });
  const trimMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });
  const glassMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });

  // North back wall
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(36, 6.2, 0.5), wallMat);
  northWall.position.set(0, 3.1, -12.25);
  northWall.receiveShadow = true;
  scene.add(northWall);

  const northBaseboard = new THREE.Mesh(new THREE.BoxGeometry(36, 0.55, 0.56), trimMat);
  northBaseboard.position.set(0, 0.28, -12.25);
  scene.add(northBaseboard);

  // Clerestory factory windows along North wall
  for (let wx = -13; wx <= 13; wx += 6.5) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.5, 0.58), glassMat);
    win.position.set(wx, 4.1, -12.24);
    scene.add(win);
  }

  // West side wall
  const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.2, 25), wallMat);
  westWall.position.set(-17.75, 3.1, 0);
  westWall.receiveShadow = true;
  scene.add(westWall);

  // Overhead steel ceiling support girders (cutaway height so camera sees cleanly inside!)
  const trussMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  for (let gx = -12; gx <= 12; gx += 8) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 24.5), trussMat);
    beam.position.set(gx, 6.1, 0);
    scene.add(beam);

    const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, 6.2, 0.42), trussMat);
    col.position.set(gx, 3.1, -11.9);
    col.castShadow = true;
    scene.add(col);
  }

  // Overhead conveyor / pneumatic grain transfer pipes connecting Areas 2 -> 3 -> 4 -> 5
  const pipeMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  const addPipe = (x1: number, z1: number, x2: number, z2: number, y: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, len, 8), pipeMat);
    pipe.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    pipe.rotation.z = Math.PI / 2;
    pipe.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    pipe.castShadow = true;
    scene.add(pipe);
  };
  addPipe(-9.5, -5.2, -2.5, -5.8, 3.3);
  addPipe(-1.0, -5.8, 5.8, -5.5, 3.3);
  addPipe(7.4, -5.0, 11.4, -0.5, 3.1);

  // Raw Paddy Storage Burlap Sacks stacked neatly in Reception (Area 1)
  const sackMat = new THREE.MeshLambertMaterial({ color: 0xb45309 });
  const sackLightMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 3; i++) {
      const sack = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.55, 0.8),
        (i + row) % 2 === 0 ? sackMat : sackLightMat
      );
      sack.position.set(-14.3 + (i % 2) * 0.9, 0.28 + row * 0.56, 2.2 + Math.floor(i / 2) * 1.1);
      sack.castShadow = true;
      sack.receiveShadow = true;
      scene.add(sack);
    }
  }

  // Area 6: Metal Storage Racks + Stacked Finished White Rice Bags
  const rackGroup = new THREE.Group();
  const rackPostGeo = new THREE.BoxGeometry(0.16, 3.0, 0.16);
  const shelfGeo = new THREE.BoxGeometry(4.6, 0.12, 2.0);
  const bagMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const bagStripeMat = new THREE.MeshLambertMaterial({ color: 0x059669 });

  [-2.2, 2.2].forEach((rx) => {
    [-0.9, 0.9].forEach((rz) => {
      const post = new THREE.Mesh(rackPostGeo, trussMat);
      post.position.set(rx, 1.5, rz);
      post.castShadow = true;
      rackGroup.add(post);
    });
  });
  [0.9, 2.1].forEach((ry) => {
    const shelf = new THREE.Mesh(shelfGeo, trussMat);
    shelf.position.set(0, ry, 0);
    shelf.receiveShadow = true;
    rackGroup.add(shelf);
    for (let bx = -1.6; bx <= 1.6; bx += 0.85) {
      const riceBag = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.55), bagMat);
      riceBag.position.set(bx, ry + 0.28, -0.35);
      riceBag.castShadow = true;
      rackGroup.add(riceBag);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 0.57), bagStripeMat);
      stripe.position.set(bx, ry + 0.28, -0.35);
      rackGroup.add(stripe);
    }
  });
  rackGroup.position.set(7.0, 0, 7.4);
  scene.add(rackGroup);

  // Dispatch Wooden Pallet with Order Bags (Area 6)
  const palletMat = new THREE.MeshLambertMaterial({ color: 0x92400e });
  const pallet = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.2, 1.8), palletMat);
  pallet.position.set(0.85, 0.1, 7.0);
  pallet.receiveShadow = true;
  scene.add(pallet);
  for (let p = 0; p < 4; p++) {
    const dbag = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.4, 0.6), bagMat);
    dbag.position.set(0.4 + (p % 2) * 0.9, 0.4, 6.6 + Math.floor(p / 2) * 0.75);
    dbag.castShadow = true;
    scene.add(dbag);
  }

  // Exit Factory Gate Arch in South-West Entryway
  const exitGroup = new THREE.Group();
  const frameMat = new THREE.MeshLambertMaterial({ color: 0x059669 });
  const pillarGeo = new THREE.BoxGeometry(0.35, 3.2, 0.35);
  const pLeft = new THREE.Mesh(pillarGeo, frameMat);
  pLeft.position.set(-1.3, 1.6, 0);
  const pRight = new THREE.Mesh(pillarGeo, frameMat);
  pRight.position.set(1.3, 1.6, 0);
  const header = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.6, 0.45), frameMat);
  header.position.set(0, 3.2, 0);
  const matMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 1.5),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.65 })
  );
  matMesh.rotation.x = -Math.PI / 2;
  matMesh.position.set(0, 0.03, 0);
  exitGroup.add(pLeft, pRight, header, matMesh);
  exitGroup.position.set(EXIT_DOOR_POS.x, 0, EXIT_DOOR_POS.z);
  exitGroup.userData = { interactKind: 'exit', id: 'exit_door' };
  scene.add(exitGroup);

  interactiveRefs.push({
    kind: 'exit',
    id: 'exit_door',
    label: 'Exit to Village',
    mesh: exitGroup,
  });

  return { interactiveRefs };
}
