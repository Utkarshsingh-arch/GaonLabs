import Phaser from 'phaser';
import villageMapData from '../data/village.json';
import { TILE_SIZE } from '../config';
import { Avatar } from '../entities/Avatar';
import { InputSystem } from '../systems/InputSystem';
import { ZoneSystem } from '../systems/ZoneSystem';
import { InteractionSystem } from '../systems/InteractionSystem';
import { VehicleSystem } from '../systems/VehicleSystem';
import { NpcSystem } from '../systems/NpcSystem';
import { ExplorationFactSystem } from '../systems/ExplorationFactSystem';
import {
  VILLAGE_BUILDINGS,
  VILLAGE_TREES,
  VILLAGE_PROPS,
  TREE_INFO,
} from '../data/villageEntities';
import { generateAvatarAssets } from '../graphics/AvatarGenerator';
import { decodeAvatarId } from '../graphics/avatarAppearance';
import { eventBus } from '../eventBus';
import { InteriorFacilityId } from '../interiors/core/InteriorDefinition';
import { EXTERIOR_FACILITY_BUILDINGS } from '../interiors/core/InteriorRegistry';
import { ensureInteriorsRegistered } from '../interiors/maps';
import { interiorTransition } from '../interiors/core/InteriorTransition';
import type { VillageWorldState } from '../../learning/worldStateEngine';

export class VillageScene extends Phaser.Scene {
  private map!: Phaser.Tilemaps.Tilemap;
  private obstaclesLayer!: Phaser.Tilemaps.TilemapLayer;
  private avatar!: Avatar;
  private inputSystem!: InputSystem;
  private zoneSystem!: ZoneSystem;
  private interactionSystem!: InteractionSystem;
  private vehicleSystem!: VehicleSystem;
  private npcSystem!: NpcSystem;
  private trainSprite?: Phaser.GameObjects.Image;
  private trainSpeed: number = 92;
  private trainWaitMs: number = 0;
  private factSystem!: ExplorationFactSystem;
  private isPausedForLab: boolean = false;
  private isPausedForTransition: boolean = false;
  private dynamicSimMarkers: Phaser.GameObjects.Container | null = null;
  private storyClueMarkers: Phaser.GameObjects.Container | null = null;
  private scenarioTintRect: Phaser.GameObjects.Rectangle | null = null;
  private nightOverlay?: Phaser.GameObjects.Rectangle;
  private streetLamps: Array<{ sprite: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Arc }> = [];
  private waterPumpSprite?: Phaser.GameObjects.Image;
  private pumpStatusLabel?: Phaser.GameObjects.Text;
  private pumpWaterStream?: Phaser.GameObjects.Ellipse;
  private solarStatusBadge?: Phaser.GameObjects.Text;
  private lightsPowered: boolean = false;

  constructor() {
    super('VillageScene');
  }

