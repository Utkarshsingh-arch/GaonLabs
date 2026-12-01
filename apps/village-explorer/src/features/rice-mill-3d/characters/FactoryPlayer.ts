import * as THREE from 'three';
import {
  AvatarCustomization,
  OUTFIT_COLORS,
  SKIN_TONES,
} from '../../../game/graphics/avatarAppearance';

export interface Player3DHandle {
  group: THREE.Group;
  updateAnimation: (isMoving: boolean, facingRad: number, dt: number) => void;
}

/**
 * Low-poly 3D student character reflecting the student's selected avatar skin tone
 * & outfit palette from avatarAppearance.ts without touching 2D generators.
 */
export function createFactoryPlayer3D(appearance: AvatarCustomization): Player3DHandle {
  const skinHex = SKIN_TONES[appearance.skinTone]?.base || '#f0b27a';
  const outfit = OUTFIT_COLORS[appearance.outfitColor] || OUTFIT_COLORS.saffron;

  const group = new THREE.Group();

  const skinMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(skinHex) });
  const shirtMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(outfit.primary) });
  const pantMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x292524 });
  const accentMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(outfit.accent) });

  // Ground shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 16),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.25 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;

  // Legs (hinged at hip for simple walk cycle)
  const legGeo = new THREE.BoxGeometry(0.22, 0.58, 0.24);
  const legL = new THREE.Mesh(legGeo, pantMat);
  legL.position.set(-0.14, 0.3, 0);
  legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, pantMat);
  legR.position.set(0.14, 0.3, 0);
  legR.castShadow = true;

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.66, 0.34), shirtMat);
  torso.position.set(0, 0.9, 0);
  torso.castShadow = true;

  // Vest/collar accent stripe
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.36), accentMat);
  collar.position.set(0, 0.94, 0.01);

  // Arms
  const armGeo = new THREE.BoxGeometry(0.18, 0.54, 0.2);
  const armL = new THREE.Mesh(armGeo, skinMat);
  armL.position.set(-0.39, 0.88, 0);
  armL.castShadow = true;
  const armR = new THREE.Mesh(armGeo, skinMat);
  armR.position.set(0.39, 0.88, 0);
  armR.castShadow = true;

  // Head & Hair
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.44), skinMat);
  head.position.set(0, 1.48, 0);
  head.castShadow = true;

  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.48), hairMat);
  hair.position.set(0, 1.66, -0.02);

  // Eyes facing +Z forward
  const eyeGeo = new THREE.BoxGeometry(0.07, 0.07, 0.04);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.1, 1.49, 0.22);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.1, 1.49, 0.22);

  group.add(shadow, legL, legR, torso, collar, armL, armR, head, hair, eyeL, eyeR);

  let walkPhase = 0;

  return {
    group,
    updateAnimation: (isMoving, facingRad, dt) => {
      // Smooth facing yaw
      group.rotation.y = facingRad;

      if (isMoving) {
        walkPhase += dt * 11;
        const swing = Math.sin(walkPhase) * 0.45;
        legL.rotation.x = swing;
        legR.rotation.x = -swing;
        armL.rotation.x = -swing * 0.8;
        armR.rotation.x = swing * 0.8;
        torso.position.y = 0.9 + Math.abs(Math.sin(walkPhase)) * 0.04;
      } else {
        legL.rotation.x = 0;
        legR.rotation.x = 0;
        armL.rotation.x = 0;
        armR.rotation.x = 0;
        torso.position.y = 0.9;
      }
    },
  };
}
