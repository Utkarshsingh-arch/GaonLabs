import { VILLAGE_BUILDINGS, VILLAGE_TREES } from '../game/data/villageEntities';
import villageMapData from '../game/data/village.json';
import {
  CROP_SPECS,
  IRRIGATION_SPECS,
  SOIL_WATER_RETENTION_MULTIPLIER,
  WATER_SOURCE_CATALOG,
} from './cropsAndCosts';
import {
  EconomySummary,
  EnergySummary,
  EnvironmentSummary,
  FarmCalculationSummary,
  LandSummary,
  PlacedStructureType,
  ScenarioComparison,
  SimBuilding,
  SimFarmPlot,
  SimulationResult,
  TerrainZoneType,
  VillageSimulationState,
  WaterSummary,
} from './simulationTypes';

const ACRE_IN_M2 = 4047;
const SEASON_DAYS = 110; // illustrative crop season duration in days

/**
 * Infers terrain zone from map coordinates (simulated relative elevation, never claimed as real survey data).
 */
export function inferSimulatedTerrainZone(tileX: number, tileY: number): TerrainZoneType {
  if (tileY <= 14 || tileX <= 12) return 'highland_slope';
  if (tileY >= 36 || (tileX >= 42 && tileY >= 18)) return 'low_lying_basin';
  return 'midland_plain';
}

function createInitialBuildingsFromVillage(): SimBuilding[] {
  return VILLAGE_BUILDINGS.map((b) => ({
    id: `base_${b.id}`,
    name: b.name,
    type:
      b.category === 'core_lab'
        ? 'existing_lab'
        : b.category === 'residential'
        ? 'existing_house'
        : 'existing_civic',
    tileX: b.tileX,
    tileY: b.tileY,
    terrainZone: inferSimulatedTerrainZone(b.tileX, b.tileY),
    costInr: 0,
    dailyEnergyDemandKwh: b.category === 'civic_center' ? 1.8 : 0.6,
    dailyWaterDemandL: b.category === 'civic_center' ? 900 : 350,
    removable: false,
  }));
}

export function createDefaultSimulationState(): VillageSimulationState {
  const initialTrees = VILLAGE_TREES.length;
  const defaultFarm: SimFarmPlot = {
    id: 'farm_main',
    name: 'Main Village Farm Plot (East)',
    areaAcres: 1.5,
    lengthM: 78,
    widthM: 78,
    crop: 'rice',
    secondaryCrop: 'pulses',
    cropDiversified: false,
    waterSource: 'open_well',
    irrigation: 'flood',
    soilType: 'loamy',
    terrainZone: 'midland_plain',
    contourFarming: false,
    distanceFromWaterSourceM: 120,
    solarPumpEnabled: false,
    includeHiddenCosts: true,
    storeHarvestForLater: false,
  };

  return {
    version: 1,
    selectedPlotId: defaultFarm.id,
    buildings: createInitialBuildingsFromVillage(),
    farms: [defaultFarm],
    waterSources: Object.values(WATER_SOURCE_CATALOG).map((s) => ({ ...s })),
    terrain: {
      totalTiles: (villageMapData.width || 64) * (villageMapData.height || 52),
      tileSizeM: 6, // 1 tile ≈ 6m × 6m (36 m²) illustrative scale for village proportions
      roadTiles: 310,
      facilityTiles: 240,
      residentialTiles: 180,
      waterBodyTiles: 96,
      farmTiles: 210,
      drainageChannels: 0,
      lowLyingHouseRiskCount: 0,
      slopeSoilErosionRisk: 22,
      treeCount: initialTrees,
      initialTreeCount: initialTrees,
      treesRemoved: 0,
      treesPlanted: 0,
      soilHealthIndex: 76,
    },
    resources: {
      availableWaterL: 4_400_000,
      availableEnergyKwhPerDay: 22,
      budgetInr: 95_000,
      initialBudgetInr: 120_000,
      solarPanelsCount: 4, // existing Solar Energy Lab panels
      extraTankCapacityL: 250_000,
      rainwaterHarvestingUnits: 0,
    },
    conditions: {
      rainfallMm: 140, // illustrative seasonal effective rain
      temperatureC: 29,
      gridAvailabilityFactor: 1.0,
      marketPriceMultiplier: 1.0,
      scenario: 'normal',
    },
    costAssumptions: {
      labourDailyRateInr: 350,
      electricityRatePerKwhInr: 6,
      dieselPumpHourlyInr: 95,
      transportPerKmInr: 180,
      storageMonthlyInr: 1600,
    },
    updatedAt: Date.now(),
  };
}

