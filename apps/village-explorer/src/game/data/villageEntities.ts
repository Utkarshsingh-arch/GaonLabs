import { ZoneId } from '../../learning/types';

export type BuildingCategory = 'core_lab' | 'learning_house' | 'civic_center' | 'residential';

export interface BuildingPlacement {
  id: string;
  name: string;
  icon: string;
  category: BuildingCategory;
  subject: string;
  textureKey: string;
  /** World center X (in tiles) and ground contact Y (in tiles) */
  tileX: number;
  tileY: number;
  description: string;
  interactionHint?: string;
  /** Only for core_lab */
  coreZoneId?: ZoneId;
  /** Only for learning_house */
  learningModule?: {
    topics: string[];
    funFact: string;
    miniActivityPrompt: string;
    miniActivityAnswer: string;
    relatedCoreLabId?: ZoneId;
    statusLabel: string;
  };
}

export type TreeVariety = 'banyan' | 'neem' | 'mango' | 'coconut' | 'guava' | 'bush';

export interface TreeFactInfo {
  variety: TreeVariety;
  name: string;
  icon: string;
  textureKey: string;
  scientificName: string;
  fact: string;
  ecologicalRole: string;
}

export interface TreePlacement {
  id: string;
  variety: TreeVariety;
  tileX: number;
  tileY: number;
  scale?: number;
  sway?: boolean;
}

export type VehicleType = 'car' | 'motorcycle' | 'bicycle' | 'auto_rickshaw';

export interface VehicleFactInfo {
  type: VehicleType;
  name: string;
  icon: string;
  subject: string;
  fact: string;
  physicsConcept: string;
  textureH: string;
  textureV: string;
}

export interface VehiclePlacement {
  id: string;
  type: VehicleType;
  tileX: number;
  tileY: number;
  orientation?: 'h' | 'v';
  flipX?: boolean;
  /** Optional closed loop waypoints in tile coordinates for smooth ambient movement */
  waypoints?: Array<{ tileX: number; tileY: number }>;
  speed?: number;
}

export interface PropPlacement {
  textureKey: string;
  tileX: number;
  tileY: number;
  depthOffset?: number;
}

export interface ExplorationFact {
  id: string;
  category: 'Physics' | 'Biology' | 'Chemistry' | 'Mathematics' | 'Environment';
  icon: string;
  text: string;
  /** Optional nearby location/zone IDs where this fact is extra relevant */
  relatedAreas?: string[];
}

// =============================================================================
// 1. VILLAGE BUILDINGS (6 Core Labs + 7 New Learning Houses + 3 Cottages)
// =============================================================================

