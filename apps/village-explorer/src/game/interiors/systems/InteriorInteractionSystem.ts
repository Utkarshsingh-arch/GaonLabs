import Phaser from 'phaser';
import {
  GridPoint,
  InteractiveStationDefinition,
  InteriorDefinition,
} from '../core/InteriorDefinition';
import { gridDistance, gridToScreen } from '../core/IsometricCoordinates';
import { computeIsoDepth } from '../core/InteriorDepthSorter';
import { eventBus } from '../../eventBus';

interface RenderedStationMarker {
  station: InteractiveStationDefinition;
  ring: Phaser.GameObjects.Ellipse;
  badge: Phaser.GameObjects.Text;
}

/**
 * Handles station proximity prompts, highlight rings, completed checkmarks,
 * and Exit doorway proximity inside every isometric facility.
 */
export class InteriorInteractionSystem {
  private def: InteriorDefinition;
  private markers: RenderedStationMarker[] = [];
  private completedSet: Set<string>;
  private activeStation: InteractiveStationDefinition | null = null;
  private nearExit = false;
  private exitBadge?: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    def: InteriorDefinition,
    originX: number,
    originY: number,
    completedStationIds: string[]
  ) {
    this.def = def;
    this.completedSet = new Set(completedStationIds);

    def.stations.forEach((st) => {
      const pos = gridToScreen(st.gridX, st.gridY, originX, originY, def.tileWidth, def.tileHeight);
      const isDone = this.completedSet.has(st.id);

      const ring = scene.add.ellipse(
        pos.x,
        pos.y + 4,
        46,
        22,
        isDone ? 0x10b981 : 0xf59e0b,
        isDone ? 0.24 : 0.26
      );
      ring.setStrokeStyle(2, isDone ? 0x34d399 : 0xfbbf24, 0.9);
      ring.setDepth(computeIsoDepth(st.gridX, st.gridY, -10));
      ring.setInteractive({ useHandCursor: true });

      const badge = scene.add.text(
        pos.x,
        pos.y - 54,
        `${isDone ? '✅' : st.icon} ${st.name.en}`,
        {
          fontSize: '10px',
          fontFamily: 'system-ui, sans-serif',
          fontStyle: 'bold',
          color: isDone ? '#d1fae5' : '#fef3c7',
          backgroundColor: isDone ? '#064e3be6' : '#1e293be6',
          padding: { x: 6, y: 2 },
        }
      );
      badge.setOrigin(0.5, 1);
      badge.setDepth(computeIsoDepth(st.gridX, st.gridY, 60));
      badge.setInteractive({ useHandCursor: true });

      const triggerOpen = () => {
        eventBus.emit('interior:stationOpen', { facilityId: def.id, station: st });
      };

      ring.on('pointerdown', triggerOpen);
      badge.on('pointerdown', triggerOpen);

      this.markers.push({ station: st, ring, badge });
    });

    // Render doorway exit mat & label
    const exitPos = gridToScreen(
      def.exit.x,
      def.exit.y,
      originX,
      originY,
      def.tileWidth,
      def.tileHeight
    );
    const mat = scene.add.image(exitPos.x, exitPos.y + 4, 'iso_exit_mat');
    mat.setDepth(computeIsoDepth(def.exit.x, def.exit.y, -15));
    mat.setInteractive({ useHandCursor: true });
    mat.on('pointerdown', () => {
      eventBus.emit('interior:exitRequested', { facilityId: def.id });
    });

    this.exitBadge = scene.add.text(exitPos.x, exitPos.y - 16, '🚪 EXIT TO VILLAGE [E]', {
      fontSize: '10px',
      fontFamily: 'system-ui, sans-serif',
      fontStyle: 'bold',
      color: '#ecfdf5',
      backgroundColor: '#047857ee',
      padding: { x: 6, y: 2 },
    });
    this.exitBadge.setOrigin(0.5, 1);
    this.exitBadge.setDepth(computeIsoDepth(def.exit.x, def.exit.y, 60));
    this.exitBadge.setInteractive({ useHandCursor: true });
    this.exitBadge.on('pointerdown', () => {
      eventBus.emit('interior:exitRequested', { facilityId: def.id });
    });
  }

  public markStationCompleted(stationId: string): void {
    this.completedSet.add(stationId);
    const match = this.markers.find((m) => m.station.id === stationId);
    if (match) {
      match.ring.setFillStyle(0x10b981, 0.25);
      match.ring.setStrokeStyle(2, 0x34d399, 0.95);
      match.badge.setText(`✅ ${match.station.name.en}`);
      match.badge.setStyle({ color: '#d1fae5', backgroundColor: '#064e3be6' });
    }
  }

  public update(playerGrid: GridPoint): void {
    // Check Exit doorway proximity first
    const exitDist = gridDistance(playerGrid, this.def.exit);
    const nowNearExit = exitDist <= 1.25;
    if (nowNearExit && !this.nearExit) {
      this.nearExit = true;
      eventBus.emit('interior:exitHover', { facilityId: this.def.id });
    } else if (!nowNearExit && this.nearExit) {
      this.nearExit = false;
      eventBus.emit('interior:exitLeave', { facilityId: this.def.id });
    }

    // Check closest station within interact radius
    let nearest: InteractiveStationDefinition | null = null;
    let bestDist = Infinity;

    for (const m of this.markers) {
      const dist = gridDistance(playerGrid, { x: m.station.gridX, y: m.station.gridY });
      if (dist <= m.station.interactRadius && dist < bestDist) {
        bestDist = dist;
        nearest = m.station;
      }
      m.ring.setScale(dist <= m.station.interactRadius ? 1.16 : 1.0);
    }

    if (nearest !== this.activeStation) {
      this.activeStation = nearest;
      if (nearest) {
        eventBus.emit('interior:stationHover', { facilityId: this.def.id, station: nearest });
      } else {
        eventBus.emit('interior:stationLeave', { facilityId: this.def.id });
      }
    }
  }

  public triggerActiveInteraction(): boolean {
    if (this.activeStation) {
      eventBus.emit('interior:stationOpen', {
        facilityId: this.def.id,
        station: this.activeStation,
      });
      return true;
    }
    if (this.nearExit) {
      eventBus.emit('interior:exitRequested', { facilityId: this.def.id });
      return true;
    }
    return false;
  }

  public getActiveStation(): InteractiveStationDefinition | null {
    return this.activeStation;
  }
}
