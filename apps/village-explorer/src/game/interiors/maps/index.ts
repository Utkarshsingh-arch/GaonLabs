import { registerInteriorDefinition } from '../core/InteriorRegistry';
import { RICE_MILL_INTERIOR } from './RiceMillMap';
import { WATER_TREATMENT_INTERIOR } from './WaterTreatmentMap';
import { POWER_STATION_INTERIOR } from './PowerStationMap';
import { AGRI_RESEARCH_INTERIOR } from './AgriculturalResearchMap';
import { DAIRY_PLANT_INTERIOR } from './DairyPlantMap';
import { TEXTILE_FACTORY_INTERIOR } from './TextileFactoryMap';
import { CONSTRUCTION_SITE_INTERIOR } from './ConstructionSiteMap';

let initialized = false;

/**
 * Registers all 7 complete playable 2.5D Isometric Facility Worlds once cleanly.
 */
export function ensureInteriorsRegistered(): void {
  if (initialized) return;
  initialized = true;

  registerInteriorDefinition(RICE_MILL_INTERIOR);
  registerInteriorDefinition(WATER_TREATMENT_INTERIOR);
  registerInteriorDefinition(POWER_STATION_INTERIOR);
  registerInteriorDefinition(AGRI_RESEARCH_INTERIOR);
  registerInteriorDefinition(DAIRY_PLANT_INTERIOR);
  registerInteriorDefinition(TEXTILE_FACTORY_INTERIOR);
  registerInteriorDefinition(CONSTRUCTION_SITE_INTERIOR);
}
