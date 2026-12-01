import { Lang, ZoneId } from '../../../learning/types';

export type InteriorFacilityId =
  | 'rice_mill'
  | 'water_treatment'
  | 'power_station'
  | 'agri_research'
  | 'dairy_plant'
  | 'textile_factory'
  | 'construction_site';

export type InteriorTheme =
  | 'mill'
  | 'water'
  | 'power'
  | 'agri'
  | 'dairy'
  | 'textile'
  | 'construction';

export interface GridPoint {
  x: number;
  y: number;
}

export interface InteriorWall {
  id: string;
  gridX: number;
  gridY: number;
  orientation: 'ne' | 'nw'; // North-East or North-West isometric wall run
  length: number;
  hasWindow?: boolean;
  hasDoorArch?: boolean;
}

export interface InteriorCollider {
  id: string;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface InteriorObjectDefinition {
  id: string;
  textureKey: string;
  label: string;
  gridX: number;
  gridY: number;
  footprintW: number;
  footprintH: number;
  depthOffset?: number;
  animatedKind?: 'conveyor' | 'turbine' | 'bubbler' | 'pulse' | 'crane' | 'none';
  scale?: number;
}

export interface InteriorNPCDefinition {
  id: string;
  spriteKey: string;
  name: Record<Lang, string>;
  role: Record<Lang, string>;
  icon: string;
  gridX: number;
  gridY: number;
  greeting: Record<Lang, string>;
  tip: Record<Lang, string>;
}

export interface StationSliderParam {
  key: string;
  label: Record<Lang, string>;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

export interface StationPredictionSpec {
  prompt: Record<Lang, string>;
  options: Array<{
    id: string;
    label: Record<Lang, string>;
    isExpected: boolean;
  }>;
  explainFeedback: Record<Lang, string>;
}

export interface StationQuestionSpec {
  id: string;
  format: 'mcq' | 'numeric' | 'fill_blank' | 'open';
  concept: string;
  relatedZone: ZoneId;
  prompt: Record<Lang, string>;
  options?: Record<Lang, string[]>;
  correctIndex?: number;
  numericAnswer?: number;
  tolerance?: number;
  unit?: string;
  blankAnswers?: string[];
  keywords?: string[];
  hint: Record<Lang, string>;
  explanation: Record<Lang, string>;
}

export interface StationSimulationSpec {
  type:
    | 'rice_weighing'
    | 'rice_cleaning'
    | 'rice_milling'
    | 'rice_packaging'
    | 'water_coagulation'
    | 'water_filtration'
    | 'water_ph'
    | 'water_storage'
    | 'power_turbine'
    | 'power_generator'
    | 'power_solar'
    | 'power_grid_balance'
    | 'agri_soil_ph'
    | 'agri_seed_trial'
    | 'agri_greenhouse'
    | 'agri_irrigation_compare'
    | 'dairy_reception'
    | 'dairy_pasteurization'
    | 'dairy_cooling'
    | 'dairy_packaging'
    | 'textile_fibres'
    | 'textile_loom'
    | 'textile_dyeing'
    | 'textile_cutting'
    | 'const_concrete_mix'
    | 'const_materials'
    | 'const_crane_load'
    | 'const_bridge_model';
  params: StationSliderParam[];
  scientificDisclaimer?: Record<Lang, string>;
}

export interface InteractiveStationDefinition {
  id: string;
  name: Record<Lang, string>;
  icon: string;
  gridX: number;
  gridY: number;
  interactRadius: number;
  textureKey?: string;
  objectId?: string;
  ncertRef: string;
  mitraIntro: Record<Lang, string>;
  prediction?: StationPredictionSpec;
  simulation: StationSimulationSpec;
  question: StationQuestionSpec;
  xpReward: number;
}

export interface InteriorDefinition {
  id: InteriorFacilityId;
  name: Record<Lang, string>;
  subtitle: Record<Lang, string>;
  theme: InteriorTheme;
  icon: string;
  learningAreas: string[];
  ncertRefs: string[];
  mapWidth: number;
  mapHeight: number;
  tileWidth: number;
  tileHeight: number;
  tilesetKey: string;
  playerSpawn: GridPoint;
  exit: GridPoint;
  walls: InteriorWall[];
  colliders: InteriorCollider[];
  objects: InteriorObjectDefinition[];
  npcs: InteriorNPCDefinition[];
  stations: InteractiveStationDefinition[];
  objectives: string[];
  floorMarkings?: Array<{ from: GridPoint; to: GridPoint; color: number }>;
}

export interface ExteriorFacilityBuilding {
  id: InteriorFacilityId;
  name: Record<Lang, string>;
  icon: string;
  subject: string;
  textureKey: string;
  tileX: number;
  tileY: number;
  doorOffsetY?: number;
  description: string;
}

export interface ExteriorReturnState {
  x: number;
  y: number;
  direction: string;
  scrollX: number;
  scrollY: number;
  zoom: number;
}

export interface PersistedInteriorProgress {
  id: 'current';
  activeFacilityId: InteriorFacilityId | null;
  playerGridPos?: GridPoint;
  exteriorReturn?: ExteriorReturnState;
  visitedFacilityIds: InteriorFacilityId[];
  completedStationIds: Record<string, string[]>;
  completedMissionIds: InteriorFacilityId[];
  experimentResults: Record<string, { summary: string; timestamp: number }>;
  updatedAt: number;
}
