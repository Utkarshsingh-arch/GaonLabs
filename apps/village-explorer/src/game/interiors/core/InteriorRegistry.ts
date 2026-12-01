import {
  ExteriorFacilityBuilding,
  InteriorDefinition,
  InteriorFacilityId,
} from '../core/InteriorDefinition';

/**
 * Physical exterior building placements on the 64x52 overworld village map.
 * Verified zero obstacle collision on village.json without altering any existing building,
 * road, railway track, or test invariant.
 */
export const EXTERIOR_FACILITY_BUILDINGS: ExteriorFacilityBuilding[] = [
  {
    id: 'rice_mill',
    name: { en: 'Rice Mill Factory', hi: 'चावल मिल कारखाना', kn: 'ಅಕ್ಕಿ ಗಿರಣಿ ಕಾರ್ಖಾನೆ' },
    icon: '🌾🏭',
    subject: 'Mathematics, Physics & Economics',
    textureKey: 'bldg_fac_rice_mill',
    tileX: 57.5,
    tileY: 11.5,
    description:
      'Enter the 2.5D isometric rice mill to weigh paddy, clean impurities, run dehusking rollers, and calculate recovery % & packaging yield.',
  },
  {
    id: 'water_treatment',
    name: { en: 'Water Treatment Plant', hi: 'जल शोधन संयंत्र', kn: 'ನೀರು ಶುದ್ಧೀಕರಣ ಘಟಕ' },
    icon: '💧🏭',
    subject: 'Chemistry, Physics & Environment',
    textureKey: 'bldg_fac_water_treatment',
    tileX: 57.5,
    tileY: 16.0,
    description:
      'Enter the isometric filtration plant to operate sedimentation clarifiers, layered sand filters, pH tests, and village storage tanks.',
  },
  {
    id: 'power_station',
    name: { en: 'Power Generation Station', hi: 'विद्युत उत्पादन केंद्र', kn: 'ವಿದ್ಯುತ್ ಉತ್ಪಾದನಾ ಕೇಂದ್ರ' },
    icon: '⚡🏭',
    subject: 'Physics, Energy & Mathematics',
    textureKey: 'bldg_fac_power_station',
    tileX: 57.5,
    tileY: 25.5,
    description:
      'Step inside the power plant to run turbines, alternators (P = V × I), solar inverters, and balance village grid demand.',
  },
  {
    id: 'agri_research',
    name: { en: 'Agricultural Research Centre', hi: 'कृषि अनुसंधान केंद्र', kn: 'ಕೃಷಿ ಸಂಶೋಧನಾ ಕೇಂದ್ರ' },
    icon: '🌱🔬',
    subject: 'Biology, Chemistry & Agronomy',
    textureKey: 'bldg_fac_agri_research',
    tileX: 57.5,
    tileY: 6.5,
    description:
      'Explore soil chemistry benches, germination trials, climate-controlled greenhouses, and side-by-side irrigation plots.',
  },
  {
    id: 'dairy_plant',
    name: { en: 'Dairy Processing Plant', hi: 'डेयरी प्रसंस्करण संयंत्र', kn: 'ಹಾಲು ಸಂಸ್ಕರಣಾ ಘಟಕ' },
    icon: '🥛🏭',
    subject: 'Biology, Heat Transfer & Math',
    textureKey: 'bldg_fac_dairy_plant',
    tileX: 57.5,
    tileY: 35.5,
    description:
      'Inspect lactometer milk testing, HTST pasteurization (72 °C / 15 s), rapid cooling vats, and chilled pouch packaging.',
  },
  {
    id: 'textile_factory',
    name: { en: 'Textile Factory', hi: 'कपड़ा मिल', kn: 'ಜವಳಿ ಕಾರ್ಖಾನೆ' },
    icon: '🧵🏭',
    subject: 'Geometry, Chemistry & Economics',
    textureKey: 'bldg_fac_textile_factory',
    tileX: 57.5,
    tileY: 45.0,
    description:
      'Walk the weaving floor to test natural fibres, loom tension, natural dyeing pH, and zero-waste cloth cutting math.',
  },
  {
    id: 'construction_site',
    name: { en: 'Construction & Engineering Site', hi: 'निर्माण एवं अभियांत्रिकी स्थल', kn: 'ನಿರ್ಮಾಣ ಮತ್ತು ಎಂಜಿನಿಯರಿಂಗ್ ಸ್ಥಳ' },
    icon: '🏗️⚙️',
    subject: 'Physics, Geometry & Materials',
    textureKey: 'bldg_fac_construction_site',
    tileX: 57.5,
    tileY: 30.5,
    description:
      'Explore cement mix ratios (1:2:4), crane pulley loads, material strength testing, and a truss bridge engineering model.',
  },
];

export const INTERIOR_REGISTRY: Map<InteriorFacilityId, InteriorDefinition> = new Map();

export function registerInteriorDefinition(def: InteriorDefinition): void {
  INTERIOR_REGISTRY.set(def.id, def);
}

export function getInteriorDefinition(id: InteriorFacilityId): InteriorDefinition | undefined {
  return INTERIOR_REGISTRY.get(id);
}

export function getAllInteriorDefinitions(): InteriorDefinition[] {
  return Array.from(INTERIOR_REGISTRY.values());
}