export const VILLAGE_BUILDINGS: BuildingPlacement[] = [
  // --- 6 EXISTING CORE LIVING LABS ---
  {
    id: 'house',
    coreZoneId: 'house',
    name: 'Village House Lab',
    icon: '🏠',
    category: 'core_lab',
    subject: 'Physics & Architecture',
    textureKey: 'bldg_house',
    tileX: 7.5,
    tileY: 8.1,
    description: 'Discover cool whitewashed roofs, natural ventilation convection, and rainwater harvesting.',
    interactionHint: 'Click or press E to start experiment',
  },
  {
    id: 'well',
    coreZoneId: 'well',
    name: 'Community Well Lab',
    icon: '🪣',
    category: 'core_lab',
    subject: 'Physics & Hydrology',
    textureKey: 'bldg_well',
    tileX: 23.5,
    tileY: 16.0,
    description: 'Explore pulleys, mechanical advantage, groundwater recharge, and water conservation.',
    interactionHint: 'Click or press E to start experiment',
  },
  {
    id: 'farm',
    coreZoneId: 'farm',
    name: 'Agricultural Farm Lab',
    icon: '🌾',
    category: 'core_lab',
    subject: 'Biology & Geometry',
    textureKey: 'bldg_farm',
    tileX: 37.8,
    tileY: 6.2,
    description: 'Experiment with crop spacing geometry, drip irrigation savings, and plant growth.',
    interactionHint: 'Click or press E to start experiment',
  },
  {
    id: 'tank',
    coreZoneId: 'tank',
    name: 'Overhead Water Tank Lab',
    icon: '💧',
    category: 'core_lab',
    subject: 'Fluid Mechanics',
    textureKey: 'bldg_tank',
    tileX: 7.0,
    tileY: 29.0,
    description: 'Learn how tank elevation creates hydrostatic water pressure (P = ρgh) for village taps.',
    interactionHint: 'Click or press E to start experiment',
  },
  {
    id: 'solar',
    coreZoneId: 'solar',
    name: 'Solar Energy Lab',
    icon: '☀️',
    category: 'core_lab',
    subject: 'Physics & Electricity',
    textureKey: 'bldg_solar',
    tileX: 22.5,
    tileY: 38.0,
    description: 'Test how sunlight angles and dust cleanliness affect photovoltaic electrical power.',
    interactionHint: 'Click or press E to start experiment',
  },
  {
    id: 'soil',
    coreZoneId: 'soil',
    name: 'Soil Chemistry Lab',
    icon: '🧪',
    category: 'core_lab',
    subject: 'Chemistry & Agronomy',
    textureKey: 'bldg_soil',
    tileX: 36.5,
    tileY: 28.1,
    description: 'Test soil pH acidity and balance farmland nutrients using agricultural lime and gypsum.',
    interactionHint: 'Click or press E to start experiment',
  },

  // --- 7 NEW INTERACTIVE EDUCATIONAL LEARNING HOUSES ---
  {
    id: 'math_house',
    name: 'Mathematics Learning House',
    icon: '📐',
    category: 'learning_house',
    subject: 'Mathematics',
    textureKey: 'bldg_math_house',
    tileX: 17.5,
    tileY: 8.1,
    description: 'Explore geometry experiments, area and perimeter challenges, and rural land measurement.',
    interactionHint: 'Click or press E to open learning module',
    learningModule: {
      topics: [
        'Geometry of village roofs, triangles & symmetry',
        'Area & perimeter of rectangular and irregular farm plots',
        'Standard vs. local measurement units (metres, acres, litres)',
      ],
      funFact: 'A 10 m × 10 m square garden and a 20 m × 5 m rectangular garden have the exact same area (100 m²), yet the rectangle needs 10 metres more fencing!',
      miniActivityPrompt: 'Quick Challenge: If a farmer fences a square vegetable plot of side 12 m, how many metres of fencing wire are needed?',
      miniActivityAnswer: '48 metres (Perimeter of a square = 4 × side = 4 × 12 m = 48 m).',
      relatedCoreLabId: 'farm',
      statusLabel: 'Interactive Module Preview — Full Lab Coming Soon',
    },
  },
  {
    id: 'physics_house',
    name: 'Physics Learning House',
    icon: '⚡',
    category: 'learning_house',
    subject: 'Physics',
    textureKey: 'bldg_physics_house',
    tileX: 17.5,
    tileY: 28.1,
    description: 'Investigate electricity circuits, force and motion, friction, and simple machines.',
    interactionHint: 'Click or press E to open learning module',
    learningModule: {
      topics: [
        'Series vs. parallel electrical circuits & conductors',
        'Force, friction, inertia & inclined planes',
        'Simple machines: levers, pulleys & wheel-and-axle',
      ],
      funFact: 'Pushing a heavy grain sack up a gentle ramp requires less force than lifting it straight up, because the ramp spreads the same work over a longer distance.',
      miniActivityPrompt: 'Quick Challenge: Why do bicycle chains and bullock cart axles use oil or grease?',
      miniActivityAnswer: 'Lubricants reduce sliding friction between metal parts, preventing heat waste and wear.',
      relatedCoreLabId: 'well',
      statusLabel: 'Interactive Module Preview — Full Lab Coming Soon',
    },
  },
  {
    id: 'biology_house',
    name: 'Biology Learning House',
    icon: '🌿',
    category: 'learning_house',
    subject: 'Biology',
    textureKey: 'bldg_biology_house',
    tileX: 31.5,
    tileY: 8.1,
    description: 'Study plant biology, photosynthesis, human anatomy, and village food-web ecosystems.',
    interactionHint: 'Click or press E to open learning module',
    learningModule: {
      topics: [
        'Plant structure: roots, xylem water transport & photosynthesis',
        'Human organ systems: nutrition, respiration & circulation',
        'Village ecosystems: pollinators, decomposers & biodiversity',
      ],
      funFact: 'Earthworms act as natural farm ploughs—their tunnels let oxygen and rainwater reach deep plant roots while enriching soil with humus.',
      miniActivityPrompt: 'Quick Challenge: Through which tiny pores on the underside of leaves do plants take in carbon dioxide?',
      miniActivityAnswer: 'Stomata — microscopic pores guarded by two kidney-shaped guard cells.',
      relatedCoreLabId: 'farm',
      statusLabel: 'Interactive Module Preview — Full Lab Coming Soon',
    },
  },
  {
    id: 'chemistry_house',
    name: 'Chemistry Learning House',
    icon: '⚗️',
    category: 'learning_house',
    subject: 'Chemistry',
    textureKey: 'bldg_chemistry_house',
    tileX: 33.5,
    tileY: 38.1,
    description: 'Discover chemical reactions, acids and bases, elements, compounds, and mixtures.',
    interactionHint: 'Click or press E to open learning module',
    learningModule: {
      topics: [
        'Physical vs. chemical changes in everyday village cooking',
        'Elements, compounds, mixtures & water filtration',
        'Natural indicators (turmeric, hibiscus) for acids & bases',
      ],
      funFact: 'Turmeric turns bright reddish-brown when mixed with soap solution because soap is basic (alkaline), making turmeric a natural kitchen pH indicator!',
      miniActivityPrompt: 'Quick Challenge: Is turning milk into curd a physical change or a chemical change?',
      miniActivityAnswer: 'A chemical change — beneficial Lactobacillus bacteria convert lactose sugar into lactic acid, creating a new substance.',
      relatedCoreLabId: 'soil',
      statusLabel: 'Interactive Module Preview — Full Lab Coming Soon',
    },
  },
  {
    id: 'engineering_workshop',
    name: 'Engineering Workshop',
    icon: '🛠️',
    category: 'learning_house',
    subject: 'Engineering & Design',
    textureKey: 'bldg_engineering_workshop',
    tileX: 7.5,
    tileY: 18.1,
    description: 'Tackle simple machines, bridge trusses, gear ratios, and practical village construction.',
    interactionHint: 'Click or press E to open learning module',
    learningModule: {
      topics: [
        'Triangular trusses for strong rural footbridges and roofs',
        'Gear trains, mechanical advantage & torque transmission',
        'Low-cost sustainable village tool design',
      ],
      funFact: 'Triangles are the strongest structural shape in engineering because their angles cannot change without stretching or compressing a side!',
      miniActivityPrompt: 'Quick Challenge: Why do wooden roofs and steel bridges use diagonal triangular braces instead of only squares?',
      miniActivityAnswer: 'Squares can collapse sideways into parallelograms under load, whereas triangles lock the structure rigid.',
      relatedCoreLabId: 'tank',
      statusLabel: 'Interactive Module Preview — Full Lab Coming Soon',
    },
  },
  {
    id: 'weather_station',
    name: 'Weather Station',
    icon: '🌦️',
    category: 'learning_house',
    subject: 'Earth & Climate Science',
    textureKey: 'bldg_weather_station',
    tileX: 46.0,
    tileY: 37.1,
    description: 'Measure temperature, monsoon rainfall, wind speed, humidity, and local weather patterns.',
    interactionHint: 'Click or press E to open learning module',
    learningModule: {
      topics: [
        'Measuring rainfall in millimetres using a rain gauge',
        'Wind speed (anemometer) and air pressure changes',
        'Monsoon cycles & planning sowing dates for farmers',
      ],
      funFact: 'Just 1 millimetre of rainfall delivers 1 litre of fresh water on every single square metre of land!',
      miniActivityPrompt: 'Quick Challenge: Which instrument measures wind speed using spinning cups on a mast?',
      miniActivityAnswer: 'An anemometer — faster wind spins its cups more rotations per minute.',
      relatedCoreLabId: 'house',
      statusLabel: 'Interactive Module Preview — Full Lab Coming Soon',
    },
  },
  {
    id: 'math_market',
    name: 'Mathematics Market',
    icon: '🏪',
    category: 'learning_house',
    subject: 'Practical Arithmetic',
    textureKey: 'bldg_math_market',
    tileX: 36.0,
    tileY: 17.1,
    description: 'Practice money calculations, discounts, profit and loss, weights, and village bazaar math.',
    interactionHint: 'Click or press E to open learning module',
    learningModule: {
      topics: [
        'Cost price, selling price, profit & loss percentages',
        'Market discounts, unit rates (₹ per kg) & fair change',
        'Using balance scales with grams and kilograms',
      ],
      funFact: 'Comparing price per kilogram (unit rate) helps shoppers instantly spot whether a 500 g pack at ₹30 or a 1 kg pack at ₹55 is the better value.',
      miniActivityPrompt: 'Quick Challenge: A farmer buys seeds for ₹400 and sells the harvested vegetables for ₹520. What is the profit percentage?',
      miniActivityAnswer: '30% profit — Profit = ₹120; (120 / 400) × 100 = 30%.',
      relatedCoreLabId: 'solar',
      statusLabel: 'Interactive Module Preview — Full Lab Coming Soon',
    },
  },

  // --- 3 RESIDENTIAL VILLAGE COTTAGES (Lively populated village with hover facts) ---
  {
    id: 'cottage_west',
    name: 'Pottery & Crafts Cottage',
    icon: '🏺',
    category: 'residential',
    subject: 'Everyday Science',
    textureKey: 'bldg_cottage_a',
    tileX: 13.0,
    tileY: 38.0,
    description: 'Earthen clay pots (matkas) keep drinking water cool through evaporative cooling through tiny pores.',
  },
  {
    id: 'cottage_north',
    name: 'Weaver Family Home',
    icon: '🏡',
    category: 'residential',
    subject: 'Everyday Science',
    textureKey: 'bldg_cottage_b',
    tileX: 17.0,
    tileY: 17.0,
    description: 'Cotton yarn is spun from natural plant fibres; breathable woven fabrics help sweat evaporate in summer.',
  },
  {
    id: 'cottage_pond',
    name: 'Lakeside Farmer Cottage',
    icon: '🏡',
    category: 'residential',
    subject: 'Everyday Science',
    textureKey: 'bldg_cottage_a',
    tileX: 47.0,
    tileY: 30.0,
    description: 'Homes near water bodies enjoy cooler breezes because water heats up and cools down slower than land.',
  },

  // --- 4 NEW CIVIC STEM CENTRES (Southern Civic District) ---
  {
    id: 'village_hospital',
    name: 'Village Hospital & Health Centre',
    icon: '🏥',
    category: 'civic_center',
    subject: 'Biology & Health Science',
    textureKey: 'bldg_hospital',
    tileX: 7.5,
    tileY: 47.7,
    description:
      'Explore Human Anatomy (12 organs & systems), interactive health experiments, Science vs. Myth, and our safe, private "Growing Up & Understanding Your Body" room.',
    interactionHint: 'Click or press E to enter Village Hospital',
  },
  {
    id: 'cooperative_bank',
    name: 'Village Cooperative Bank',
    icon: '🏦',
    category: 'civic_center',
    subject: 'Financial Literacy & Mathematics',
    textureKey: 'bldg_cooperative_bank',
    tileX: 19.5,
    tileY: 47.7,
    description:
      'Practice savings, deposits & withdrawals, Simple & Compound Interest, ₹12,000 family budgeting, and cooperative banking missions.',
    interactionHint: 'Click or press E to enter Cooperative Bank',
  },
  {
    id: 'village_marketplace',
    name: 'Village Marketplace (5 Shops)',
    icon: '🛍️',
    category: 'civic_center',
    subject: 'Commercial Arithmetic',
    textureKey: 'bldg_village_market',
    tileX: 35.5,
    tileY: 47.7,
    description:
      'Run 5 village shops (Grocery, Vegetable, Fruit, Clothing, Hardware) and master Profit & Loss, Discounts, Unit Pricing, and Customer Billing.',
    interactionHint: 'Click or press E to enter Village Marketplace',
  },
  {
    id: 'railway_station',
    name: 'Village Railway Station',
    icon: '🚉',
    category: 'civic_center',
    subject: 'Physics & Mathematics (Motion)',
    textureKey: 'bldg_railway_station',
    tileX: 50.5,
    tileY: 47.7,
    description:
      'Experiment with Speed = Distance ÷ Time, train timetable challenges, ticket fare calculation, and live animated train motion simulations.',
    interactionHint: 'Click or press E to enter Railway Station',
  },
];

