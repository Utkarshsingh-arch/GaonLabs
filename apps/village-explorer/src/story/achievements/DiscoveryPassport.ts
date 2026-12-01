import { PassportStampDef, PersistedStoryEngineState } from '../StoryState';
import { TREE_INFO } from '../../game/data/villageEntities';

export const PASSPORT_STAMPS: PassportStampDef[] = [
  {
    id: 'passport_mechanics',
    icon: '⚙️',
    title: {
      en: 'Master of Mechanics',
      hi: 'यांत्रिकी के उस्ताद',
      kn: 'ಯಂತ್ರಶಾಸ್ತ್ರದ ಪರಿಣಿತ',
    },
    description: {
      en: 'Complete the Community Well Lab & explore pulley forces.',
      hi: 'सामुदायिक कुआँ लैब और घिरनी के यांत्रिक लाभ को पूरा करें।',
      kn: 'ಸಮುದಾಯ ಬಾವಿ ಲ್ಯಾಬ್ ಮತ್ತು ಕಪ್ಪಿ ಬಲವನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ.',
    },
    concept: 'Simple Machines & Pulley Mechanical Advantage',
    location: 'Community Well Lab',
    ncertRef: 'NCERT Class 8 Science Ch. 5',
    bonusXp: 40,
  },
  {
    id: 'passport_energy',
    icon: '⚡',
    title: {
      en: 'Energy Explorer',
      hi: 'ऊर्जा अन्वेषक',
      kn: 'ಶಕ್ತಿ ಅನ್ವೇಷಕ',
    },
    description: {
      en: 'Complete the Solar Energy Lab & investigate clean PV conversion.',
      hi: 'सौर ऊर्जा लैब को पूरा करके नवीकरणीय बिजली समझें।',
      kn: 'ಸೌರಶಕ್ತಿ ಲ್ಯಾಬ್ ಅನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ.',
    },
    concept: 'Solar Photovoltaic Energy & Electric Power (P = VI)',
    location: 'Solar Energy Lab',
    ncertRef: 'NCERT Class 10 Science Ch. 11',
    bonusXp: 40,
  },
  {
    id: 'passport_nature',
    icon: '🌳',
    title: {
      en: 'Nature Detective',
      hi: 'प्रकृति जासूस',
      kn: 'ಪ್ರಕೃತಿ ಪತ್ತೇದಾರಿ',
    },
    description: {
      en: 'Discover all 6 native village tree varieties across GaonLabs.',
      hi: 'गाँव की सभी 6 देसी वृक्ष प्रजातियों की खोज करें।',
      kn: 'ಗ್ರಾಮದ ಎಲ್ಲಾ 6 ಸ್ಥಳೀಯ ಮರದ ಪ್ರಭೇದಗಳನ್ನು ಅನ್ವೇಷಿಸಿ.',
    },
    concept: 'Plant Diversity, Habitats & Topsoil Protection',
    location: 'Village Orchards & Woods',
    ncertRef: 'NCERT Class 6 Curiosity Ch. 2',
    bonusXp: 50,
  },
  {
    id: 'passport_math',
    icon: '📐',
    title: {
      en: 'Math Champion',
      hi: 'गणित चैंपियन',
      kn: 'ಗಣಿತ ಚಾಂಪಿಯನ್',
    },
    description: {
      en: 'Explore Mathematics Learning House, Market Math, or Railway Speed challenges.',
      hi: 'गणित कक्ष, बाज़ार या रेलवे समय-गति चुनौतियाँ हल करें।',
      kn: 'ಗಣಿತ, ಮಾರುಕಟ್ಟೆ ಅಥವಾ ರೈಲ್ವೆ ಲೆಕ್ಕಾಚಾರ ಪೂರ್ಣಗೊಳಿಸಿ.',
    },
    concept: 'Area, Profit/Loss, & Speed-Distance-Time',
    location: 'Math House / Marketplace / Station',
    ncertRef: 'NCERT Mathematics Classes 6–8',
    bonusXp: 40,
  },
  {
    id: 'passport_scientist',
    icon: '🔬',
    title: {
      en: 'Village Scientist',
      hi: 'गाँव वैज्ञानिक',
      kn: 'ಗ್ರಾಮ ವಿಜ್ಞಾನಿ',
    },
    description: {
      en: 'Complete all 6 Core Living Laboratories across the village.',
      hi: 'गाँव की सभी 6 मुख्य विज्ञान प्रयोगशालाएँ पूरी करें।',
      kn: 'ಗ್ರಾಮದ ಎಲ್ಲಾ 6 ಕೋರ್ ವಿಜ್ಞಾನ ಲ್ಯಾಬ್‌ಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ.',
    },
    concept: 'Integrated Applied Physics, Chemistry & Biology',
    location: 'All 6 Core Living Labs',
    ncertRef: 'NCERT Integrated Science 6–10',
    bonusXp: 80,
  },
  {
    id: 'passport_community',
    icon: '🏥',
    title: {
      en: 'Community Helper',
      hi: 'सामुदायिक सहायक',
      kn: 'ಸಮುದಾಯ ಸಹಾಯಕ',
    },
    description: {
      en: 'Visit & complete activities in all 4 Civic Centres (Hospital, Station, Market, Bank).',
      hi: 'सभी 4 नागरिक केंद्रों (अस्पताल, स्टेशन, बाज़ार, बैंक) में सहायता करें।',
      kn: 'ಎಲ್ಲಾ 4 ನಾಗರಿಕ ಕೇಂದ್ರಗಳನ್ನು (ಆಸ್ಪತ್ರೆ, ನಿಲ್ದಾಣ, ಮಾರುಕಟ್ಟೆ, ಬ್ಯಾಂಕ್) ಪೂರ್ಣಗೊಳಿಸಿ.',
    },
    concept: 'Public Health, Financial Literacy & Civic STEM',
    location: 'Southern Civic Avenue',
    ncertRef: 'NCERT Economics & Science',
    bonusXp: 80,
  },
  {
    id: 'passport_water',
    icon: '💧',
    title: {
      en: 'Water Guardian',
      hi: 'जल संरक्षक',
      kn: 'ಜಲ ರಕ್ಷಕ',
    },
    description: {
      en: 'Resolve water mysteries or complete Well & Water Tank Labs.',
      hi: 'जल रहस्य सुलझाएँ और जल संरक्षण पूरा करें।',
      kn: 'ಜಲ ರಹಸ್ಯಗಳನ್ನು ಪರಿಹರಿಸಿ ಮತ್ತು ನೀರಿನ ಸಂರಕ್ಷಣೆ ಕಲಿಯಿರಿ.',
    },
    concept: 'Groundwater Recharge, Drip Efficiency & Hydrostatics',
    location: 'Well, Pond & Farm',
    ncertRef: 'NCERT Class 10 Geography Ch. 3',
    bonusXp: 50,
  },
  {
    id: 'passport_detective',
    icon: '🧭',
    title: {
      en: 'Scientific Detective',
      hi: 'वैज्ञानिक जासूस',
      kn: 'ವೈಜ್ಞಾನಿಕ ಪತ್ತೇದಾರಿ',
    },
    description: {
      en: 'Solve 2 or more village stories by collecting clues & making evidence-based decisions.',
      hi: 'सुराग इकट्ठा करके 2 या अधिक गाँव रहस्य सुलझाएँ।',
      kn: 'ಸುಳಿವುಗಳನ್ನು ಸಂಗ್ರಹಿಸಿ 2 ಅಥವಾ ಹೆಚ್ಚಿನ ಗ್ರಾಮ ರಹಸ್ಯಗಳನ್ನು ಬಗೆಹರಿಸಿ.',
    },
    concept: 'Scientific Method: Observation -> Hypothesis -> Conclusion',
    location: 'Across GaonLabs Village',
    ncertRef: 'Scientific Inquiry Practice',
    bonusXp: 60,
  },
];

