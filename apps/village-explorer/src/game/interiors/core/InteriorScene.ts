import Phaser from 'phaser';
import {
  GridPoint,
  InteriorDefinition,
  InteriorFacilityId,
} from './InteriorDefinition';
import { getInteriorDefinition } from './InteriorRegistry';
import {
  gridToScreen,
  inputToIsoGridDelta,
  screenToGrid,
} from './IsometricCoordinates';
import { moveWithIsoCollision } from './InteriorCollision';
import { computeIsoDepth } from './InteriorDepthSorter';
import { generateIsometricAssets } from './IsometricRenderer';
import { interiorTransition } from './InteriorTransition';
import { InteriorInputSystem } from '../systems/InteriorInputSystem';
import { InteriorNPCSystem } from '../systems/InteriorNPCSystem';
import { InteriorInteractionSystem } from '../systems/InteriorInteractionSystem';
import { eventBus } from '../../eventBus';
import { progressStore } from '../../../storage/progressStore';
import { Direction } from '../../entities/Avatar';

interface InteriorLaunchData {
  facilityId: InteriorFacilityId;
  spawnOverride?: GridPoint;
  completedStationIds?: string[];
}

/**
 * Single reusable 2.5D Isometric Phaser 3 Scene capable of rendering any facility
 * defined in INTERIOR_REGISTRY with diamond tiles, 3D walls, machinery, NPCs,
 * depth sorting, collision, and smooth camera following.
 */
export class InteriorScene extends Phaser.Scene {
  private def!: InteriorDefinition;
  private originX = 720;
  private originY = 140;
  private playerGrid: GridPoint = { x: 2, y: 2 };
  private clickTargetGrid: GridPoint | null = null;
  private avatarSprite!: Phaser.GameObjects.Sprite;
  private currentDir: Direction = 's';
  private isMoving = false;
  private inputSystem!: InteriorInputSystem;
  private interactionSystem!: InteriorInteractionSystem;
  private isPausedForStation = false;
  private gridSaveTimerMs = 0;

  private onPause = () => {
    this.isPausedForStation = true;
    this.clickTargetGrid = null;
    if (this.isMoving) {
      this.isMoving = false;
      this.playSafeAnim(`avatar_idle_${this.currentDir}`);
    }
  };

  private onResume = () => {
    this.isPausedForStation = false;
  };

  private onStationDone = (payload: { facilityId: string; stationId: string }) => {
    if (this.def && payload?.facilityId === this.def.id) {
      this.interactionSystem?.markStationCompleted(payload.stationId);
    }
  };

  private onExitReq = (payload?: { facilityId?: string }) => {
    if (!this.def || (payload?.facilityId && payload.facilityId !== this.def.id)) return;
    void interiorTransition.exitToVillage(this);
  };

  private onZoomAdjust = (delta: number) => {
    const cam = this.cameras?.main;
    if (!cam) return;
    cam.setZoom(Phaser.Math.Clamp(cam.zoom + delta, 0.85, 1.55));
  };

  constructor() {
    super('InteriorScene');
  }

