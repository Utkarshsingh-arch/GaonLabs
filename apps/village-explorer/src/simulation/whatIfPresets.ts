import { VillageSimulationState } from './simulationTypes';

export interface WhatIfPreset {
  id: string;
  title: string;
  icon: string;
  description: string;
  stemConcept: string;
  mutate: (cloned: VillageSimulationState) => VillageSimulationState;
}

export const WHAT_IF_PRESETS: WhatIfPreset[] = [
  {
    id: 'drip_vs_flood',
    title: 'Use Drip Irrigation Instead of Flood',
    icon: '💧',
    description: 'Upgrade the active farm plot to 90%-efficient drip laterals directly at root zones.',
    stemConcept: 'Irrigation Efficiency (45% -> 90%) & Evapotranspiration',
    mutate: (cloned) => {
      cloned.farms = cloned.farms.map((f) =>
        f.id === cloned.selectedPlotId ? { ...f, irrigation: 'drip' } : f
      );
      return cloned;
    },
  },
  {
    id: 'millet_instead_of_rice',
    title: 'Grow Ragi (Millet) Instead of Rice',
    icon: '🪴',
    description: 'Replace high-water paddy (950 mm) with climate-resilient finger millet (350 mm).',
    stemConcept: 'Crop Water Depth & Drought Tolerance',
    mutate: (cloned) => {
      cloned.farms = cloned.farms.map((f) =>
        f.id === cloned.selectedPlotId ? { ...f, crop: 'ragi' } : f
      );
      return cloned;
    },
  },
  {
    id: 'increase_tank_capacity',
    title: 'Increase Overhead Water Tank Capacity',
    icon: '🗼',
    description: 'Add +100,000 L storage capacity to buffer dry intervals without pumping stress.',
    stemConcept: 'Hydrostatic Storage Volume (Cylinder V = πr²h)',
    mutate: (cloned) => {
      cloned.buildings.push({
        id: `whatif_tank_${Date.now()}`,
        name: 'Expanded Tank Module',
        type: 'water_tank_upgrade',
        tileX: 7,
        tileY: 29,
        terrainZone: 'midland_plain',
        costInr: 9500,
        dailyEnergyDemandKwh: 0,
        dailyWaterDemandL: 0,
        removable: true,
      });
      return cloned;
    },
  },
  {
    id: 'solar_pump',
    title: 'Install Solar-Powered Irrigation Pump',
    icon: '☀️',
    description: 'Add 2× 500W solar arrays and switch the active farm pump to solar DC power.',
    stemConcept: 'Photovoltaic Conversion & Grid Load Reduction',
    mutate: (cloned) => {
      cloned.resources.solarPanelsCount += 2;
      cloned.farms = cloned.farms.map((f) =>
        f.id === cloned.selectedPlotId ? { ...f, solarPumpEnabled: true } : f
      );
      cloned.buildings.push({
        id: `whatif_solar_${Date.now()}`,
        name: 'Solar Pump Array',
        type: 'solar_array',
        tileX: 22,
        tileY: 36,
        terrainZone: 'midland_plain',
        costInr: 12000,
        dailyEnergyDemandKwh: 0,
        dailyWaterDemandL: 0,
        removable: true,
      });
      return cloned;
    },
  },
  {
    id: 'rainwater_harvesting',
    title: 'Introduce Rainwater Harvesting Unit',
    icon: '🌧️',
    description: 'Capture rooftop & storm runoff (+450 kL/season simulated recharge).',
    stemConcept: 'Catchment Runoff = Area × Rainfall Depth',
    mutate: (cloned) => {
      cloned.resources.rainwaterHarvestingUnits += 1;
      cloned.buildings.push({
        id: `whatif_rwh_${Date.now()}`,
        name: 'Rainwater Harvester',
        type: 'rainwater_harvester',
        tileX: 16,
        tileY: 12,
        terrainZone: 'midland_plain',
        costInr: 8500,
        dailyEnergyDemandKwh: 0,
        dailyWaterDemandL: 0,
        removable: true,
      });
      return cloned;
    },
  },
  {
    id: 'reduce_cultivated_land',
    title: 'Reduce Cultivated Area (-0.5 Acre)',
    icon: '📏',
    description: 'Concentrate scarce water & manure on a smaller high-yield core plot.',
    stemConcept: 'Area Scaling & Resource Allocation Ratios',
    mutate: (cloned) => {
      cloned.farms = cloned.farms.map((f) =>
        f.id === cloned.selectedPlotId
          ? { ...f, areaAcres: Math.max(0.5, Number((f.areaAcres - 0.5).toFixed(1))) }
          : f
      );
      return cloned;
    },
  },
  {
    id: 'remove_trees_warning',
    title: 'Remove 4 Trees to Expand Farmland',
    icon: '🪓',
    description: 'Trade 4 shade trees for +0.4 acre farmland — inspect the biodiversity & erosion cost!',
    stemConcept: 'Ecosystem Balance, Soil Erosion & Carbon Cycle',
    mutate: (cloned) => {
      cloned.terrain.treeCount = Math.max(0, cloned.terrain.treeCount - 4);
      cloned.terrain.treesRemoved += 4;
      cloned.farms = cloned.farms.map((f) =>
        f.id === cloned.selectedPlotId
          ? { ...f, areaAcres: Number((f.areaAcres + 0.4).toFixed(1)) }
          : f
      );
      return cloned;
    },
  },
  {
    id: 'low_lying_house',
    title: 'Construct a House in Low-Lying Basin',
    icon: '🏘️',
    description: 'Place a new residence at simulated +0m low elevation — observe flood risk!',
    stemConcept: 'Elevation, Gravity Drainage & Waterlogging',
    mutate: (cloned) => {
      cloned.buildings.push({
        id: `whatif_house_${Date.now()}`,
        name: 'Low-Basin House',
        type: 'village_house',
        tileX: 28,
        tileY: 42,
        terrainZone: 'low_lying_basin',
        costInr: 15000,
        dailyEnergyDemandKwh: 1.2,
        dailyWaterDemandL: 550,
        removable: true,
      });
      return cloned;
    },
  },
  {
    id: 'diversify_two_crops',
    title: 'Introduce Two Different Crops (+Pulses)',
    icon: '🫘',
    description: 'Intercrop main grain with nitrogen-fixing pulses for soil & price protection.',
    stemConcept: 'Biological Nitrogen Fixation & Market Risk Reduction',
    mutate: (cloned) => {
      cloned.farms = cloned.farms.map((f) =>
        f.id === cloned.selectedPlotId
          ? { ...f, cropDiversified: true, secondaryCrop: 'pulses' }
          : f
      );
      return cloned;
    },
  },
];