/**
 * Ensures older or partial saved simulation states remain forward/backward compatible.
 */
export function hydrateCompatibleSimulationState(
  raw?: Partial<VillageSimulationState> | null
): VillageSimulationState {
  const base = createDefaultSimulationState();
  if (!raw) return base;

  return {
    ...base,
    ...raw,
    buildings: Array.isArray(raw.buildings) && raw.buildings.length > 0 ? raw.buildings : base.buildings,
    farms: Array.isArray(raw.farms) && raw.farms.length > 0 ? raw.farms.map((f) => ({ ...base.farms[0], ...f })) : base.farms,
    waterSources:
      Array.isArray(raw.waterSources) && raw.waterSources.length > 0
        ? raw.waterSources
        : base.waterSources,
    terrain: { ...base.terrain, ...(raw.terrain || {}) },
    resources: { ...base.resources, ...(raw.resources || {}) },
    conditions: { ...base.conditions, ...(raw.conditions || {}) },
    costAssumptions: { ...base.costAssumptions, ...(raw.costAssumptions || {}) },
  };
}

function clampScore(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

function scoreStatus(score: number): 'healthy' | 'moderate' | 'critical' {
  if (score >= 70) return 'healthy';
  if (score >= 42) return 'moderate';
  return 'critical';
}

function countPlacedByType(buildings: SimBuilding[], type: PlacedStructureType): number {
  return buildings.filter((b) => b.type === type).length;
}

/**
 * Deterministic, pure simulation calculation deriving all resource, agricultural,
 * environmental, energy, and economic indicators from the current VillageSimulationState.
 */
export function runSimulation(inputState: VillageSimulationState): SimulationResult {
  const state = hydrateCompatibleSimulationState(inputState);
  const { terrain, resources, conditions, farms, buildings, waterSources, costAssumptions } = state;

  // 1. LAND BREAKDOWN (simulated m² from tile proportions & active farm plots)
  const tileAreaM2 = terrain.tileSizeM * terrain.tileSizeM; // 36 m²/tile
  const totalPlayableAreaM2 = terrain.totalTiles * tileAreaM2;
  const farmsAreaM2 = Math.round(farms.reduce((acc, f) => acc + f.areaAcres * ACRE_IN_M2, 0));
  const residentialExtraCount = countPlacedByType(buildings, 'village_house');
  const residentialAreaM2 = (terrain.residentialTiles + residentialExtraCount * 12) * tileAreaM2;
  const roadAreaM2 = terrain.roadTiles * tileAreaM2;
  const facilitiesAreaM2 = terrain.facilityTiles * tileAreaM2;
  const waterBodyAreaM2 = terrain.waterBodyTiles * tileAreaM2;
  const usedAreaM2 = farmsAreaM2 + residentialAreaM2 + roadAreaM2 + facilitiesAreaM2 + waterBodyAreaM2;
  const unusedAreaM2 = Math.max(0, totalPlayableAreaM2 - usedAreaM2);

  const land: LandSummary = {
    totalPlayableAreaM2,
    totalPlayableAcres: Number((totalPlayableAreaM2 / ACRE_IN_M2).toFixed(2)),
    agriculturalAreaM2: farmsAreaM2,
    agriculturalAcres: Number((farmsAreaM2 / ACRE_IN_M2).toFixed(2)),
    residentialAreaM2,
    roadAreaM2,
    facilitiesAreaM2,
    waterBodyAreaM2,
    unusedAreaM2,
  };

  // 2. WATER AVAILABILITY & STORAGE
  const activeWaterSources = waterSources.filter(
    (ws) => ws.active || farms.some((f) => f.waterSource === ws.id)
  );
  const rainFactor = Math.max(0.25, Math.min(2.2, conditions.rainfallMm / 140));

  let sourceSupplyL = 0;
  for (const ws of activeWaterSources) {
    const rainImpact = 1 - ws.rechargeDependenceOnRain * (1 - rainFactor);
    sourceSupplyL += Math.round(ws.baseSeasonalCapacityL * Math.max(0.32, rainImpact));
  }

  const rwhUnits = resources.rainwaterHarvestingUnits + countPlacedByType(buildings, 'rainwater_harvester');
  const effectiveRainHarvestL = Math.round(rwhUnits * 450_000 * Math.min(1.6, rainFactor));
  const tankUpgrades = countPlacedByType(buildings, 'water_tank_upgrade');
  const storageCapacityL = resources.extraTankCapacityL + tankUpgrades * 100_000 + effectiveRainHarvestL;

  const totalAvailableWaterL = Math.round(sourceSupplyL + storageCapacityL * 0.55);

  // Domestic / civic daily water across season
  const domesticWaterL = Math.round(
    buildings.reduce((sum, b) => sum + b.dailyWaterDemandL, 0) * SEASON_DAYS
  );

  // 3. FARM CALCULATIONS (Water, Pumping Energy, Yield & Full Cost/Revenue)
  const hasGrainStore = countPlacedByType(buildings, 'grain_storage') > 0;
  const drainageCount = terrain.drainageChannels + countPlacedByType(buildings, 'drainage_channel');
  const lowLyingHouses =
    buildings.filter((b) => b.type === 'village_house' && b.terrainZone === 'low_lying_basin').length +
    terrain.lowLyingHouseRiskCount;

  // Compute global water & energy stress tentatively before individual yields
  const preliminaryFarmWaterDemandL = farms.reduce((sum, f) => {
    const areaM2 = f.areaAcres * ACRE_IN_M2;
    const primarySpec = CROP_SPECS[f.crop];
    const secondarySpec = f.secondaryCrop ? CROP_SPECS[f.secondaryCrop] : null;
    const effectiveDepthMm =
      f.cropDiversified && secondarySpec
        ? primarySpec.waterDepthMm * 0.55 + secondarySpec.waterDepthMm * 0.45
        : primarySpec.waterDepthMm;
    const soilMult = SOIL_WATER_RETENTION_MULTIPLIER[f.soilType];
    const eff = IRRIGATION_SPECS[f.irrigation].efficiency;
    const distLoss = 1 + Math.max(0, f.distanceFromWaterSourceM - 50) * 0.0008;
    const slopePenalty =
      f.terrainZone === 'highland_slope' && !f.contourFarming ? 1.12 : 1.0;
    return sum + (areaM2 * effectiveDepthMm * soilMult * distLoss * slopePenalty) / eff;
  }, 0);

  const totalWaterDemandPreliminaryL = preliminaryFarmWaterDemandL + domesticWaterL;
  const globalWaterRatio =
    totalWaterDemandPreliminaryL > 0
      ? Math.min(1.15, totalAvailableWaterL / totalWaterDemandPreliminaryL)
      : 1;

  // Solar + Grid Energy calculation
  const placedSolarCount = countPlacedByType(buildings, 'solar_array');
  const totalSolarUnits = resources.solarPanelsCount + placedSolarCount;
  const sunMultiplier = conditions.scenario === 'flood' ? 0.72 : 1.0;
  const solarGenerationKwhPerDay = Number((totalSolarUnits * 1.5 * sunMultiplier).toFixed(2));
  const baseGridKwhPerDay = 26;
  const gridSupplyKwhPerDay = Number((baseGridKwhPerDay * conditions.gridAvailabilityFactor).toFixed(2));
  const availableEnergyKwhPerDay = Number((solarGenerationKwhPerDay + gridSupplyKwhPerDay).toFixed(2));

  const villageFacilityDemandKwhPerDay = Number(
    buildings.reduce((s, b) => s + b.dailyEnergyDemandKwh, 0).toFixed(2)
  );

  let totalPumpDemandKwhSeason = 0;
  const farmBreakdowns: FarmCalculationSummary[] = [];

  for (const farm of farms) {
    const areaM2 = Math.round(farm.areaAcres * ACRE_IN_M2);
    const primary = CROP_SPECS[farm.crop];
    const secondary = farm.secondaryCrop ? CROP_SPECS[farm.secondaryCrop] : null;

    const avgRowM =
      farm.cropDiversified && secondary
        ? (primary.rowSpacingM + secondary.rowSpacingM) / 2
        : primary.rowSpacingM;
    const avgPlantM =
      farm.cropDiversified && secondary
        ? (primary.plantSpacingM + secondary.plantSpacingM) / 2
        : primary.plantSpacingM;
    const totalPlants = Math.round(areaM2 / (avgRowM * avgPlantM));

    const soilMult = SOIL_WATER_RETENTION_MULTIPLIER[farm.soilType];
    const baseDepthMm =
      farm.cropDiversified && secondary
        ? primary.waterDepthMm * 0.55 + secondary.waterDepthMm * 0.45
        : primary.waterDepthMm;
    const slopePenalty =
      farm.terrainZone === 'highland_slope' && !farm.contourFarming ? 1.12 : 1.0;

    // 1 mm rainfall over 1 m² = 1 Litre
    const cropWaterRequirementL = Math.round(areaM2 * baseDepthMm * soilMult * slopePenalty);
    const effectiveRainfallSupplyL = Math.round(areaM2 * conditions.rainfallMm * 0.58);
    const netCropIrrigationNeedL = Math.max(0, cropWaterRequirementL - effectiveRainfallSupplyL);

    const eff = IRRIGATION_SPECS[farm.irrigation].efficiency;
    const pumpingDistanceLossFactor = Number(
      (1 + Math.max(0, farm.distanceFromWaterSourceM - 50) * 0.0008).toFixed(3)
    );

    const grossIrrigationWaterL = Math.round(
      (netCropIrrigationNeedL * pumpingDistanceLossFactor) / eff
    );
    const floodEquivalentWaterL = Math.round(
      (netCropIrrigationNeedL * pumpingDistanceLossFactor) / IRRIGATION_SPECS.flood.efficiency
    );
    const waterSavedVsFloodL = Math.max(0, floodEquivalentWaterL - grossIrrigationWaterL);

    // Pumping Energy kWh using hydraulic head + horizontal friction distance
    const sourceInfo =
      waterSources.find((w) => w.id === farm.waterSource) || WATER_SOURCE_CATALOG[farm.waterSource];
    const dynamicHeadM =
      sourceInfo.headHeightM + Math.round(farm.distanceFromWaterSourceM * 0.04);
    // Hydraulic energy: E(kWh) = m * g * h / (3.6e6 * pumpEfficiency 0.55)
    const pumpEfficiency = farm.solarPumpEnabled ? 0.65 : 0.55;
    const pumpEnergyKwhPerSeason = Number(
      Math.max(
        0,
        (grossIrrigationWaterL * 9.81 * dynamicHeadM) / (3_600_000 * pumpEfficiency)
      ).toFixed(1)
    );
    totalPumpDemandKwhSeason += farm.solarPumpEnabled
      ? pumpEnergyKwhPerSeason * 0.35
      : pumpEnergyKwhPerSeason;

    // Yield calculation with environmental stresses (drought / flood waterlogging / energy shortage / soil)
    const baseYieldKg =
      farm.cropDiversified && secondary
        ? Math.round(
            (primary.yieldKgPerAcre * 0.55 + secondary.yieldKgPerAcre * 0.45) * farm.areaAcres
          )
        : Math.round(primary.yieldKgPerAcre * farm.areaAcres);

    let stressYieldFactor = 1.0;
    // Drought / water deficit stress
    if (globalWaterRatio < 1) {
      const toleranceBoost =
        primary.droughtTolerance === 'high' ? 0.16 : primary.droughtTolerance === 'medium' ? 0.06 : 0;
      stressYieldFactor *= Math.min(1, Math.max(0.32, globalWaterRatio + toleranceBoost));
    }
    // Flood / waterlogging stress in low-lying basin or heavy rain without drainage
    if (conditions.scenario === 'flood' || conditions.rainfallMm > 200) {
      const basinSeverity = farm.terrainZone === 'low_lying_basin' ? 0.38 : 0.14;
      const mitigation = Math.min(basinSeverity, drainageCount * 0.14 + (farm.contourFarming ? 0.08 : 0));
      stressYieldFactor *= Math.max(0.45, 1 - (basinSeverity - mitigation));
    }
    // Soil health factor
    const soilFactor = 0.78 + (terrain.soilHealthIndex / 100) * 0.25;
    stressYieldFactor = Number(Math.min(1.08, Math.max(0.28, stressYieldFactor * soilFactor)).toFixed(2));
    const effectiveYieldKg = Math.round(baseYieldKg * stressYieldFactor);

    // Costs calculation
    const irrigationSpec = IRRIGATION_SPECS[farm.irrigation];
    const setupCostInr = Math.round(
      irrigationSpec.setupCostPerAcreInr * farm.areaAcres +
        (farm.solarPumpEnabled ? 11000 : 0) +
        (farm.contourFarming ? 2200 : 0)
    );

    const inputMaterialsCost = Math.round(
      (primary.seedCostPerAcreInr +
        primary.fertilizerCostPerAcreInr +
        primary.landPrepCostPerAcreInr +
        primary.labourCostPerAcreInr) *
        farm.areaAcres
    );
    const powerCostInr = Math.round(
      (farm.solarPumpEnabled ? pumpEnergyKwhPerSeason * 0.15 : pumpEnergyKwhPerSeason) *
        costAssumptions.electricityRatePerKwhInr
    );
    const operatingCostInr = Math.round(
      inputMaterialsCost + powerCostInr + irrigationSpec.maintenanceCostPerSeasonInr
    );

    // Hidden Costs: Transportation, Storage, Packaging, Distance Pumping Overhead, Unexpected Maintenance
    const transportCost = Math.round(
      (Math.max(4, farm.distanceFromWaterSourceM / 25) * costAssumptions.transportPerKmInr) +
        (effectiveYieldKg * 0.75)
    );
    const storageCost =
      farm.storeHarvestForLater || hasGrainStore ? costAssumptions.storageMonthlyInr : 650;
    const packagingAndMiscMaintenance = Math.round(850 + farm.areaAcres * 650);
    const hiddenCostsInr = farm.includeHiddenCosts
      ? transportCost + storageCost + packagingAndMiscMaintenance
      : 0;

    const totalExpenditureInr = setupCostInr + operatingCostInr + hiddenCostsInr;

    // Revenue calculation (diversification & grain storage soften price crashes)
    const blendedPricePerKg =
      farm.cropDiversified && secondary
        ? primary.marketPricePerKgInr * 0.55 + secondary.marketPricePerKgInr * 0.45
        : primary.marketPricePerKgInr;

    let priceMult = conditions.marketPriceMultiplier;
    if (priceMult < 1) {
      if (farm.cropDiversified) priceMult = Math.min(1, priceMult + 0.16);
      if (farm.storeHarvestForLater || hasGrainStore) priceMult = Math.min(1, priceMult + 0.18);
    }

    const estimatedRevenueInr = Math.round(effectiveYieldKg * blendedPricePerKg * priceMult);
    const netProfitInr = estimatedRevenueInr - operatingCostInr - hiddenCostsInr;

    farmBreakdowns.push({
      plotId: farm.id,
      plotName: farm.name,
      areaM2,
      areaAcres: farm.areaAcres,
      totalPlants,
      cropWaterRequirementL,
      grossIrrigationWaterL,
      floodEquivalentWaterL,
      waterSavedVsFloodL,
      effectiveRainfallSupplyL,
      pumpingDistanceLossFactor,
      pumpEnergyKwhPerSeason,
      expectedYieldKg: baseYieldKg,
      stressYieldFactor,
      effectiveYieldKg,
      setupCostInr,
      operatingCostInr,
      hiddenCostsInr,
      totalExpenditureInr,
      estimatedRevenueInr,
      netProfitInr,
    });
  }

  // 4. WATER SUMMARY
  const farmIrrigationWaterL = farmBreakdowns.reduce((s, f) => s + f.grossIrrigationWaterL, 0);
  const totalWaterDemandL = farmIrrigationWaterL + domesticWaterL;
  const estimatedConsumptionL = Math.min(totalAvailableWaterL, totalWaterDemandL);
  const avgEffPct =
    farms.length > 0
      ? Math.round(
          (farms.reduce((s, f) => s + IRRIGATION_SPECS[f.irrigation].efficiency, 0) /
            farms.length) *
            100
        )
      : 45;

  const waterSavingMeasures: string[] = [];
  if (farms.some((f) => f.irrigation === 'drip')) waterSavingMeasures.push('Drip Irrigation');
  if (farms.some((f) => f.irrigation === 'sprinkler')) waterSavingMeasures.push('Sprinkler Irrigation');
  if (rwhUnits > 0) waterSavingMeasures.push(`Rainwater Harvesting (${rwhUnits})`);
  if (farms.some((f) => f.crop === 'ragi' || f.crop === 'pulses')) {
    waterSavingMeasures.push('Low-Water Drought Crops');
  }
  if (tankUpgrades > 0) waterSavingMeasures.push('Expanded Storage Tank');

  const water: WaterSummary = {
    availableWaterL: totalAvailableWaterL,
    rainwaterHarvestedL: effectiveRainHarvestL,
    storageCapacityL,
    estimatedDemandL: totalWaterDemandL,
    estimatedConsumptionL,
    deficitOrSurplusL: totalAvailableWaterL - totalWaterDemandL,
    irrigationEfficiencyPct: avgEffPct,
    activeSourcesCount: activeWaterSources.length,
    waterSavingMeasures,
  };

  // 5. ENERGY SUMMARY
  const pumpDemandKwhPerDay = Number((totalPumpDemandKwhSeason / SEASON_DAYS).toFixed(2));
  const totalDemandKwhPerDay = Number(
    (villageFacilityDemandKwhPerDay + pumpDemandKwhPerDay).toFixed(2)
  );
  const energy: EnergySummary = {
    solarGenerationKwhPerDay,
    gridSupplyKwhPerDay,
    availableEnergyKwhPerDay,
    pumpDemandKwhPerDay,
    villageFacilityDemandKwhPerDay,
    totalDemandKwhPerDay,
    deficitOrSurplusKwhPerDay: Number((availableEnergyKwhPerDay - totalDemandKwhPerDay).toFixed(2)),
    solarSharePct:
      availableEnergyKwhPerDay > 0
        ? Math.min(100, Math.round((solarGenerationKwhPerDay / availableEnergyKwhPerDay) * 100))
        : 0,
  };

  // 6. ENVIRONMENT & TERRAIN SUMMARY
  const treeRetentionRatio = terrain.treeCount / Math.max(1, terrain.initialTreeCount);
  const diversificationBonus = farms.some((f) => f.cropDiversified) ? 10 : 0;
  const legumeBonus = farms.some((f) => f.crop === 'pulses' || f.secondaryCrop === 'pulses') ? 8 : 0;
  const biodiversityScore = clampScore(treeRetentionRatio * 82 + diversificationBonus + legumeBonus);

  const erosionPenaltyFromSlope = farms.some((f) => f.terrainZone === 'highland_slope' && !f.contourFarming)
    ? 22
    : 4;
  const erosionFromTreeLoss = terrain.treesRemoved * 7;
  const rainErosion = conditions.rainfallMm > 190 ? 18 : 6;
  const erosionRiskPct = clampScore(erosionPenaltyFromSlope + erosionFromTreeLoss + rainErosion - drainageCount * 6);

  const rawWaterlogging =
    (conditions.rainfallMm > 190 ? 52 : 12) +
    lowLyingHouses * 14 +
    (farms.some((f) => f.terrainZone === 'low_lying_basin') ? 22 : 0) -
    drainageCount * 20 -
    rwhUnits * 8;
  const waterloggingRiskPct = clampScore(rawWaterlogging);
  const drainageCapacityScore = clampScore(42 + drainageCount * 22 + rwhUnits * 8 - lowLyingHouses * 10);

  const soilConditionScore = clampScore(
    terrain.soilHealthIndex + (farms.some((f) => f.crop === 'pulses') ? 6 : 0) - Math.round(erosionRiskPct * 0.15)
  );

  const vulnerablePlots = farms
    .filter(
      (f) =>
        (conditions.rainfallMm > 190 && f.terrainZone === 'low_lying_basin' && drainageCount === 0) ||
        (conditions.rainfallMm < 95 && f.irrigation === 'flood')
    )
    .map((f) => f.name);

  const environment: EnvironmentSummary = {
    treeCount: terrain.treeCount,
    treesRemoved: terrain.treesRemoved,
    biodiversityScore,
    soilConditionScore,
    drainageCapacityScore,
    waterloggingRiskPct,
    erosionRiskPct,
    vulnerablePlots,
  };

  // 7. ECONOMY SUMMARY
  const constructionCostsInr = buildings.reduce((s, b) => s + b.costInr, 0);
  const farmingSetupCostsInr = farmBreakdowns.reduce((s, f) => s + f.setupCostInr, 0);
  const operatingExpensesInr = farmBreakdowns.reduce((s, f) => s + f.operatingCostInr, 0);
  const hiddenExpensesInr = farmBreakdowns.reduce((s, f) => s + f.hiddenCostsInr, 0);
  const maintenanceExpensesInr = farms.reduce(
    (s, f) => s + IRRIGATION_SPECS[f.irrigation].maintenanceCostPerSeasonInr,
    0
  );
  const transportAndStorageInr = hiddenExpensesInr;
  const estimatedRevenueInr = farmBreakdowns.reduce((s, f) => s + f.estimatedRevenueInr, 0);
  const netProfitOrLossInr = farmBreakdowns.reduce((s, f) => s + f.netProfitInr, 0);

  const economy: EconomySummary = {
    initialBudgetInr: resources.initialBudgetInr,
    remainingBudgetInr: Math.max(0, resources.initialBudgetInr - constructionCostsInr - farmingSetupCostsInr),
    constructionCostsInr,
    farmingSetupCostsInr,
    operatingExpensesInr,
    hiddenExpensesInr,
    maintenanceExpensesInr,
    transportAndStorageInr,
    estimatedRevenueInr,
    netProfitOrLossInr,
  };

  // 8. FOUR DOCUMENTED SUSTAINABILITY INDICATORS
  const waterCoverageRatio =
    water.estimatedDemandL > 0 ? Math.min(1.25, water.availableWaterL / water.estimatedDemandL) : 1.2;
  const waterScore = clampScore(
    waterCoverageRatio * 55 + (water.irrigationEfficiencyPct - 40) * 0.72 + Math.min(12, rwhUnits * 6)
  );
  const waterAlerts: string[] = [];
  if (water.deficitOrSurplusL < 0) {
    waterAlerts.push(
      `Water deficit of ${Math.abs(Math.round(water.deficitOrSurplusL / 1000)).toLocaleString()} kL detected!`
    );
  }
  if (water.irrigationEfficiencyPct < 60) {
    waterAlerts.push('Flood irrigation wastes ~55% water; drip/sprinkler recommended.');
  }

  const energyRatio =
    energy.totalDemandKwhPerDay > 0
      ? Math.min(1.25, energy.availableEnergyKwhPerDay / energy.totalDemandKwhPerDay)
      : 1.2;
  const energyScore = clampScore(energyRatio * 68 + energy.solarSharePct * 0.22);
  const energyAlerts: string[] = [];
  if (energy.deficitOrSurplusKwhPerDay < 0) {
    energyAlerts.push(
      `Daily energy shortfall of ${Math.abs(energy.deficitOrSurplusKwhPerDay)} kWh/day.`
    );
  }
  if (energy.solarSharePct < 30) {
    energyAlerts.push('High dependence on grid power; add solar panels or a solar pump.');
  }

  const agriEnvScore = clampScore(
    environment.biodiversityScore * 0.3 +
      environment.soilConditionScore * 0.3 +
      environment.drainageCapacityScore * 0.25 +
      (100 - environment.waterloggingRiskPct) * 0.15
  );
  const envAlerts: string[] = [];
  if (environment.waterloggingRiskPct >= 45) {
    envAlerts.push(`High waterlogging risk (${environment.waterloggingRiskPct}%) — add drainage channels.`);
  }
  if (environment.treesRemoved > 0) {
    envAlerts.push(`${environment.treesRemoved} tree(s) removed — biodiversity & erosion affected.`);
  }

  const profitRatioScore =
    estimatedRevenueInr > 0
      ? Math.min(55, Math.max(0, 25 + (netProfitOrLossInr / Math.max(1, estimatedRevenueInr)) * 60))
      : 20;
  const budgetHealth = Math.min(45, (economy.remainingBudgetInr / Math.max(1, economy.initialBudgetInr)) * 45);
  const econScore = clampScore(profitRatioScore + budgetHealth);
  const econAlerts: string[] = [];
  if (netProfitOrLossInr < 0) {
    econAlerts.push(`Seasonal farm loss of ₹${Math.abs(netProfitOrLossInr).toLocaleString()} projected.`);
  }
  if (economy.remainingBudgetInr < 15000) {
    econAlerts.push('Low village development budget remaining.');
  }

  const disclaimer =
    'Educational simulation indicator calculated from in-game model rules — not an official environmental or financial audit.';

  return {
    scenario: conditions.scenario,
    land,
    farmBreakdowns,
    water,
    energy,
    environment,
    economy,
    indicators: {
      waterHealth: {
        id: 'waterHealth',
        label: 'Water Health',
        score: waterScore,
        status: scoreStatus(waterScore),
        formulaNote: 'Weighted by Supply/Demand ratio (55 pts), Irrigation Efficiency (up to 36 pts) & RWH (12 pts).',
        alerts: waterAlerts,
        disclaimer,
      },
      energy: {
        id: 'energy',
        label: 'Energy Balance',
        score: energyScore,
        status: scoreStatus(energyScore),
        formulaNote: 'Weighted by Available/Demand kWh ratio (68 pts) & Renewable Solar Share % (22 pts).',
        alerts: energyAlerts,
        disclaimer,
      },
      agricultureEnvironment: {
        id: 'agricultureEnvironment',
        label: 'Agriculture & Environment',
        score: agriEnvScore,
        status: scoreStatus(agriEnvScore),
        formulaNote: '30% Biodiversity + 30% Soil Health + 25% Drainage + 15% Flood Resilience.',
        alerts: envAlerts,
        disclaimer,
      },
      economy: {
        id: 'economy',
        label: 'Village Economy',
        score: econScore,
        status: scoreStatus(econScore),
        formulaNote: 'Combined net farm profit margin (55 pts) and remaining development capital (45 pts).',
        alerts: econAlerts,
        disclaimer,
      },
    },
    assumptionsNote:
      'All seasonal water depths (mm), crop yields, prices (₹), and relative elevations are explicit educational simulation assumptions.',
    timestamp: Date.now(),
  };
}

/**
 * Pure What-If scenario comparison that clones the baseline without mutating it.
 */
export function compareWhatIfScenarios(
  baselineState: VillageSimulationState,
  mutateAlternative: (cloned: VillageSimulationState) => VillageSimulationState | void
): ScenarioComparison {
  const baselineSnapshot = structuredClone(hydrateCompatibleSimulationState(baselineState));
  const altSnapshot = structuredClone(baselineSnapshot);
  const maybeReturned = mutateAlternative(altSnapshot);
  const finalAltState = maybeReturned || altSnapshot;

  const baseline = runSimulation(baselineSnapshot);
  const alternative = runSimulation(finalAltState);

  const baseYield = baseline.farmBreakdowns.reduce((s, f) => s + f.effectiveYieldKg, 0);
  const altYield = alternative.farmBreakdowns.reduce((s, f) => s + f.effectiveYieldKg, 0);

  const baseCost = baseline.economy.constructionCostsInr + baseline.economy.farmingSetupCostsInr + baseline.economy.operatingExpensesInr + baseline.economy.hiddenExpensesInr;
  const altCost = alternative.economy.constructionCostsInr + alternative.economy.farmingSetupCostsInr + alternative.economy.operatingExpensesInr + alternative.economy.hiddenExpensesInr;

  return {
    baseline,
    alternative,
    differences: {
      waterUsageL: alternative.water.estimatedDemandL - baseline.water.estimatedDemandL,
      waterSavedL: Math.max(0, baseline.water.estimatedDemandL - alternative.water.estimatedDemandL),
      energyUsageKwhPerDay: Number(
        (alternative.energy.totalDemandKwhPerDay - baseline.energy.totalDemandKwhPerDay).toFixed(2)
      ),
      estimatedCostInr: altCost - baseCost,
      agriculturalOutputKg: altYield - baseYield,
      netProfitInr: alternative.economy.netProfitOrLossInr - baseline.economy.netProfitOrLossInr,
      environmentalImpactScore:
        alternative.indicators.agricultureEnvironment.score -
        baseline.indicators.agricultureEnvironment.score,
    },
  };
}