// =============================================================================
// 2. TREE VARIETIES & SCIENTIFIC / ECOLOGICAL FACTS
// =============================================================================

export const TREE_INFO: Record<TreeVariety, TreeFactInfo> = {
  banyan: {
    variety: 'banyan',
    name: 'Banyan Tree',
    icon: '🌳',
    textureKey: 'tree_banyan',
    scientificName: 'Ficus benghalensis',
    fact: 'The banyan tree spreads its branches and hanging aerial prop roots across a wide area, forming new supporting trunks.',
    ecologicalRole: 'Keystone shade tree that shelters birds, bats, and insects while cooling the village square.',
  },
  neem: {
    variety: 'neem',
    name: 'Neem Tree',
    icon: '🌿',
    textureKey: 'tree_neem',
    scientificName: 'Azadirachta indica',
    fact: 'Neem trees contain natural compounds like azadirachtin that have traditionally been used for eco-friendly pest control.',
    ecologicalRole: 'Purifies air, tolerates drought, and helps farmers protect crops without harsh synthetic pesticides.',
  },
  mango: {
    variety: 'mango',
    name: 'Mango Tree',
    icon: '🥭',
    textureKey: 'tree_mango',
    scientificName: 'Mangifera indica',
    fact: 'Mango trees produce vitamin-rich fruits and provide food, nectar, and shade shelter for many birds and pollinators.',
    ecologicalRole: 'Deep taproots hold topsoil firmly in place and reduce soil erosion during heavy monsoon rains.',
  },
  coconut: {
    variety: 'coconut',
    name: 'Coconut Palm',
    icon: '🌴',
    textureKey: 'tree_coconut',
    scientificName: 'Cocos nucifera',
    fact: 'Coconut palms are adapted to warm tropical climates with fibrous husks that protect seeds and even float on water.',
    ecologicalRole: 'Flexible trunks bend in strong winds without snapping; leaves, coir, and fruit support zero-waste village life.',
  },
  guava: {
    variety: 'guava',
    name: 'Guava Fruit Tree',
    icon: '🍐',
    textureKey: 'tree_guava',
    scientificName: 'Psidium guajava',
    fact: 'Guava trees bear fruits packed with Vitamin C and attract bees that pollinate nearby village vegetable gardens.',
    ecologicalRole: 'Supports orchard biodiversity and provides year-round foliage cover.',
  },
  bush: {
    variety: 'bush',
    name: 'Flowering Village Shrub',
    icon: '🌺',
    textureKey: 'tree_bush',
    scientificName: 'Native Pollinator Shrub',
    fact: 'Flowering bushes supply nectar to honeybees and butterflies, which help fertilize village farm crops.',
    ecologicalRole: 'Provides ground cover that traps moisture in the soil and prevents dust erosion.',
  },
};

