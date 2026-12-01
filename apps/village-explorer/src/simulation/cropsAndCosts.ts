import {
  CropId,
  IrrigationMethod,
  SimWaterSource,
  SoilType,
  TerrainZoneType,
  WaterSourceId,
} from './simulationTypes';

export interface CropSpec {
  id: CropId;
  name: string;
  icon: string;
  rowSpacingM: number;
  plantSpacingM: number;
  /** Illustrative crop water depth requirement per season (mm = L/m²) */
  waterDepthMm: number;
  /** Illustrative yield in kg per acre under favourable conditions */
  yieldKgPerAcre: number;
  /** Illustrative farmgate market price (INR/kg) */
  marketPricePerKgInr: number;
  seedCostPerAcreInr: number;
  fertilizerCostPerAcreInr: number;
  landPrepCostPerAcreInr: number;
  labourCostPerAcreInr: number;
  droughtTolerance: 'low' | 'medium' | 'high';
  floodTolerance: 'low' | 'medium' | 'high';
  scienceNote: string;
}

export const CROP_SPECS: Record<CropId, CropSpec> = {
  rice: {
    id: 'rice',
    name: 'Paddy / Rice',
    icon: '🌾',
    rowSpacingM: 0.25,
    plantSpacingM: 0.15,
    waterDepthMm: 950,
    yieldKgPerAcre: 1900,
    marketPricePerKgInr: 22,
    seedCostPerAcreInr: 2200,
    fertilizerCostPerAcreInr: 3400,
    landPrepCostPerAcreInr: 3000,
    labourCostPerAcreInr: 6500,
    droughtTolerance: 'low',
    floodTolerance: 'medium',
    scienceNote:
      'Rice needs large amounts of water (~950 mm seasonal depth). Drip or alternate wetting significantly lowers seepage and evaporation losses.',
  },
  ragi: {
    id: 'ragi',
    name: 'Ragi (Finger Millet)',
    icon: '🪴',
    rowSpacingM: 0.3,
    plantSpacingM: 0.1,
    waterDepthMm: 350,
    yieldKgPerAcre: 1150,
    marketPricePerKgInr: 34,
    seedCostPerAcreInr: 900,
    fertilizerCostPerAcreInr: 1600,
    landPrepCostPerAcreInr: 1800,
    labourCostPerAcreInr: 3800,
    droughtTolerance: 'high',
    floodTolerance: 'low',
    scienceNote:
      'Ragi is a hardy millet requiring ~63% less water than paddy and survives dry spells cleanly in rainfed Indian soils.',
  },
  wheat: {
    id: 'wheat',
    name: 'Wheat',
    icon: '🌾',
    rowSpacingM: 0.22,
    plantSpacingM: 0.08,
    waterDepthMm: 460,
    yieldKgPerAcre: 1650,
    marketPricePerKgInr: 24,
    seedCostPerAcreInr: 1800,
    fertilizerCostPerAcreInr: 2800,
    landPrepCostPerAcreInr: 2400,
    labourCostPerAcreInr: 4500,
    droughtTolerance: 'medium',
    floodTolerance: 'low',
    scienceNote:
      'Wheat uses moderate winter moisture (~460 mm) and responds well to sprinkler irrigation at crown-root initiation.',
  },
  maize: {
    id: 'maize',
    name: 'Maize / Corn',
    icon: '🌽',
    rowSpacingM: 0.6,
    plantSpacingM: 0.2,
    waterDepthMm: 500,
    yieldKgPerAcre: 1850,
    marketPricePerKgInr: 20,
    seedCostPerAcreInr: 1700,
    fertilizerCostPerAcreInr: 2700,
    landPrepCostPerAcreInr: 2200,
    labourCostPerAcreInr: 4200,
    droughtTolerance: 'medium',
    floodTolerance: 'low',
    scienceNote:
      'Wide row spacing (60 cm × 20 cm) reduces competition for light and pairs easily with drip laterals.',
  },
  pulses: {
    id: 'pulses',
    name: 'Pulses (Tur / Gram)',
    icon: '🫘',
    rowSpacingM: 0.45,
    plantSpacingM: 0.15,
    waterDepthMm: 320,
    yieldKgPerAcre: 780,
    marketPricePerKgInr: 68,
    seedCostPerAcreInr: 1600,
    fertilizerCostPerAcreInr: 1200,
    landPrepCostPerAcreInr: 1600,
    labourCostPerAcreInr: 3400,
    droughtTolerance: 'high',
    floodTolerance: 'low',
    scienceNote:
      'Legume pulses host Rhizobium bacteria in root nodules that naturally fix atmospheric nitrogen (NCERT Class 8 Ch. 2), reducing fertilizer need!',
  },
  vegetables: {
    id: 'vegetables',
    name: 'Mixed Vegetables',
    icon: '🥬',
    rowSpacingM: 0.45,
    plantSpacingM: 0.3,
    waterDepthMm: 420,
    yieldKgPerAcre: 3200,
    marketPricePerKgInr: 19,
    seedCostPerAcreInr: 2600,
    fertilizerCostPerAcreInr: 2600,
    landPrepCostPerAcreInr: 2500,
    labourCostPerAcreInr: 5800,
    droughtTolerance: 'low',
    floodTolerance: 'low',
    scienceNote:
      'Short-cycle vegetables diversify market risk, yield higher weekly cash flow, and benefit strongly from precise drip hydration.',
  },
};