export const DiscoveryPassportEngine = {
  evaluateStamps(params: {
    storyState: PersistedStoryEngineState;
    completedLabIds: Set<string>;
  }): { unlockedStampIds: string[]; newlyUnlocked: PassportStampDef[]; xpToAward: number } {
    const { storyState, completedLabIds } = params;
    const prevUnlocked = new Set(storyState.unlockedStampIds);
    const awardedXpSet = new Set(storyState.awardedStampXpIds);
    const locSet = new Set(storyState.discoveredLocations);
    const treeSet = new Set(storyState.discoveredTreeVarieties);
    const civicSet = new Set(storyState.completedCivicIds);
    const allTreesCount = Object.keys(TREE_INFO).length; // 6

    const qualifies: Record<string, boolean> = {
      passport_mechanics: completedLabIds.has('well'),
      passport_energy: completedLabIds.has('solar'),
      passport_nature: treeSet.size >= allTreesCount,
      passport_math:
        locSet.has('math_house') ||
        locSet.has('math_market') ||
        civicSet.has('village_marketplace') ||
        civicSet.has('railway_station') ||
        civicSet.has('cooperative_bank'),
      passport_scientist: ['house', 'well', 'farm', 'tank', 'solar', 'soil'].every((z) =>
        completedLabIds.has(z)
      ),
      passport_community: [
        'village_hospital',
        'railway_station',
        'village_marketplace',
        'cooperative_bank',
      ].every((c) => civicSet.has(c)),
      passport_water:
        storyState.completedStoryIds.includes('story_drying_farm') ||
        storyState.completedStoryIds.includes('drying_farm_canal_drip') ||
        (completedLabIds.has('well') && completedLabIds.has('tank')),
      passport_detective: storyState.completedStoryIds.length >= 2,
    };

    const nextUnlocked = new Set(prevUnlocked);
    const newlyUnlocked: PassportStampDef[] = [];
    let xpToAward = 0;

    for (const stamp of PASSPORT_STAMPS) {
      if (qualifies[stamp.id]) {
        nextUnlocked.add(stamp.id);
        if (!prevUnlocked.has(stamp.id)) {
          newlyUnlocked.push(stamp);
        }
        // Strict deduplication: XP awarded at most once per stamp
        if (!awardedXpSet.has(stamp.id)) {
          xpToAward += stamp.bonusXp;
        }
      }
    }

    return {
      unlockedStampIds: Array.from(nextUnlocked),
      newlyUnlocked,
      xpToAward,
    };
  },
};