  create(data: InteriorLaunchData): void {
    const facilityId = data?.facilityId || 'rice_mill';
    const def = getInteriorDefinition(facilityId);
    if (!def) {
      void interiorTransition.exitToVillage(this);
      return;
    }

    this.def = def;
    this.isPausedForStation = false;
    this.clickTargetGrid = null;

    // Ensure procedural isometric assets exist (no-op if already generated in BootScene)
    generateIsometricAssets(this);

    // Center diamond map origin cleanly inside world bounds
    const isoW = (def.mapWidth + def.mapHeight) * (def.tileWidth / 2);
    const isoH = (def.mapWidth + def.mapHeight) * (def.tileHeight / 2);
    this.originX = def.mapHeight * (def.tileWidth / 2) + 220;
    this.originY = 170;
    const worldW = isoW + 440;
    const worldH = isoH + 340;

    this.cameras.main.setBackgroundColor('#0f172a');
    this.cameras.main.setBounds(0, 0, worldW, worldH);

    // 1. Isometric Diamond Floor Grid
    for (let gx = 0; gx < def.mapWidth; gx++) {
      for (let gy = 0; gy < def.mapHeight; gy++) {
        const pos = gridToScreen(gx, gy, this.originX, this.originY, def.tileWidth, def.tileHeight);
        const checker = (gx + gy) % 2 === 0 ? 'a' : 'b';
        const key = `iso_floor_${def.theme}_${checker}`;
        const tile = this.add.image(pos.x, pos.y, key);
        tile.setDepth(1);
      }
    }

    // 2. Industrial Flow / Safety Markings
    if (def.floorMarkings?.length) {
      const gfx = this.add.graphics().setDepth(3);
      def.floorMarkings.forEach((m) => {
        const p1 = gridToScreen(m.from.x, m.from.y, this.originX, this.originY, def.tileWidth, def.tileHeight);
        const p2 = gridToScreen(m.to.x, m.to.y, this.originX, this.originY, def.tileWidth, def.tileHeight);
        gfx.lineStyle(3, m.color, 0.45);
        gfx.lineBetween(p1.x, p1.y, p2.x, p2.y);
      });
    }

    // 3. Perimeter Isometric Back Walls (North-West & North-East room perimeter + interior partitions)
    for (let gx = 0; gx < def.mapWidth; gx++) {
      const pos = gridToScreen(gx, 0, this.originX, this.originY, def.tileWidth, def.tileHeight);
      const wall = this.add.image(pos.x + 16, pos.y - 8, `iso_wall_ne_${def.theme}`);
      wall.setOrigin(0.5, 0.85);
      wall.setDepth(computeIsoDepth(gx, -0.35, 0));
    }
    for (let gy = 0; gy < def.mapHeight; gy++) {
      const pos = gridToScreen(0, gy, this.originX, this.originY, def.tileWidth, def.tileHeight);
      const wall = this.add.image(pos.x - 16, pos.y - 8, `iso_wall_nw_${def.theme}`);
      wall.setOrigin(0.5, 0.85);
      wall.setDepth(computeIsoDepth(-0.35, gy, 0));
    }

    def.walls.forEach((w) => {
      for (let i = 0; i < w.length; i++) {
        const gx = w.orientation === 'ne' ? w.gridX + i : w.gridX;
        const gy = w.orientation === 'nw' ? w.gridY + i : w.gridY;
        const pos = gridToScreen(gx, gy, this.originX, this.originY, def.tileWidth, def.tileHeight);
        const wall = this.add.image(pos.x, pos.y, `iso_wall_${w.orientation}_${def.theme}`);
        wall.setOrigin(0.5, 0.85);
        wall.setDepth(computeIsoDepth(gx, gy, -5));
      }
    });

    // 4. Layered Isometric Machinery, Tanks, Conveyors & Equipment
    def.objects.forEach((obj, idx) => {
      const pos = gridToScreen(obj.gridX, obj.gridY, this.originX, this.originY, def.tileWidth, def.tileHeight);
      const key = this.textures.exists(obj.textureKey) ? obj.textureKey : 'iso_prop_crates';
      const spr = this.add.image(pos.x, pos.y + 8, key);
      spr.setOrigin(0.5, 0.82);
      if (obj.scale) spr.setScale(obj.scale);
      spr.setDepth(computeIsoDepth(obj.gridX, obj.gridY, obj.depthOffset ?? 10));

      // Subtle low-cost animation on active machines
      if (obj.animatedKind === 'conveyor' || obj.animatedKind === 'pulse') {
        this.tweens.add({
          targets: spr,
          scaleY: (obj.scale ?? 1) * 1.03,
          duration: 950 + (idx % 3) * 180,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      } else if (obj.animatedKind === 'turbine' || obj.animatedKind === 'bubbler') {
        this.tweens.add({
          targets: spr,
          y: pos.y + 6,
          duration: 700 + (idx % 4) * 120,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    });

    // 5. Player Explorer Avatar (Reusing custom 48x48 avatar_sheet!)
    const startGrid = data?.spawnOverride || def.playerSpawn;
    this.playerGrid = { x: startGrid.x, y: startGrid.y };
    const spawnScreen = gridToScreen(
      this.playerGrid.x,
      this.playerGrid.y,
      this.originX,
      this.originY,
      def.tileWidth,
      def.tileHeight
    );
    const hasAvatarSheet = this.textures.exists('avatar_sheet');
    this.avatarSprite = this.add.sprite(spawnScreen.x, spawnScreen.y, hasAvatarSheet ? 'avatar_sheet' : 'npc_engineer', 0);
    this.avatarSprite.setOrigin(0.5, 0.84);
    this.avatarSprite.setDepth(computeIsoDepth(this.playerGrid.x, this.playerGrid.y, 20));
    this.playSafeAnim('avatar_idle_s');

    // 6. Camera follow + pinch/wheel zoom
    this.cameras.main.centerOn(spawnScreen.x, spawnScreen.y);
    this.cameras.main.startFollow(this.avatarSprite, true, 0.14, 0.14);
    this.cameras.main.setZoom(1.12);
    this.cameras.main.fadeIn(220, 15, 23, 42);

    this.input.on('wheel', (_p: Phaser.Input.Pointer, _objs: unknown, _dx: number, dy: number) => {
      if (this.isPausedForStation) return;
      this.onZoomAdjust(dy > 0 ? -0.08 : 0.08);
    });

    // Pointer floor click-to-walk (using inverse isometric projection screenToGrid!)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isPausedForStation) return;
      // Ignore clicks directly hitting an interactive UI/station sprite (handled via gameobjectdown)
      const hitObjs = this.input.hitTestPointer(pointer);
      if (hitObjs.length > 0) return;

      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const targetGrid = screenToGrid(
        worldPt.x,
        worldPt.y,
        this.originX,
        this.originY,
        this.def.tileWidth,
        this.def.tileHeight
      );
      if (
        targetGrid.x > 0.5 &&
        targetGrid.x < this.def.mapWidth - 0.5 &&
        targetGrid.y > 0.5 &&
        targetGrid.y < this.def.mapHeight - 0.5
      ) {
        this.clickTargetGrid = targetGrid;
      }
    });

    // 7. Systems (Input, NPCs, Station Proximity + Exit)
    this.inputSystem = new InteriorInputSystem(this);
    new InteriorNPCSystem(this, def, this.originX, this.originY);
    this.interactionSystem = new InteriorInteractionSystem(
      this,
      def,
      this.originX,
      this.originY,
      data?.completedStationIds || []
    );

    eventBus.on('interior:modalOpen', this.onPause);
    eventBus.on('interior:modalClose', this.onResume);
    eventBus.on('interior:stationCompleted', this.onStationDone);
    eventBus.on('interior:exitRequested', this.onExitReq);
    eventBus.on('interior:zoom', this.onZoomAdjust);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanupListeners, this);
  }

  private cleanupListeners(): void {
    this.inputSystem?.destroy();
    eventBus.off('interior:modalOpen', this.onPause);
    eventBus.off('interior:modalClose', this.onResume);
    eventBus.off('interior:stationCompleted', this.onStationDone);
    eventBus.off('interior:exitRequested', this.onExitReq);
    eventBus.off('interior:zoom', this.onZoomAdjust);
  }

  private playSafeAnim(key: string): void {
    if (this.anims.exists(key)) {
      this.avatarSprite.anims.play(key, true);
    }
  }

  private resolveDirection(screenDx: number, screenDy: number): Direction {
    if (Math.abs(screenDx) < 0.05 && Math.abs(screenDy) < 0.05) return this.currentDir;
    if (screenDy > 0.35) {
      if (screenDx < -0.35) return 'sw';
      if (screenDx > 0.35) return 'se';
      return 's';
    }
    if (screenDy < -0.35) {
      if (screenDx < -0.35) return 'nw';
      if (screenDx > 0.35) return 'ne';
      return 'n';
    }
    return screenDx < 0 ? 'w' : 'e';
  }

  update(_time: number, delta: number): void {
    if (!this.def || !this.inputSystem || this.isPausedForStation) return;

    const dt = Math.min(delta / 1000, 0.05);
    const moveSpeedGrid = 3.4;

    const { dx, dy } = this.inputSystem.getMovementVector();
    let gridDelta = inputToIsoGridDelta(dx, dy);

    if (dx !== 0 || dy !== 0) {
      this.clickTargetGrid = null;
    } else if (this.clickTargetGrid) {
      const tx = this.clickTargetGrid.x - this.playerGrid.x;
      const ty = this.clickTargetGrid.y - this.playerGrid.y;
      const dist = Math.hypot(tx, ty);
      if (dist < 0.14) {
        this.clickTargetGrid = null;
      } else {
        gridDelta = { x: tx / dist, y: ty / dist };
      }
    }

    if (gridDelta.x !== 0 || gridDelta.y !== 0) {
      const nextPos = moveWithIsoCollision(
        this.playerGrid,
        gridDelta.x * moveSpeedGrid * dt,
        gridDelta.y * moveSpeedGrid * dt,
        this.def
      );

      const movedScreen = gridToScreen(
        nextPos.x,
        nextPos.y,
        this.originX,
        this.originY,
        this.def.tileWidth,
        this.def.tileHeight
      );
      const prevScreen = gridToScreen(
        this.playerGrid.x,
        this.playerGrid.y,
        this.originX,
        this.originY,
        this.def.tileWidth,
        this.def.tileHeight
      );

      this.playerGrid = nextPos;
      this.avatarSprite.setPosition(movedScreen.x, movedScreen.y);
      this.avatarSprite.setDepth(computeIsoDepth(nextPos.x, nextPos.y, 20));

      const sdx = movedScreen.x - prevScreen.x;
      const sdy = movedScreen.y - prevScreen.y;
      const norm = Math.hypot(sdx, sdy) || 1;
      this.currentDir = this.resolveDirection(sdx / norm, sdy / norm);
      this.isMoving = true;
      this.playSafeAnim(`avatar_walk_${this.currentDir}`);

      // Throttled position persistence for seamless interrupted session resume
      this.gridSaveTimerMs += delta;
      if (this.gridSaveTimerMs >= 1200) {
        this.gridSaveTimerMs = 0;
        void progressStore.saveInteriorPosition(this.def.id, this.playerGrid);
      }
    } else if (this.isMoving) {
      this.isMoving = false;
      this.playSafeAnim(`avatar_idle_${this.currentDir}`);
    }

    this.interactionSystem.update(this.playerGrid);

    if (this.inputSystem.isInteractJustPressed()) {
      this.interactionSystem.triggerActiveInteraction();
    }
  }
}