// Naturally distributed trees across village perimeter, groves, roadsides, pond & gardens
// Carefully placed outside roads, bridges, ponds, and building entrances!
export const VILLAGE_TREES: TreePlacement[] = [
  // Grand Landmark Banyan near Central Village Plaza & Well
  { id: 'tree_banyan_plaza', variety: 'banyan', tileX: 23.8, tileY: 24.4, scale: 1.05, sway: true },
  { id: 'tree_banyan_nw', variety: 'banyan', tileX: 3.0, tileY: 11.5, scale: 1.0, sway: true },
  { id: 'tree_banyan_se', variety: 'banyan', tileX: 52.0, tileY: 35.5, scale: 1.0, sway: true },

  // Neem Trees lining avenues & community spaces
  { id: 'tree_neem_1', variety: 'neem', tileX: 13.5, tileY: 7.5, sway: true },
  { id: 'tree_neem_2', variety: 'neem', tileX: 24.5, tileY: 7.2, sway: true },
  { id: 'tree_neem_3', variety: 'neem', tileX: 31.0, tileY: 25.0, sway: true },
  { id: 'tree_neem_4', variety: 'neem', tileX: 14.0, tileY: 29.8, sway: true },
  { id: 'tree_neem_5', variety: 'neem', tileX: 39.5, tileY: 36.2, sway: true },
  { id: 'tree_neem_6', variety: 'neem', tileX: 3.2, tileY: 22.8, sway: true },

  // Mango Orchard Trees (West & South-West groves)
  { id: 'tree_mango_1', variety: 'mango', tileX: 3.4, tileY: 3.6, sway: true },
  { id: 'tree_mango_2', variety: 'mango', tileX: 11.8, tileY: 4.5, sway: true },
  { id: 'tree_mango_3', variety: 'mango', tileX: 5.5, tileY: 37.5, sway: true },
  { id: 'tree_mango_4', variety: 'mango', tileX: 8.8, tileY: 38.0, sway: true },
  { id: 'tree_mango_5', variety: 'mango', tileX: 21.5, tileY: 29.5, sway: true },
  { id: 'tree_mango_6', variety: 'mango', tileX: 51.8, tileY: 7.2, sway: true },

  // Coconut Palms near Pond, Stream & Farm Canal
  { id: 'tree_coconut_1', variety: 'coconut', tileX: 44.5, tileY: 13.5, sway: true },
  { id: 'tree_coconut_2', variety: 'coconut', tileX: 44.8, tileY: 17.8, sway: true },
  { id: 'tree_coconut_3', variety: 'coconut', tileX: 53.3, tileY: 16.0, sway: true },
  { id: 'tree_coconut_4', variety: 'coconut', tileX: 53.3, tileY: 24.5, sway: true },
  { id: 'tree_coconut_5', variety: 'coconut', tileX: 44.2, tileY: 24.2, sway: true },
  { id: 'tree_coconut_6', variety: 'coconut', tileX: 52.2, tileY: 11.0, sway: true },
  { id: 'tree_coconut_7', variety: 'coconut', tileX: 49.5, tileY: 37.2, sway: true },

  // Guava & Fruit Trees near Gardens & Cottages
  { id: 'tree_guava_1', variety: 'guava', tileX: 21.5, tileY: 6.2 },
  { id: 'tree_guava_2', variety: 'guava', tileX: 29.8, tileY: 15.0 },
  { id: 'tree_guava_3', variety: 'guava', tileX: 16.8, tileY: 37.5 },
  { id: 'tree_guava_4', variety: 'guava', tileX: 3.4, tileY: 30.5 },
  { id: 'tree_guava_5', variety: 'guava', tileX: 50.8, tileY: 29.5 },

  // Village Perimeter Woodland Framing (varied sizes, natural border)
  { id: 'tree_edge_n1', variety: 'neem', tileX: 2.5, tileY: 2.2, scale: 0.92 },
  { id: 'tree_edge_n2', variety: 'mango', tileX: 13.5, tileY: 2.3, scale: 0.9 },
  { id: 'tree_edge_n3', variety: 'neem', tileX: 23.0, tileY: 2.3, scale: 0.95 },
  { id: 'tree_edge_n4', variety: 'guava', tileX: 33.5, tileY: 2.2, scale: 0.9 },
  { id: 'tree_edge_n5', variety: 'neem', tileX: 53.2, tileY: 3.4, scale: 0.95 },
  { id: 'tree_edge_w1', variety: 'mango', tileX: 2.4, tileY: 16.5, scale: 0.92 },
  { id: 'tree_edge_w2', variety: 'neem', tileX: 2.5, tileY: 26.8, scale: 0.92 },
  { id: 'tree_edge_w3', variety: 'guava', tileX: 2.5, tileY: 35.8, scale: 0.9 },
  { id: 'tree_edge_s1', variety: 'neem', tileX: 18.2, tileY: 39.8, scale: 0.92 },
  { id: 'tree_edge_s2', variety: 'mango', tileX: 29.8, tileY: 39.8, scale: 0.92 },
  { id: 'tree_edge_s3', variety: 'guava', tileX: 41.5, tileY: 39.6, scale: 0.9 },

  // Flowering Bushes & Shrubs around paths & plazas
  { id: 'bush_1', variety: 'bush', tileX: 10.2, tileY: 8.4 },
  { id: 'bush_2', variety: 'bush', tileX: 20.4, tileY: 8.4 },
  { id: 'bush_3', variety: 'bush', tileX: 26.0, tileY: 17.2 },
  { id: 'bush_4', variety: 'bush', tileX: 30.4, tileY: 24.0 },
  { id: 'bush_5', variety: 'bush', tileX: 39.8, tileY: 18.5 },
  { id: 'bush_6', variety: 'bush', tileX: 10.2, tileY: 24.2 },
  { id: 'bush_7', variety: 'bush', tileX: 25.4, tileY: 36.8 },
  { id: 'bush_8', variety: 'bush', tileX: 43.2, tileY: 36.2 },
  { id: 'bush_9', variety: 'bush', tileX: 44.5, tileY: 22.5 },
];

