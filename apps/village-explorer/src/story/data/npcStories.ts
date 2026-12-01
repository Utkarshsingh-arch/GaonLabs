import { VillageNpcDef } from '../../game/data/civicExpansionData';
import { Lang } from '../../learning/types';
import { NPCStoryMemory } from '../StoryState';

/**
 * Additive Story NPCs spawned cleanly alongside existing 12 VILLAGE_NPCS
 * without modifying VILLAGE_NPCS.length (preserving baseline test invariants).
 */
export const STORY_EXTRA_NPCS: VillageNpcDef[] = [
  {
    id: 'npc_farmer_ramu',
    spriteKey: 'npc_farmer',
    icon: '🧑‍🌾',
    name: { en: 'Farmer Ramu', hi: 'किसान रामू', kn: 'ರೈತ ರಾಮು' },
    role: { en: 'Lead Village Farmer', hi: 'गाँव के किसान', kn: 'ಗ್ರಾಮದ ರೈತ' },
    tileX: 34.4,
    tileY: 8.8,
    dialogues: {
      en: [
        'Welcome, {name}! My crops are drying even though the well still has water—can you help investigate?',
        'Hello {name}! Inspect my farmland and our village well to find out where the water is going.',
      ],
      hi: [
        'नमस्ते {name}! कुएँ में पानी होने के बावजूद मेरी फसलें सूख रही हैं—क्या आप जाँच करने में मदद करेंगे?',
        'हैलो {name}! खेत और कुएँ की जाँच करें ताकि पता चले कि पानी कहाँ जा रहा है।',
      ],
      kn: [
        'ನಮಸ್ಕಾರ {name}! ಬಾವಿಯಲ್ಲಿ ನೀರಿದ್ದರೂ ನನ್ನ ಬೆಳೆಗಳು ಒಣಗುತ್ತಿವೆ—ತನಿಖೆ ಮಾಡಲು ಸಹಾಯ ಮಾಡುವಿರಾ?',
        'ಹಲೋ {name}! ನೀರು ಎಲ್ಲಿ ವ್ಯರ್ಥವಾಗುತ್ತಿದೆ ಎಂದು ತಿಳಿಯಲು ಹೊಲ ಮತ್ತು ಬಾವಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
      ],
    },
    offerLabel: { en: 'Inspect Farm Lab', hi: 'खेत लैब देखें', kn: 'ಕೃಷಿ ಲ್ಯಾಬ್ ತೆರೆಯಿರಿ' },
    targetKind: 'core_lab',
    targetId: 'farm',
    curriculumEntityKey: 'farm',
    xpReward: 35,
  },
];

export function buildNpcMemoryGreeting(
  npcId: string,
  npcMemory: Record<string, NPCStoryMemory>,
  studentName: string,
  lang: Lang
): string | null {
  const mem = npcMemory[npcId];
  if (!mem || mem.completedStoryIds.length === 0) return null;

  const lastDecision = mem.previousDecisions[mem.previousDecisions.length - 1] || '';

  if (lang === 'hi') {
    return `${studentName}, पिछली बार मदद करने के लिए धन्यवाद (${lastDecision})! अब गाँव की व्यवस्था पहले से बेहतर चल रही है। क्या आप नया रहस्य देखना चाहेंगे?`;
  }
  if (lang === 'kn') {
    return `${studentName}, ಹಿಂದಿನ ಸಹಾಯಕ್ಕೆ ಧನ್ಯವಾದಗಳು (${lastDecision})! ಈಗ ಗ್ರಾಮದಲ್ಲಿ ವ್ಯವಸ್ಥೆ ಉತ್ತಮವಾಗಿದೆ. ಹೊಸ ಕಥೆಯನ್ನು ನೋಡಲು ಸಿದ್ಧರೇ?`;
  }
  return `Thank you for helping earlier, ${studentName}! (${lastDecision}) Things are working much better now—ready for the next village discovery?`;
}
