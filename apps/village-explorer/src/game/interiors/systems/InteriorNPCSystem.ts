import Phaser from 'phaser';
import { InteriorDefinition, InteriorNPCDefinition } from '../core/InteriorDefinition';
import { gridToScreen } from '../core/IsometricCoordinates';
import { computeIsoDepth } from '../core/InteriorDepthSorter';
import { eventBus } from '../../eventBus';

/**
 * Spawns factory technicians, engineers, and scientists inside isometric interiors,
 * handles pointer interaction and depth sorting cleanly.
 */
export class InteriorNPCSystem {
  constructor(
    scene: Phaser.Scene,
    def: InteriorDefinition,
    originX: number,
    originY: number
  ) {
    def.npcs.forEach((npc: InteriorNPCDefinition) => {
      const pos = gridToScreen(npc.gridX, npc.gridY, originX, originY, def.tileWidth, def.tileHeight);
      const textureKey = scene.textures.exists(npc.spriteKey) ? npc.spriteKey : 'npc_engineer';
      const sprite = scene.add.image(pos.x, pos.y, textureKey);
      sprite.setOrigin(0.5, 0.88);
      sprite.setScale(1.06);
      sprite.setDepth(computeIsoDepth(npc.gridX, npc.gridY, 15));
      sprite.setInteractive({ useHandCursor: true });

      const tag = scene.add.text(pos.x, pos.y - 46, `${npc.icon} ${npc.name.en}`, {
        fontSize: '10px',
        fontFamily: 'system-ui, sans-serif',
        fontStyle: 'bold',
        color: '#fef3c7',
        backgroundColor: '#0f172ae0',
        padding: { x: 6, y: 2 },
      });
      tag.setOrigin(0.5, 1);
      tag.setDepth(computeIsoDepth(npc.gridX, npc.gridY, 45));

      sprite.on('pointerover', () => {
        sprite.setTint(0xfef08a);
        sprite.setScale(1.12);
      });
      sprite.on('pointerout', () => {
        sprite.clearTint();
        sprite.setScale(1.06);
      });
      sprite.on('pointerdown', () => {
        eventBus.emit('interior:npcTalk', { facilityId: def.id, npc });
      });
    });
  }
}