// =============================================================================
// 3. VILLAGE VEHICLES & PHYSICS EDUCATIONAL FACTS
// =============================================================================

export const VEHICLE_INFO: Record<VehicleType, VehicleFactInfo> = {
  car: {
    type: 'car',
    name: 'Village Car',
    icon: '🚗',
    subject: 'Physics & Energy',
    fact: 'Cars convert chemical energy stored in fuel—or electrical energy stored in batteries—into kinetic energy of motion.',
    physicsConcept: 'Energy Conversion & Friction',
    textureH: 'veh_car_h',
    textureV: 'veh_car_v',
  },
  auto_rickshaw: {
    type: 'auto_rickshaw',
    name: 'Auto-Rickshaw',
    icon: '🛺',
    subject: 'Mechanics & Transport',
    fact: 'Three-wheeled auto-rickshaws are lightweight and agile for short village trips, using a compact engine to turn the rear axle.',
    physicsConcept: 'Centre of Gravity & Torque',
    textureH: 'veh_auto_h',
    textureV: 'veh_auto_v',
  },
  motorcycle: {
    type: 'motorcycle',
    name: 'Motorcycle',
    icon: '🏍️',
    subject: 'Physics & Motion',
    fact: 'Motorcycles use an engine or electric motor to produce rotational force (torque) that drives the rear wheel through a chain.',
    physicsConcept: 'Rotational Force & Balance',
    textureH: 'veh_moto_h',
    textureV: 'veh_moto_v',
  },
  bicycle: {
    type: 'bicycle',
    name: 'Village Bicycle',
    icon: '🚲',
    subject: 'Simple Machines',
    fact: 'A bicycle uses gears and chain sprockets to change the relationship between pedalling speed and wheel rotation.',
    physicsConcept: 'Gears, Levers & Mechanical Advantage',
    textureH: 'veh_bike_h',
    textureV: 'veh_bike_v',
  },
};

