import { VILLAGE_BUILDINGS } from '../game/data/villageEntities';
import { VILLAGE_NPCS } from '../game/data/civicExpansionData';
import { STORY_EXTRA_NPCS } from './data/npcStories';
import { getCombinedStoryCatalog } from './data/storyVariants';
import { StoryFamilyId, StoryTemplate } from './StoryState';

export class StoryRegistry {
  public static getAllTemplates(): StoryTemplate[] {
    return getCombinedStoryCatalog();
  }

  public static getTemplateById(storyId: string): StoryTemplate | undefined {
    return this.getAllTemplates().find((s) => s.id === storyId);
  }

  public static getTemplatesByFamily(family: StoryFamilyId): StoryTemplate[] {
    return this.getAllTemplates().filter((s) => s.family === family);
  }

  /**
   * Validates that required buildings & NPCs exist in the actual village data before selection.
   */
  public static isVariationWorldValid(template: StoryTemplate, variantIndex: number = 0): boolean {
    const variant = template.variations[variantIndex];
    if (!variant) return false;

    const validBuildingIds = new Set(VILLAGE_BUILDINGS.map((b) => b.id));
    const validNpcIds = new Set([
      ...VILLAGE_NPCS.map((n) => n.id),
      ...STORY_EXTRA_NPCS.map((n) => n.id),
    ]);

    if (!validNpcIds.has(variant.npcId)) return false;

    // Target lab/civic centre/learning house must exist on village map
    const labExists =
      validBuildingIds.has(variant.targetLabId) ||
      ['house', 'well', 'farm', 'tank', 'solar', 'soil'].includes(variant.targetLabId);

    return labExists;
  }
}
