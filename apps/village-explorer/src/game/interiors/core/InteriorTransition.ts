import Phaser from 'phaser';
import {
  ExteriorReturnState,
  InteriorFacilityId,
} from './InteriorDefinition';
import { EXTERIOR_FACILITY_BUILDINGS, getInteriorDefinition } from './InteriorRegistry';
import { progressStore } from '../../../storage/progressStore';
import { eventBus } from '../../eventBus';

/**
 * Coordinates safe, single-flight cinematic transitions between the overworld VillageScene
 * and the single reusable 2.5D Isometric InteriorScene.
 * Preserves VillageScene via sleep/wake (no scene destruction or second Phaser.Game).
 */
class InteriorTransitionController {
  private transitioning = false;
  private currentFacilityId: InteriorFacilityId | null = null;
  private returnState: ExteriorReturnState | null = null;

  public isTransitioning(): boolean {
    return this.transitioning;
  }

  public getCurrentFacilityId(): InteriorFacilityId | null {
    return this.currentFacilityId;
  }

  public isInsideInterior(): boolean {
    return this.currentFacilityId !== null;
  }

  public async enterFacility(
    villageScene: Phaser.Scene & {
      getAvatar?: () => Phaser.Physics.Arcade.Sprite & { getDirection?: () => string };
      setInteriorTransitionPaused?: (paused: boolean) => void;
    },
    facilityId: InteriorFacilityId,
    options?: { resumeGridPos?: { x: number; y: number } }
  ): Promise<boolean> {
    if (this.transitioning || this.currentFacilityId === facilityId) return false;
    const def = getInteriorDefinition(facilityId);
    if (!def) return false;

    this.transitioning = true;
    villageScene.setInteriorTransitionPaused?.(true);

    const avatar = villageScene.getAvatar?.();
    const cam = villageScene.cameras.main;

    // 1. Capture exact exterior state so exit restores position, direction, scroll & zoom cleanly
    if (avatar) {
      this.returnState = {
        x: avatar.x,
        y: avatar.y,
        direction: avatar.getDirection?.() || 's',
        scrollX: cam.scrollX,
        scrollY: cam.scrollY,
        zoom: cam.zoom,
      };
    }

    const building = EXTERIOR_FACILITY_BUILDINGS.find((b) => b.id === facilityId);
    const doorX = building ? building.tileX * 32 : avatar?.x ?? 400;
    const doorY = building ? building.tileY * 32 - 8 : avatar?.y ?? 400;

    // 2. Respect prefers-reduced-motion gracefully for instant / short transition
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const finishEntry = async () => {
      this.currentFacilityId = facilityId;
      await progressStore.recordInteriorVisit(facilityId, this.returnState ?? undefined);

      // Sleep exterior world cleanly without destroying existing state
      villageScene.scene.sleep('VillageScene');

      // Launch shared reusable InteriorScene with target configuration
      const savedProgress = await progressStore.getInteriorProgress();
      villageScene.scene.launch('InteriorScene', {
        facilityId,
        spawnOverride: options?.resumeGridPos,
        completedStationIds: savedProgress.completedStationIds[facilityId] || [],
      });

      this.transitioning = false;
      eventBus.emit('interior:entered', {
        facilityId,
        name: def.name,
        definition: def,
      });
    };

    if (reducedMotion || !cam || !villageScene.tweens) {
      await finishEntry();
      return true;
    }

    // 3. Cinematic camera pan & zoom toward doorway + glowing threshold
    cam.stopFollow();
    const doorGlow = villageScene.add
      .ellipse(doorX, doorY + 4, 40, 18, 0xfbbf24, 0.75)
      .setDepth(2100);

    if (avatar) {
      villageScene.tweens.add({
        targets: avatar,
        x: doorX,
        y: Math.max(doorY + 10, avatar.y - 6),
        duration: 280,
        ease: 'Sine.easeInOut',
      });
    }

    villageScene.tweens.add({
      targets: cam,
      scrollX: doorX - cam.width / 2,
      scrollY: doorY - cam.height / 2,
      zoom: Math.min(1.65, cam.zoom + 0.34),
      duration: 360,
      ease: 'Quad.easeInOut',
    });

    cam.fadeOut(280, 15, 23, 42);
    villageScene.time.delayedCall(340, async () => {
      doorGlow.destroy();
      cam.resetFX();
      await finishEntry();
    });

    return true;
  }

  public async exitToVillage(interiorScene: Phaser.Scene): Promise<boolean> {
    if (this.transitioning || !this.currentFacilityId) return false;
    this.transitioning = true;

    const exitedId = this.currentFacilityId;
    const cam = interiorScene.cameras.main;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const finishExit = async () => {
      const manager = interiorScene.scene;
      interiorScene.scene.stop('InteriorScene');

      const villageScene = manager.get('VillageScene') as
        | (Phaser.Scene & {
            getAvatar?: () => Phaser.Physics.Arcade.Sprite;
            setInteriorTransitionPaused?: (paused: boolean) => void;
          })
        | undefined;

      manager.wake('VillageScene');

      if (villageScene && this.returnState) {
        const avatar = villageScene.getAvatar?.();
        if (avatar) {
          avatar.setPosition(this.returnState.x, this.returnState.y);
          avatar.setVelocity(0, 0);
        }
        const vCam = villageScene.cameras.main;
        vCam.setZoom(this.returnState.zoom);
        if (avatar) {
          vCam.startFollow(avatar, true, 0.1, 0.1);
        }
        vCam.scrollX = this.returnState.scrollX;
        vCam.scrollY = this.returnState.scrollY;
        vCam.fadeIn(220, 15, 23, 42);
        villageScene.setInteriorTransitionPaused?.(false);
      }

      this.currentFacilityId = null;
      this.transitioning = false;
      await progressStore.clearActiveInteriorFacility();
      eventBus.emit('interior:exited', { facilityId: exitedId });
    };

    if (reducedMotion || !cam) {
      await finishExit();
      return true;
    }

    cam.fadeOut(220, 15, 23, 42);
    interiorScene.time.delayedCall(240, () => {
      void finishExit();
    });
    return true;
  }

  public resetForTests(): void {
    this.transitioning = false;
    this.currentFacilityId = null;
    this.returnState = null;
  }
}

export const interiorTransition = new InteriorTransitionController();