export const VILLAGE_VEHICLES: VehiclePlacement[] = [
  // Cruising Auto-Rickshaw along the inner scenic road loop (Northern -> East -> Southern -> West)!
  {
    id: 'veh_auto_cruiser',
    type: 'auto_rickshaw',
    tileX: 12.0,
    tileY: 10.0,
    speed: 48,
    waypoints: [
      { tileX: 12.0, tileY: 10.0 },
      { tileX: 41.8, tileY: 10.0 },
      { tileX: 41.8, tileY: 31.8 },
      { tileX: 12.0, tileY: 31.8 },
    ],
  },
  // Gently cruising Car along Main East-West Village Avenue (stays west of bridge & loops smoothly)
  {
    id: 'veh_car_cruiser',
    type: 'car',
    tileX: 6.0,
    tileY: 20.8,
    speed: 52,
    waypoints: [
      { tileX: 4.5, tileY: 20.8 },
      { tileX: 42.0, tileY: 20.8 },
      { tileX: 42.0, tileY: 31.6 },
      { tileX: 12.0, tileY: 31.6 },
      { tileX: 12.0, tileY: 20.8 },
    ],
  },
  // Parked Bicycle outside Mathematics Market
  {
    id: 'veh_bike_market',
    type: 'bicycle',
    tileX: 33.4,
    tileY: 18.8,
    orientation: 'h',
  },
  // Parked Bicycle near Village House Lab
  {
    id: 'veh_bike_house',
    type: 'bicycle',
    tileX: 10.1,
    tileY: 10.5,
    orientation: 'h',
    flipX: true,
  },
  // Parked Motorcycle outside Engineering Workshop
  {
    id: 'veh_moto_workshop',
    type: 'motorcycle',
    tileX: 9.8,
    tileY: 19.3,
    orientation: 'h',
  },
  // Parked Car near Central Plaza South
  {
    id: 'veh_car_plaza',
    type: 'car',
    tileX: 25.8,
    tileY: 23.0,
    orientation: 'h',
  },
];

