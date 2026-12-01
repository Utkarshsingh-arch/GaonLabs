/**
 * Pure deterministic educational calculations for "PROCESS TODAY'S PADDY ORDER".
 * All rates, recovery percentages, and unit costs are clearly designated as
 * illustrative educational parameters rather than real-time regional market standards.
 */
export interface RiceMillProductionInputs {
  incomingPaddyKg: number; // Default demonstration batch: 500 kg
  impurityRatePct: number; // Illustrative impurity fraction removed in cleaning: 4%
  riceRecoveryRatePct: number; // Editable educational demonstration rate: 65% -> 325 kg
  huskSharePct: number; // Illustrative husk byproduct: 20%
  packetSizeKg: number; // Configurable packet/bag size (5, 10, 25, 50 kg)
  dispatchOrderPackets: number; // Customer order packets to ship
  illustrativeEnergyRateInrPerKg: number;
  illustrativeLabourCostInr: number;
  illustrativeStorageTransportInr: number;
  illustrativeSellingPriceInrPerKg: number;
  illustrativePaddyCostInrPerKg: number;
}

export interface RiceMillProductionReport {
  incomingPaddyKg: number;
  incomingPaddyGrams: number;
  impuritiesRemovedKg: number;
  cleanPaddyKg: number;
  estimatedRiceOutputKg: number;
  huskByproductKg: number;
  branAndLossesKg: number;
  packetSizeKg: number;
  packetsProduced: number;
  remainderLooseKg: number;
  dispatchedPackets: number;
  remainingStockPackets: number;
  paddyPurchaseCostInr: number;
  energyCostInr: number;
  labourCostInr: number;
  packagingMaterialCostInr: number;
  storageTransportCostInr: number;
  estimatedTotalCostInr: number;
  illustrativeRevenueInr: number;
  estimatedProfitOrLossInr: number;
  energyUsedKwh: number;
  isEducationalModelNotice: string;
}

export const DEFAULT_RICE_MILL_INPUTS: RiceMillProductionInputs = {
  incomingPaddyKg: 500,
  impurityRatePct: 4,
  riceRecoveryRatePct: 65,
  huskSharePct: 20,
  packetSizeKg: 25,
  dispatchOrderPackets: 10,
  illustrativeEnergyRateInrPerKg: 1.8,
  illustrativeLabourCostInr: 650,
  illustrativeStorageTransportInr: 420,
  illustrativeSellingPriceInrPerKg: 48,
  illustrativePaddyCostInrPerKg: 22,
};

export function calculateRiceMillProduction(
  partial?: Partial<RiceMillProductionInputs>
): RiceMillProductionReport {
  const cfg: RiceMillProductionInputs = { ...DEFAULT_RICE_MILL_INPUTS, ...partial };

  const incomingPaddyKg = Math.max(50, Math.round(cfg.incomingPaddyKg));
  const incomingPaddyGrams = incomingPaddyKg * 1000;

  const impurityPct = Math.min(20, Math.max(0, cfg.impurityRatePct));
  const recoveryPct = Math.min(75, Math.max(40, cfg.riceRecoveryRatePct));
  const huskPct = Math.min(28, Math.max(10, cfg.huskSharePct));

  const impuritiesRemovedKg = Math.round((incomingPaddyKg * impurityPct) / 100);
  const cleanPaddyKg = Math.max(0, incomingPaddyKg - impuritiesRemovedKg);

  // Core educational demonstration equation: 500 kg * 65% = 325 kg
  const estimatedRiceOutputKg = Math.round((incomingPaddyKg * recoveryPct) / 100);
  const huskByproductKg = Math.round((incomingPaddyKg * huskPct) / 100);
  const branAndLossesKg = Math.max(
    0,
    incomingPaddyKg - estimatedRiceOutputKg - huskByproductKg - impuritiesRemovedKg
  );

  const packetSizeKg = Math.max(1, Math.round(cfg.packetSizeKg));
  const packetsProduced = Math.floor(estimatedRiceOutputKg / packetSizeKg);
  const remainderLooseKg = estimatedRiceOutputKg % packetSizeKg;

  const dispatchedPackets = Math.min(
    packetsProduced,
    Math.max(0, Math.round(cfg.dispatchOrderPackets))
  );
  const remainingStockPackets = Math.max(0, packetsProduced - dispatchedPackets);

  // Illustrative educational cost & margin breakdown (clearly labelled)
  const energyUsedKwh = Math.round(incomingPaddyKg * 0.14 * 10) / 10;
  const paddyPurchaseCostInr = Math.round(incomingPaddyKg * cfg.illustrativePaddyCostInrPerKg);
  const energyCostInr = Math.round(incomingPaddyKg * cfg.illustrativeEnergyRateInrPerKg);
  const labourCostInr = Math.round(cfg.illustrativeLabourCostInr);
  const packagingMaterialCostInr = packetsProduced * 14; // Illustrative jute/woven bag cost
  const storageTransportCostInr = Math.round(cfg.illustrativeStorageTransportInr);

  const processingCostInr = energyCostInr + labourCostInr + packagingMaterialCostInr + storageTransportCostInr;
  const estimatedTotalCostInr = paddyPurchaseCostInr + processingCostInr;

  const illustrativeRevenueInr = Math.round(
    estimatedRiceOutputKg * cfg.illustrativeSellingPriceInrPerKg
  );
  const estimatedProfitOrLossInr = illustrativeRevenueInr - estimatedTotalCostInr;

  return {
    incomingPaddyKg,
    incomingPaddyGrams,
    impuritiesRemovedKg,
    cleanPaddyKg,
    estimatedRiceOutputKg,
    huskByproductKg,
    branAndLossesKg,
    packetSizeKg,
    packetsProduced,
    remainderLooseKg,
    dispatchedPackets,
    remainingStockPackets,
    paddyPurchaseCostInr,
    energyCostInr,
    labourCostInr,
    packagingMaterialCostInr,
    storageTransportCostInr,
    estimatedTotalCostInr,
    illustrativeRevenueInr,
    estimatedProfitOrLossInr,
    energyUsedKwh,
    isEducationalModelNotice:
      'All recovery rates (default 65%), costs, and selling prices shown here are editable illustrative educational values, not real-time local market quotes.',
  };
}
