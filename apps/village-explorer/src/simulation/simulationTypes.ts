export type CropId = 'rice' | 'ragi' | 'wheat' | 'maize' | 'pulses' | 'vegetables';

export type WaterSourceId =
  | 'open_well'
  | 'borewell'
  | 'pond'
  | 'canal'
  | 'rainwater_harvesting';

export type IrrigationMethod = 'flood' | 'sprinkler' | 'drip';

export type TerrainZoneType = 'highland_slope' | 'midland_plain' | 'low_lying_basin';

export type SoilType = 'loamy' | 'clay' | 'sandy';

export type ScenarioId =
  | 'normal'
  | 'drought'
  | 'flood'
  | 'power_shortage'
  | 'market_crash';

export type PlacedStructureType =
  | 'solar_array'
  | 'rainwater_harvester'
  | 'drainage_channel'
  | 'water_tank_upgrade'
  | 'village_house'
  | 'grain_storage';

export interface SimBuilding {
  id: string;
  name: string;
  type: PlacedStructureType | 'existing_lab' | 'existing_house' | 'existing_civic';
  tileX: number;
  tileY: number;
  terrainZone: TerrainZoneType;
  costInr: number;
  dailyEnergyDemandKwh: number;
  dailyWaterDemandL: number;
  removable: boolean;
}

export interface SimFarmPlot {
  id: string;
  name: string;
  areaAcres: number;
  lengthM: number;
  widthM: number;
  crop: CropId;
  secondaryCrop?: CropId;
  cropDiversified: boolean;
  waterSource: WaterSourceId;
  irrigation: IrrigationMethod;
  soilType: SoilType;
  terrainZone: TerrainZoneType;
  contourFarming: boolean;
  distanceFromWaterSourceM: number;
  solarPumpEnabled: boolean;
  includeHiddenCosts: boolean;
  storeHarvestForLater: boolean;
}

export interface SimWaterSource {
  id: WaterSourceId;
  label: string;
  active: boolean;
  baseSeasonalCapacityL: number;
  headHeightM: number;
  rechargeDependenceOnRain: number; // 0..1
  installCostInr: number;
}

export interface SimIrrigationSystem {
  method: IrrigationMethod;
  efficiency: number; // 0.45..0.90
  setupCostPerAcreInr: number;
  maintenanceCostPerSeasonInr: number;
}

export interface SimTerrainData {
  totalTiles: number;
  tileSizeM: number;
  roadTiles: number;
  facilityTiles: number;
  residentialTiles: number;
  waterBodyTiles: number;
  farmTiles: number;
  drainageChannels: number;
  lowLyingHouseRiskCount: number;
  slopeSoilErosionRisk: number; // 0..100
  treeCount: number;
  initialTreeCount: number;
  treesRemoved: number;
  treesPlanted: number;
  soilHealthIndex: number; // 0..100 simulated
}

export interface VillageSimulationState {
  version: number;
  selectedPlotId: string;
  buildings: SimBuilding[];
  farms: SimFarmPlot[];
  waterSources: SimWaterSource[];
  terrain: SimTerrainData;
  resources: {
    availableWaterL: number;
    availableEnergyKwhPerDay: number;
    budgetInr: number;
    initialBudgetInr: number;
    solarPanelsCount: number; // each panel = 1.5 kWh/day simulated (0.5 kW peak)
    extraTankCapacityL: number;
    rainwaterHarvestingUnits: number;
  };
  conditions: {
    rainfallMm: number; // seasonal effective rainfall mm
    temperatureC: number;
    gridAvailabilityFactor: number; // 0..1 (1 = full grid, 0.35 = power shortage)
    marketPriceMultiplier: number; // 0..1.5 (1 = normal, 0.62 = market crash)
    scenario: ScenarioId;
  };
  /** User-configurable illustrative cost assumptions (editable in Farm Journey Stage 6) */
  costAssumptions: {
    labourDailyRateInr: number;
    electricityRatePerKwhInr: number;
    dieselPumpHourlyInr: number;
    transportPerKmInr: number;
    storageMonthlyInr: number;
  };
  updatedAt: number;
}