// =============================================================================
// 4. ENVIRONMENTAL PROPS (Lamps, Benches, Signposts, Haystacks, Pots, Flowers)
// =============================================================================

export const VILLAGE_PROPS: PropPlacement[] = [
  // Solar Street Lamps along crossroads & squares
  { textureKey: 'prop_lamp', tileX: 25.0, tileY: 18.2 },
  { textureKey: 'prop_lamp', tileX: 30.6, tileY: 18.2 },
  { textureKey: 'prop_lamp', tileX: 25.0, tileY: 23.4 },
  { textureKey: 'prop_lamp', tileX: 30.6, tileY: 23.4 },
  { textureKey: 'prop_lamp', tileX: 13.3, tileY: 19.6 },
  { textureKey: 'prop_lamp', tileX: 40.5, tileY: 19.6 },
  { textureKey: 'prop_lamp', tileX: 26.4, tileY: 11.2 },
  { textureKey: 'prop_lamp', tileX: 26.4, tileY: 30.6 },
  { textureKey: 'prop_lamp', tileX: 45.8, tileY: 19.8 },

  // Wooden Benches in Plaza, Park & Pond overlook
  { textureKey: 'prop_bench', tileX: 25.8, tileY: 19.0 },
  { textureKey: 'prop_bench', tileX: 29.8, tileY: 19.0 },
  { textureKey: 'prop_bench', tileX: 45.0, tileY: 16.0 },
  { textureKey: 'prop_bench', tileX: 21.8, tileY: 16.6 },
  { textureKey: 'prop_bench', tileX: 38.8, tileY: 18.8 },

  // Directional Wooden Signposts at major intersections
  { textureKey: 'prop_signpost', tileX: 29.8, tileY: 22.8 },
  { textureKey: 'prop_signpost', tileX: 13.4, tileY: 11.2 },
  { textureKey: 'prop_signpost', tileX: 40.4, tileY: 11.2 },
  { textureKey: 'prop_signpost', tileX: 29.4, tileY: 30.6 },

  // Golden Haystacks near Agricultural Farm
  { textureKey: 'prop_haystack', tileX: 35.6, tileY: 7.4 },
  { textureKey: 'prop_haystack', tileX: 49.4, tileY: 9.0 },

  // Earthen Terracotta Pots near Well, House & Cottages
  { textureKey: 'prop_pots', tileX: 25.0, tileY: 15.8 },
  { textureKey: 'prop_pots', tileX: 5.2, tileY: 8.2 },
  { textureKey: 'prop_pots', tileX: 11.6, tileY: 38.1 },

  // Decorative Stones & Flowers around Pond and Meadows
  { textureKey: 'prop_stones', tileX: 45.4, tileY: 14.4 },
  { textureKey: 'prop_stones', tileX: 45.6, tileY: 25.0 },
  { textureKey: 'prop_stones', tileX: 4.5, tileY: 28.5 },
  { textureKey: 'prop_flowers', tileX: 19.8, tileY: 27.6 },
  { textureKey: 'prop_flowers', tileX: 30.2, tileY: 7.8 },
  { textureKey: 'prop_flowers', tileX: 23.2, tileY: 23.0 },
  { textureKey: 'prop_flowers', tileX: 46.2, tileY: 31.8 },
];

