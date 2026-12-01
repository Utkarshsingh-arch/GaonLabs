import { CrisisMissionId, MissionDefinition } from './MissionContext';
import { DROUGHT_MISSION } from './drought/DroughtMission';
import { FLOOD_MISSION } from './flood/FloodMission';
import { POWER_SHORTAGE_MISSION } from './power/PowerShortageMission';
import { MARKET_CRASH_MISSION } from './market/MarketCrashMission';

export const MISSION_REGISTRY: Record<CrisisMissionId, MissionDefinition> = {
  drought: DROUGHT_MISSION,
  flood: FLOOD_MISSION,
  power: POWER_SHORTAGE_MISSION,
  market: MARKET_CRASH_MISSION,
};

export const ALL_MISSIONS: MissionDefinition[] = [
  DROUGHT_MISSION,
  FLOOD_MISSION,
  POWER_SHORTAGE_MISSION,
  MARKET_CRASH_MISSION,
];