  create(): void {
    // 1. Ensure tilemap is seeded in cache with valid orientation
    if (!this.cache.tilemap.has('village_map')) {
      this.cache.tilemap.add('village_map', {
        format: Phaser.Tilemaps.Formats.TILED_JSON,
        data: villageMapData,
      });
    }

    // 2. Create Tilemap from cache
    this.map = this.make.tilemap({ key: 'village_map' });
    let tileset = this.map.addTilesetImage('village_tiles', 'village_tiles', TILE_SIZE, TILE_SIZE, 0, 0);

    if (!tileset && this.map.tilesets.length > 0) {
      tileset = this.map.addTilesetImage(
        this.map.tilesets[0].name,
        'village_tiles',
        TILE_SIZE,
        TILE_SIZE,
        0,
        0
      );
    }

    // 3. Create Ground & Invisible Collision Obstacles Layers
    if (tileset) {
      const ground = this.map.createLayer('Ground', tileset, 0, 0);
      ground?.setDepth(0);

      const obstacles = this.map.createLayer('Obstacles', tileset, 0, 0);
      if (obstacles) {
        obstacles.setDepth(1);
        obstacles.setVisible(false); // Invisible solid footprints beneath 2.5D sprites
        this.obstaclesLayer = obstacles;
        this.obstaclesLayer.setCollisionByExclusion([0]);
      }
    }

    // 4. Set Physics World Bounds to Expanded Map Dimensions (56*32 x 42*32 = 1792 x 1344)
    const mapW = this.map.widthInPixels || 1792;
    const mapH = this.map.heightInPixels || 1344;
    this.physics.world.setBounds(0, 0, mapW, mapH);

    // 5. Spawn Upgraded Explorer Avatar at Central Village Chowk (tile 27.5, 20.5)
    this.avatar = new Avatar(this, 27.5 * TILE_SIZE, 20.5 * TILE_SIZE);

    // 6. Setup Physics Collision with building footprints, water & perimeter
    if (this.obstaclesLayer) {
      this.physics.add.collider(this.avatar, this.obstaclesLayer);
    }

    // 7. Core Input, Zone & Unified Interaction Systems
    this.inputSystem = new InputSystem(this);
    this.zoneSystem = new ZoneSystem(this, this.avatar, this.map);
    this.interactionSystem = new InteractionSystem(this, this.avatar);

    // 8. Stage 1 & 2: Render 2.5D Water Glints, Props, Buildings & Trees with Y-Depth Sorting
    this.renderWaterGlints();
    this.renderEnvironmentProps();
    this.renderBuildings();
    this.renderTrees();

    // 9. Stage 4 & Civic Expansion: Spawn Village Vehicles, Purposeful NPCs & Express Train
    this.vehicleSystem = new VehicleSystem(this, this.avatar, this.interactionSystem);
    this.npcSystem = new NpcSystem(this, this.interactionSystem);
    this.spawnVillageExpressTrain();
    this.createReactiveWorldObjects(mapW, mapH);

    // 10. Stage 5: Random Context-Aware Exploration Fact Controller
    this.factSystem = new ExplorationFactSystem({
      cooldownMs: 22000,
      minTravelDistancePx: 260,
      recentHistorySize: 8,
    });

    // 11. Camera Follow with Smooth Lerp, Slight Elevated Top-Down Feel & Bounds
    this.cameras.main.setBounds(0, 0, mapW, mapH);
    this.cameras.main.startFollow(this.avatar, true, 0.1, 0.1);
    this.cameras.main.setZoom(1.22);

    // 12. Pause/Resume Listeners for Lab & Learning House Modals
    eventBus.on('lab:open', () => {
      this.isPausedForLab = true;
      this.avatar.updateMovement(0, 0);
    });

    eventBus.on('lab:close', () => {
      this.isPausedForLab = false;
    });

    ensureInteriorsRegistered();
    eventBus.on('facility:enter', (d?: { id?: InteriorFacilityId; resumeGridPos?: { x: number; y: number } }) => {
      if (!d?.id || this.scene.isSleeping('VillageScene')) return;
      void interiorTransition.enterFacility(this, d.id, { resumeGridPos: d.resumeGridPos });
    });

    // Live character appearance sync when student picks/customises Boy or Girl avatar
    eventBus.on('avatar:update', (avatarId: string) => {
      const appearance = decodeAvatarId(avatarId);
      generateAvatarAssets(this, appearance);
    });

    // Live simulation visual feedback (placed structures + crisis atmosphere tint)
    this.dynamicSimMarkers = this.add.container(0, 0).setDepth(1980);
    this.storyClueMarkers = this.add.container(0, 0).setDepth(1985);
    this.scenarioTintRect = this.add
      .rectangle(mapW / 2, mapH / 2, mapW, mapH, 0x000000, 0)
      .setDepth(1998);

    eventBus.on('sim:updated', (payload?: { state?: { buildings?: Array<{ id: string; name: string; type: string; tileX: number; tileY: number; removable?: boolean }>; conditions?: { scenario?: string } } }) => {
      this.syncSimulationVisuals(payload?.state);
    });

    const syncStory = (story?: { clueTargets?: Array<{ id: string; icon: string; tileX: number; tileY: number; locationName: string }>; collectedClueIds?: string[] } | null) => {
      this.syncStoryClueVisuals(story);
    };
    eventBus.on('story:started', syncStory);
    eventBus.on('story:clueFound', (d?: { story?: { clueTargets?: Array<{ id: string; icon: string; tileX: number; tileY: number; locationName: string }>; collectedClueIds?: string[] } }) => {
      this.syncStoryClueVisuals(d?.story);
    });
    eventBus.on('story:completed', () => {
      this.syncStoryClueVisuals(null);
    });

    const onWorldStateUpdated = (worldState: VillageWorldState) => {
      this.applyWorldState(worldState);
    };
    const onEntityStateChanged = (payload: { target: string; state: string }) => {
      if (payload.target === 'village_lights') {
        this.setVillageLightsPowered(payload.state === 'powered');
      } else if (payload.target === 'pump_01') {
        this.setWaterPumpRunning(payload.state === 'running');
      }
    };
    eventBus.on('world:state-updated', onWorldStateUpdated);
    eventBus.on('world:entity-state-changed', onEntityStateChanged);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      eventBus.off('world:state-updated', onWorldStateUpdated);
      eventBus.off('world:entity-state-changed', onEntityStateChanged);
    });

    // Notify UI that the village scene is live
    eventBus.emit('scene:ready', {
      mapWidth: mapW,
      mapHeight: mapH,
      avatarX: this.avatar.x,
      avatarY: this.avatar.y,
    });
  }

  private createReactiveWorldObjects(mapW: number, mapH: number): void {
    this.nightOverlay = this.add.rectangle(0, 0, mapW, mapH, 0x0b1120, 0);
    this.nightOverlay.setOrigin(0, 0);
    this.nightOverlay.setDepth(1900);

    const pumpX = 25.0 * TILE_SIZE;
    const pumpY = 16.5 * TILE_SIZE;
    this.waterPumpSprite = this.add.image(pumpX, pumpY, 'prop_pump_idle');
    this.waterPumpSprite.setOrigin(0.5, 0.85);
    this.waterPumpSprite.setDepth(pumpY + 2);

    this.pumpWaterStream = this.add.ellipse(pumpX + 12, pumpY + 2, 16, 7, 0x38bdf8, 0);
    this.pumpWaterStream.setDepth(pumpY + 1);
    this.tweens.add({
      targets: this.pumpWaterStream,
      scaleX: { from: 0.9, to: 1.35 },
      scaleY: { from: 0.9, to: 1.25 },
      duration: 650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.pumpStatusLabel = this.add.text(pumpX, pumpY - 30, '⏸️ PUMP IDLE', {
      fontSize: '9px',
      fontFamily: 'system-ui, sans-serif',
      fontStyle: 'bold',
      color: '#cbd5e1',
      backgroundColor: '#0f172ad9',
      padding: { x: 5, y: 2 },
    });
    this.pumpStatusLabel.setOrigin(0.5, 1);
    this.pumpStatusLabel.setDepth(1992);

    this.interactionSystem.registerInteractive(
      this.waterPumpSprite,
      {
        id: 'well',
        name: 'Solar Water Pump (pump_01)',
        icon: '🚰',
        category: 'core_lab',
        subject: 'Physics & Renewable Energy • 300 W Solar DC Pump',
        description:
          'Pumps groundwater for village homes & farm irrigation when the Solar Energy Lab generates at least 300 W.',
        hint: 'Click to visit Solar Lab or check pump power',
      },
      () => {
        eventBus.emit('zone:enter', { id: 'solar', name: 'Solar Energy Lab' });
      }
    );

    this.solarStatusBadge = this.add.text(22.5 * TILE_SIZE, 33.8 * TILE_SIZE, '⚡ SOLAR GRID ONLINE', {
      fontSize: '9px',
      fontFamily: 'system-ui, sans-serif',
      fontStyle: 'bold',
      color: '#fef08a',
      backgroundColor: '#065f46e6',
      padding: { x: 6, y: 2 },
    });
    this.solarStatusBadge.setOrigin(0.5, 1);
    this.solarStatusBadge.setDepth(2001);
    this.solarStatusBadge.setVisible(false);

    this.setVillageLightsPowered(false);
    this.setWaterPumpRunning(false);
  }

  private setVillageLightsPowered(powered: boolean): void {
    this.lightsPowered = powered;
    this.streetLamps.forEach(({ sprite, glow }) => {
      if (powered) {
        sprite.clearTint();
        glow.setAlpha(0.65);
      } else {
        sprite.setTint(0x94a3b8);
        glow.setAlpha(0);
      }
    });
  }

  private setWaterPumpRunning(running: boolean): void {
    if (!this.waterPumpSprite || !this.pumpStatusLabel) return;
    this.waterPumpSprite.setTexture(running ? 'prop_pump_running' : 'prop_pump_idle');
    this.pumpStatusLabel.setText(running ? '💧 PUMP RUNNING' : '⏸️ PUMP IDLE');
    this.pumpStatusLabel.setColor(running ? '#6ee7b7' : '#cbd5e1');
    this.pumpStatusLabel.setBackgroundColor(running ? '#064e3be6' : '#0f172ad9');
    this.pumpWaterStream?.setAlpha(running ? 0.72 : 0);
  }

  private applyWorldState(worldState: VillageWorldState): void {
    const isNight = Boolean(worldState.isNightMode);
    this.nightOverlay?.setAlpha(isNight ? 0.48 : 0);
    const lightsOn = worldState.entityStates.village_lights === 'powered';
    const pumpRunning = worldState.entityStates.pump_01 === 'running';
    this.setVillageLightsPowered(lightsOn);
    this.setWaterPumpRunning(pumpRunning);
    this.solarStatusBadge?.setVisible(Boolean(worldState.flags['solar.installed']));
    if (lightsOn && isNight) {
      this.streetLamps.forEach(({ glow }) => glow.setAlpha(0.82));
    }
  }

  private syncSimulationVisuals(state?: {
    buildings?: Array<{ id: string; name: string; type: string; tileX: number; tileY: number; removable?: boolean }>;
    conditions?: { scenario?: string };
  }): void {
    if (!state || !this.dynamicSimMarkers || !this.scenarioTintRect) return;

    // Gentle non-obtrusive scenario atmosphere tint
    const sc = state.conditions?.scenario || 'normal';
    if (sc === 'drought') {
      this.scenarioTintRect.setFillStyle(0xd97706, 0.08);
    } else if (sc === 'flood') {
      this.scenarioTintRect.setFillStyle(0x0284c7, 0.12);
    } else if (sc === 'power_shortage') {
      this.scenarioTintRect.setFillStyle(0x0f172a, 0.16);
    } else {
      this.scenarioTintRect.setFillStyle(0x000000, 0);
    }

    // Render student-placed simulation structures cleanly on map
    this.dynamicSimMarkers.removeAll(true);
    const added = (state.buildings || []).filter((b) => b.removable);
    added.forEach((b, idx) => {
      const col = idx % 5;
      const row = Math.floor(idx / 5);
      const wx = (b.tileX + col * 2.2) * TILE_SIZE;
      const wy = (b.tileY + row * 1.8) * TILE_SIZE;
      const icon =
        b.type === 'solar_array'
          ? '☀️'
          : b.type === 'rainwater_harvester'
            ? '🌧️'
            : b.type === 'drainage_channel'
              ? '〰️'
              : b.type === 'water_tank_upgrade'
                ? '🗼'
                : b.type === 'grain_storage'
                  ? '🏬'
                  : '🏡';
      const pill = this.add.text(wx, wy, `${icon} ${b.name}`, {
        fontSize: '10px',
        fontFamily: 'system-ui, sans-serif',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#352F2Ad9',
        padding: { x: 6, y: 3 },
      });
      pill.setOrigin(0.5, 0.5);
      this.dynamicSimMarkers?.add(pill);
    });
  }

  private syncStoryClueVisuals(story?: {
    clueTargets?: Array<{ id: string; icon: string; tileX: number; tileY: number; locationName: string }>;
    collectedClueIds?: string[];
  } | null): void {
    if (!this.storyClueMarkers) return;
    this.storyClueMarkers.removeAll(true);
    if (!story?.clueTargets) return;

    const collected = new Set(story.collectedClueIds || []);
    story.clueTargets.forEach((clue) => {
      const isDone = collected.has(clue.id);
      const wx = clue.tileX * TILE_SIZE;
      const wy = clue.tileY * TILE_SIZE;
      const badge = this.add.text(
        wx,
        wy,
        isDone ? `✓ ${clue.locationName}` : `🔍 Clue: ${clue.locationName}`,
        {
          fontSize: '11px',
          fontFamily: 'system-ui, sans-serif',
          fontStyle: 'bold',
          color: '#ffffff',
          backgroundColor: isDone ? '#48AF76e6' : '#FA9C4Df0',
          padding: { x: 7, y: 4 },
        }
      );
      badge.setOrigin(0.5, 0.5);
      badge.setInteractive({ useHandCursor: true });
      badge.on('pointerdown', () => {
        eventBus.emit('story:openClueInspect', clue);
      });
      if (!isDone) {
        this.tweens.add({
          targets: badge,
          y: wy - 5,
          duration: 900,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
      this.storyClueMarkers?.add(badge);
    });
  }

  private renderWaterGlints(): void {
    const glintTiles: Array<[number, number]> = [
      [47.5, 14.5],
      [50.2, 16.0],
      [48.5, 17.5],
      [48.0, 23.4],
      [50.5, 24.4],
    ];

    glintTiles.forEach(([tx, ty], i) => {
      const glint = this.add.image(tx * TILE_SIZE, ty * TILE_SIZE, 'prop_water_glint');
      glint.setDepth(2);
      glint.setAlpha(0.35);
      this.tweens.add({
        targets: glint,
        alpha: { from: 0.25, to: 0.78 },
        x: glint.x + 6,
        duration: 1900 + i * 260,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });
  }

  private renderEnvironmentProps(): void {
    this.streetLamps = [];
    VILLAGE_PROPS.forEach((prop, index) => {
      const wx = prop.tileX * TILE_SIZE;
      const wy = prop.tileY * TILE_SIZE;
      const sprite = this.add.image(wx, wy, prop.textureKey);
      sprite.setOrigin(0.5, 0.88);
      sprite.setDepth(wy + (prop.depthOffset ?? 0));

      if (prop.textureKey === 'prop_lamp') {
        const glow = this.add.circle(wx, wy - 36, 28, 0xfde047, 0);
        glow.setDepth(1910);
        this.tweens.add({
          targets: glow,
          scale: { from: 0.92, to: 1.16 },
          duration: 1300 + (index % 3) * 200,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
        this.streetLamps.push({ sprite, glow });
      }
    });
  }

  private renderBuildings(): void {
    VILLAGE_BUILDINGS.forEach((bldg) => {
      const wx = bldg.tileX * TILE_SIZE;
      const wy = bldg.tileY * TILE_SIZE;
      const sprite = this.add.image(wx, wy, bldg.textureKey);
      // Anchor near base so player walks naturally behind roofs and in front of doorways
      sprite.setOrigin(0.5, 0.92);
      sprite.setDepth(wy);

      // Register unified hover & click/tap interaction
      let onActivate: (() => void) | undefined;
      if (bldg.category === 'core_lab' && bldg.coreZoneId) {
        onActivate = () => {
          eventBus.emit('zone:enter', { id: bldg.coreZoneId, name: bldg.name });
        };
      } else if (bldg.category === 'learning_house' || bldg.category === 'civic_center') {
        const isCivic = bldg.category === 'civic_center';
        onActivate = () => {
          eventBus.emit(isCivic ? 'civic:enter' : 'house:enter', { id: bldg.id, name: bldg.name });
        };
        this.interactionSystem.registerLearningHouseProximity(bldg);

        // Compact floating village house/civic badge above roof
        const label = this.add.text(
          wx,
          wy - sprite.height * 0.92 - 4,
          `${bldg.icon} ${bldg.name}`,
          {
            fontSize: '10px',
            fontFamily: 'system-ui, sans-serif',
            fontStyle: 'bold',
            color: isCivic ? '#99f6e4' : '#e0f2fe',
            backgroundColor: isCivic ? '#042f2ee0' : '#0f172ad4',
            padding: { x: 6, y: 2 },
          }
        );
        label.setOrigin(0.5, 1);
        label.setDepth(1995);
      }

      this.interactionSystem.registerInteractive(
        sprite,
        {
          id: bldg.id,
          name: bldg.name,
          icon: bldg.icon,
          category: bldg.category,
          subject: bldg.subject,
          description: bldg.description,
          hint: bldg.interactionHint,
        },
        onActivate
      );
    });

    // Additive 7 Enterable 2.5D Isometric Facilities on unobstructed overworld plots
    EXTERIOR_FACILITY_BUILDINGS.forEach((fac) => {
      const wx = fac.tileX * TILE_SIZE;
      const wy = fac.tileY * TILE_SIZE;
      const sprite = this.add.image(wx, wy, fac.textureKey);
      sprite.setOrigin(0.5, 0.9);
      sprite.setDepth(wy);

      // Aligned solid collision footprint for upper building walls (keeps front doorway open!)
      const wallCollider = this.add.zone(wx, wy - 48, 136, 68);
      this.physics.add.existing(wallCollider, true);
      this.physics.add.collider(this.avatar, wallCollider);

      this.interactionSystem.registerFacilityProximity(fac);

      const label = this.add.text(
        wx,
        wy - sprite.height * 0.9 - 4,
        `${fac.icon} ${fac.name.en} (2.5D)`,
        {
          fontSize: '10px',
          fontFamily: 'system-ui, sans-serif',
          fontStyle: 'bold',
          color: '#fef08a',
          backgroundColor: '#1e293be8',
          padding: { x: 6, y: 2 },
        }
      );
      label.setOrigin(0.5, 1);
      label.setDepth(1996);

      this.interactionSystem.registerInteractive(
        sprite,
        {
          id: fac.id,
          name: fac.name.en,
          icon: fac.icon,
          category: 'interior_facility',
          subject: fac.subject,
          description: fac.description,
          hint: 'Walk to entrance or click to enter 2.5D Isometric World',
        },
        () => {
          eventBus.emit('facility:enter', { id: fac.id, name: fac.name.en });
        }
      );
    });
  }

  private renderTrees(): void {
    VILLAGE_TREES.forEach((tree, index) => {
      const info = TREE_INFO[tree.variety];
      const wx = tree.tileX * TILE_SIZE;
      const wy = tree.tileY * TILE_SIZE;
      const sprite = this.add.image(wx, wy, info.textureKey);
      sprite.setOrigin(0.5, 0.88);
      if (tree.scale) {
        sprite.setScale(tree.scale);
      }
      sprite.setDepth(wy);

      // Lightweight breeze sway on select foreground trees
      if (tree.sway) {
        this.tweens.add({
          targets: sprite,
          angle: { from: -0.9, to: 0.9 },
          duration: 2800 + (index % 5) * 350,
          delay: (index % 7) * 180,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }

      this.interactionSystem.registerInteractive(sprite, {
        id: tree.id,
        name: info.name,
        icon: info.icon,
        category: 'tree',
        subject: `Botany • ${info.scientificName}`,
        description: info.fact,
        hint: info.ecologicalRole,
      });
    });
  }

  private spawnVillageExpressTrain(): void {
    const trackY = 49.45 * TILE_SIZE;
    const train = this.add.image(6 * TILE_SIZE, trackY, 'prop_train');
    train.setOrigin(0.5, 0.78);
    train.setDepth(trackY + 12);
    this.trainSprite = train;

    this.interactionSystem.registerInteractive(
      train,
      {
        id: 'railway_station',
        name: 'Gaon Express Train',
        icon: '🚄',
        category: 'vehicle',
        subject: 'Physics & Motion • Speed = Distance ÷ Time',
        description:
          'Trains cover long distances at steady average speeds on low-friction steel rails. Click to open the Railway Station Speed-Distance-Time Lab!',
        hint: 'Click to open Village Railway Station Lab',
      },
      () => {
        eventBus.emit('civic:enter', { id: 'railway_station', name: 'Village Railway Station' });
      }
    );
  }

  private updateExpressTrain(deltaMs: number): void {
    if (!this.trainSprite) return;
    if (this.trainWaitMs > 0) {
      this.trainWaitMs -= deltaMs;
      return;
    }

    const dt = Math.min(deltaMs / 1000, 0.05);
    const stationX = 50.5 * TILE_SIZE;
    const prevX = this.trainSprite.x;
    this.trainSprite.x += this.trainSpeed * dt;

    // Brief realistic stop at Village Railway Station platform!
    if (prevX < stationX && this.trainSprite.x >= stationX) {
      this.trainSprite.x = stationX;
      this.trainWaitMs = 3800;
      return;
    }

    const mapW = this.map.widthInPixels || 2048;
    if (this.trainSprite.x > mapW + 180) {
      this.trainSprite.x = -180;
    }
  }

  private collectNearbyContextTags(): string[] {
    const tags: string[] = [];
    const ax = this.avatar.x;
    const ay = this.avatar.y;

    for (const b of VILLAGE_BUILDINGS) {
      const dist = Phaser.Math.Distance.Between(ax, ay, b.tileX * TILE_SIZE, b.tileY * TILE_SIZE);
      if (dist < 260) {
        tags.push(b.id);
      }
    }

    // Pond proximity (east village)
    if (ax > 43 * TILE_SIZE && ay > 11 * TILE_SIZE && ay < 28 * TILE_SIZE) {
      tags.push('pond');
    }

    // Nearby vehicle
    if (this.vehicleSystem) {
      for (const vp of this.vehicleSystem.getVehiclePositions()) {
        if (Phaser.Math.Distance.Between(ax, ay, vp.x, vp.y) < 190) {
          tags.push('vehicle');
          break;
        }
      }
    }

    // Nearby tree
    for (const t of VILLAGE_TREES) {
      if (Phaser.Math.Distance.Between(ax, ay, t.tileX * TILE_SIZE, t.tileY * TILE_SIZE) < 130) {
        tags.push('tree');
        break;
      }
    }

    return tags;
  }

  update(_time: number, delta: number): void {
    // Keep ambient vehicles & village express train moving smoothly when not paused
    if (!this.isPausedForLab && !this.isPausedForTransition) {
      this.vehicleSystem?.update(delta);
      this.updateExpressTrain(delta);
    }

    if (this.isPausedForLab || this.isPausedForTransition || !this.avatar || !this.inputSystem) {
      return;
    }

    const { dx, dy } = this.inputSystem.getMovementVector();
    this.avatar.updateMovement(dx, dy);

    // Update core lab zone & new learning house proximity overlaps
    if (this.zoneSystem) {
      this.zoneSystem.update();
    }

    const hasActiveCoreZone = Boolean(this.zoneSystem?.getActiveZone());
    if (this.interactionSystem) {
      this.interactionSystem.update(hasActiveCoreZone);
    }

    // Check interaction trigger (E key, Space, or mobile Enter button)
    if (this.inputSystem.isInteractJustPressed()) {
      if (hasActiveCoreZone) {
        this.zoneSystem.triggerActiveZoneInteraction();
      } else {
        this.interactionSystem?.triggerActiveLearningHouse();
      }
    }

    // Trigger occasional contextual educational fact bubbles while exploring
    if (this.factSystem) {
      const fact = this.factSystem.update(
        delta,
        this.avatar.x,
        this.avatar.y,
        this.collectNearbyContextTags(),
        this.isPausedForLab
      );
      if (fact) {
        eventBus.emit('fact:show', fact);
      }
    }
  }

  public getAvatar(): Avatar {
    return this.avatar;
  }

  public getInputSystem(): InputSystem {
    return this.inputSystem;
  }

  public getZoneSystem(): ZoneSystem {
    return this.zoneSystem;
  }

  public getNpcSystem(): NpcSystem {
    return this.npcSystem;
  }

  public setInteriorTransitionPaused(paused: boolean): void {
    this.isPausedForTransition = paused;
    if (paused && this.avatar) {
      this.avatar.updateMovement(0, 0);
    }
  }

  public getMap(): Phaser.Tilemaps.Tilemap {
    return this.map;
  }

  public areLightsPowered(): boolean {
    return this.lightsPowered;
  }
}