// =============================================================================
// 5. RANDOM CONTEXTUAL EDUCATIONAL FACTS WHILE EXPLORING
// =============================================================================

export const EXPLORATION_FACTS: ExplorationFact[] = [
  {
    id: 'fact_roots_water',
    category: 'Biology',
    icon: '🌱',
    text: 'Did you know? Plants absorb water and dissolved minerals from soil through tiny root hairs.',
    relatedAreas: ['farm', 'biology_house', 'tree'],
  },
  {
    id: 'fact_solar_pv',
    category: 'Physics',
    icon: '☀️',
    text: 'Did you know? Solar panels convert sunlight directly into electrical energy using silicon cells.',
    relatedAreas: ['solar', 'physics_house'],
  },
  {
    id: 'fact_gravity_water',
    category: 'Physics',
    icon: '💧',
    text: 'Did you know? Water flows naturally from higher elevations to lower elevations because of gravity.',
    relatedAreas: ['tank', 'well', 'pond'],
  },
  {
    id: 'fact_soil_composition',
    category: 'Chemistry',
    icon: '🧪',
    text: 'Did you know? Healthy village soil is a mix of minerals, organic humus, water, air, and helpful microbes.',
    relatedAreas: ['soil', 'farm', 'chemistry_house'],
  },
  {
    id: 'fact_trees_erosion',
    category: 'Environment',
    icon: '🌳',
    text: 'Did you know? Tree roots bind soil tightly together and help reduce soil erosion during heavy rains.',
    relatedAreas: ['tree', 'farm', 'biology_house'],
  },
  {
    id: 'fact_bike_gears',
    category: 'Physics',
    icon: '🚲',
    text: 'Did you know? A bicycle uses gears and chains to make pedalling easier uphill or faster on flat roads.',
    relatedAreas: ['vehicle', 'physics_house', 'engineering_workshop'],
  },
  {
    id: 'fact_white_roof',
    category: 'Physics',
    icon: '🏠',
    text: 'Did you know? Whitewashed village roofs reflect more sunlight than dark roofs, keeping homes cooler.',
    relatedAreas: ['house', 'weather_station'],
  },
  {
    id: 'fact_pulley_ma',
    category: 'Physics',
    icon: '🪣',
    text: 'Did you know? A fixed pulley on a well makes lifting water easier by letting you pull downward with gravity.',
    relatedAreas: ['well', 'engineering_workshop'],
  },
  {
    id: 'fact_drip_irrigation',
    category: 'Mathematics',
    icon: '🌾',
    text: 'Did you know? Drip irrigation delivers water drop by drop to roots, saving up to 50% water over flood irrigation!',
    relatedAreas: ['farm', 'math_house'],
  },
  {
    id: 'fact_turmeric_indicator',
    category: 'Chemistry',
    icon: '⚗️',
    text: 'Did you know? Turmeric acts as a natural acid-base indicator—it turns reddish-brown in soapy alkaline water!',
    relatedAreas: ['chemistry_house', 'soil'],
  },
  {
    id: 'fact_triangle_strength',
    category: 'Mathematics',
    icon: '📐',
    text: 'Did you know? Triangles are used in bridges and house roofs because a triangle cannot bend out of shape.',
    relatedAreas: ['math_house', 'engineering_workshop'],
  },
  {
    id: 'fact_rain_mm',
    category: 'Mathematics',
    icon: '🌦️',
    text: 'Did you know? 1 mm of rain falling on 1 square metre of roof equals exactly 1 litre of rainwater!',
    relatedAreas: ['weather_station', 'house', 'math_house'],
  },
  {
    id: 'fact_unit_rate',
    category: 'Mathematics',
    icon: '🏪',
    text: 'Did you know? Calculating the price per kilogram helps shoppers compare deals fairly at a village market.',
    relatedAreas: ['math_market', 'math_house'],
  },
  {
    id: 'fact_neem_pest',
    category: 'Biology',
    icon: '🌿',
    text: 'Did you know? Neem leaves contain natural bio-pesticides that protect stored grains safely.',
    relatedAreas: ['tree', 'biology_house', 'farm'],
  },
  {
    id: 'fact_evaporative_cooling',
    category: 'Chemistry',
    icon: '🏺',
    text: 'Did you know? Water in clay pots cools naturally because evaporation absorbs heat energy from the water inside.',
    relatedAreas: ['cottage_west', 'chemistry_house', 'house'],
  },
  {
    id: 'fact_pond_breeze',
    category: 'Environment',
    icon: '🌊',
    text: 'Did you know? Village ponds cool the air around them and help recharge underground water tables.',
    relatedAreas: ['pond', 'well', 'weather_station'],
  },
];