export interface LandSummary {
  totalPlayableAreaM2: number;
  totalPlayableAcres: number;
  agriculturalAreaM2: number;
  agriculturalAcres: number;
  residentialAreaM2: number;
  roadAreaM2: number;
  facilitiesAreaM2: number;
  waterBodyAreaM2: number;
  unusedAreaM2: number;
}

export interface FarmCalculationSummary {
  plotId: string;
  plotName: string;
  areaM2: number;
  areaAcres: number;
  totalPlants: number;
  cropWaterRequirementL: number;
  grossIrrigationWaterL: number;
  floodEquivalentWaterL: number;
  waterSavedVsFloodL: number;
  effectiveRainfallSupplyL: number;
  pumpingDistanceLossFactor: number;
  pumpEnergyKwhPerSeason: number;
  expectedYieldKg: number;
  stressYieldFactor: number;
  effectiveYieldKg: number;
  setupCostInr: number;
  operatingCostInr: number;
  hiddenCostsInr: number;
  totalExpenditureInr: number;
  estimatedRevenueInr: number;
  netProfitInr: number;
}

export interface WaterSummary {
  availableWaterL: number;
  rainwaterHarvestedL: number;
  storageCapacityL: number;
  estimatedDemandL: number;
  estimatedConsumptionL: number;
  deficitOrSurplusL: number;
  irrigationEfficiencyPct: number;
  activeSourcesCount: number;
  waterSavingMeasures: string[];
}

export interface EnergySummary {
  solarGenerationKwhPerDay: number;
  gridSupplyKwhPerDay: number;
  availableEnergyKwhPerDay: number;
  pumpDemandKwhPerDay: number;
  villageFacilityDemandKwhPerDay: number;
  totalDemandKwhPerDay: number;
  deficitOrSurplusKwhPerDay: number;
  solarSharePct: number;
}

export interface EnvironmentSummary {
  treeCount: number;
  treesRemoved: number;
  biodiversityScore: number; // 0..100 simulated
  soilConditionScore: number; // 0..100 simulated
  drainageCapacityScore: number; // 0..100 simulated
  waterloggingRiskPct: number; // 0..100 simulated
  erosionRiskPct: number; // 0..100 simulated
  vulnerablePlots: string[];
}

export interface EconomySummary {
  initialBudgetInr: number;
  remainingBudgetInr: number;
  constructionCostsInr: number;
  farmingSetupCostsInr: number;
  operatingExpensesInr: number;
  hiddenExpensesInr: number;
  maintenanceExpensesInr: number;
  transportAndStorageInr: number;
  estimatedRevenueInr: number;
  netProfitOrLossInr: number;
}

export interface SustainabilityIndicator {
  id: 'waterHealth' | 'energy' | 'agricultureEnvironment' | 'economy';
  label: string;
  score: number; // 0..100 deterministic simulated score
  status: 'healthy' | 'moderate' | 'critical';
  formulaNote: string;
  alerts: string[];
  disclaimer: string;
}

export interface SimulationResult {
  scenario: ScenarioId;
  land: LandSummary;
  farmBreakdowns: FarmCalculationSummary[];
  water: WaterSummary;
  energy: EnergySummary;
  environment: EnvironmentSummary;
  economy: EconomySummary;
  indicators: {
    waterHealth: SustainabilityIndicator;
    energy: SustainabilityIndicator;
    agricultureEnvironment: SustainabilityIndicator;
    economy: SustainabilityIndicator;
  };
  assumptionsNote: string;
  timestamp: number;
}

export interface ScenarioComparison {
  baseline: SimulationResult;
  alternative: SimulationResult;
  differences: {
    waterUsageL: number;
    waterSavedL: number;
    energyUsageKwhPerDay: number;
    estimatedCostInr: number;
    agriculturalOutputKg: number;
    netProfitInr: number;
    environmentalImpactScore: number;
  };
}
