import { RICE_MILL_STATIONS, RiceMillStationId } from './FactoryInteractions';
import { RiceMillProductionInputs } from './ProductionCalculations';

export interface PersistedRiceMill3DState {
  id: 'current';
  visitedCount: number;
  lastVisitedAt: number;
  completedStationIds: RiceMillStationId[];
  missionCompleted: boolean;
  inputs: RiceMillProductionInputs;
  answerHistory: Array<{
    stationId: RiceMillStationId;
    correct: boolean;
    timestamp: number;
  }>;
  playerPosition: { x: number; z: number };
}

export function createDefaultRiceMill3DState(): PersistedRiceMill3DState {
  return {
    id: 'current',
    visitedCount: 0,
    lastVisitedAt: 0,
    completedStationIds: [],
    missionCompleted: false,
    inputs: {
      incomingPaddyKg: 500,
      impurityRatePct: 4,
      riceRecoveryRatePct: 65,
      huskSharePct: 20,
      packetSizeKg: 25,
      dispatchOrderPackets: 9,
      illustrativeEnergyRateInrPerKg: 1.8,
      illustrativeLabourCostInr: 650,
      illustrativeStorageTransportInr: 420,
      illustrativeSellingPriceInrPerKg: 48,
      illustrativePaddyCostInrPerKg: 22,
    },
    answerHistory: [],
    playerPosition: { x: -12.0, z: 7.5 },
  };
}

export function getNextMissionObjective(completedIds: RiceMillStationId[]) {
  return (
    RICE_MILL_STATIONS.find((st) => !completedIds.includes(st.id)) ??
    RICE_MILL_STATIONS[RICE_MILL_STATIONS.length - 1]
  );
}