export interface IrrigationSpec {
  id: IrrigationMethod;
  name: string;
  efficiency: number; // fraction reaching root zone
  setupCostPerAcreInr: number;
  maintenanceCostPerSeasonInr: number;
  waterSavingNote: string;
}

export const IRRIGATION_SPECS: Record<IrrigationMethod, IrrigationSpec> = {
  flood: {
    id: 'flood',
    name: 'Flood / Furrow Irrigation',
    efficiency: 0.45,
    setupCostPerAcreInr: 1500,
    maintenanceCostPerSeasonInr: 800,
    waterSavingNote: 'High evaporation and percolation losses (~55% wasted); low upfront cost.',
  },
  sprinkler: {
    id: 'sprinkler',
    name: 'Sprinkler Irrigation',
    efficiency: 0.75,
    setupCostPerAcreInr: 9500,
    maintenanceCostPerSeasonInr: 1200,
    waterSavingNote: 'Simulates light rainfall (~75% efficiency); works well for wheat & pulses.',
  },
  drip: {
    id: 'drip',
    name: 'Drip Irrigation',
    efficiency: 0.9,
    setupCostPerAcreInr: 16000,
    maintenanceCostPerSeasonInr: 1500,
    waterSavingNote: 'Delivers droplets straight to roots (~90% efficiency), cutting water use roughly in half vs flood.',
  },
};

export const WATER_SOURCE_CATALOG: Record<WaterSourceId, SimWaterSource> = {
  open_well: {
    id: 'open_well',
    label: 'Community Open Well',
    active: true,
    baseSeasonalCapacityL: 2_600_000,
    headHeightM: 12,
    rechargeDependenceOnRain: 0.65,
    installCostInr: 4000,
  },
  borewell: {
    id: 'borewell',
    label: 'Deep Borewell Pump',
    active: false,
    baseSeasonalCapacityL: 3_600_000,
    headHeightM: 42,
    rechargeDependenceOnRain: 0.3,
    installCostInr: 14000,
  },
  pond: {
    id: 'pond',
    label: 'Village Surface Pond',
    active: true,
    baseSeasonalCapacityL: 3_600_000,
    headHeightM: 4,
    rechargeDependenceOnRain: 0.85,
    installCostInr: 2500,
  },
  canal: {
    id: 'canal',
    label: 'Irrigation Canal',
    active: false,
    baseSeasonalCapacityL: 3_600_000,
    headHeightM: 3,
    rechargeDependenceOnRain: 0.55,
    installCostInr: 6000,
  },
  rainwater_harvesting: {
    id: 'rainwater_harvesting',
    label: 'Rainwater Harvesting Pond / Recharge Pit',
    active: false,
    baseSeasonalCapacityL: 1_450_000,
    headHeightM: 5,
    rechargeDependenceOnRain: 0.9,
    installCostInr: 8500,
  },
};

export const SOIL_WATER_RETENTION_MULTIPLIER: Record<SoilType, number> = {
  loamy: 1.0,
  clay: 0.9,
  sandy: 1.18,
};

export const TERRAIN_ZONE_LABELS: Record<
  TerrainZoneType,
  { label: string; simulatedElevationM: number; runoffRisk: number }
> = {
  highland_slope: {
    label: 'Sloped Highland (Simulated +8m relative)',
    simulatedElevationM: 8,
    runoffRisk: 0.65,
  },
  midland_plain: {
    label: 'Central Midland Plain (Simulated +3m relative)',
    simulatedElevationM: 3,
    runoffRisk: 0.2,
  },
  low_lying_basin: {
    label: 'Low-Lying Basin (Simulated +0m relative)',
    simulatedElevationM: 0,
    runoffRisk: 0.85,
  },
};

export const STRUCTURE_COSTS_INR: Record<
  'solar_array' | 'rainwater_harvester' | 'drainage_channel' | 'water_tank_upgrade' | 'village_house' | 'grain_storage',
  { name: string; costInr: number; icon: string; summary: string }
> = {
  solar_array: {
    name: '500W Solar Panel Unit',
    costInr: 12000,
    icon: '☀️',
    summary: 'Generates ~1.5 kWh/day clean electricity for village homes & water pumps.',
  },
  rainwater_harvester: {
    name: 'Rainwater Harvesting & Recharge Unit',
    costInr: 8500,
    icon: '🌧️',
    summary: 'Captures rooftop/surface monsoon runoff (+450 kL storage/recharge per season).',
  },
  drainage_channel: {
    name: 'Stone-Lined Drainage Channel',
    costInr: 5500,
    icon: '〰️',
    summary: 'Channels excess storm water away from low-lying houses and roots to the pond.',
  },
  water_tank_upgrade: {
    name: 'Overhead Tank Capacity Expansion (+100 kL)',
    costInr: 9500,
    icon: '🗼',
    summary: 'Increases gravity-fed reserve capacity and buffers dry weeks.',
  },
  village_house: {
    name: 'Village Eco-House',
    costInr: 15000,
    icon: '🏡',
    summary: 'Residential home (adds daily water/power demand; risk if placed in low basin).',
  },
  grain_storage: {
    name: 'Village Cooperative Grain Store',
    costInr: 7500,
    icon: '🏬',
    summary: 'Lets farmers store harvest safely (~20% price recovery buffer in market crashes).',
  },
};
