import { CROP_SPECS } from '../../cropsAndCosts';
import { MissionDefinition } from '../MissionContext';

export const MARKET_CRASH_MISSION: MissionDefinition = {
  id: 'market',
  scenario: 'market_crash',
  icon: '📉',
  xpReward: 120,
  title: {
    en: 'Mission 4: Market Price Crash',
    hi: 'मिशन 4: कृषि बाज़ार मूल्य गिरावट',
    kn: 'ಮಿಷನ್ 4: ಕೃಷಿ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಕುಸಿತ',
  },
  objective: {
    en: 'Protect farm economics to achieve net profit ≥ ₹3,000 despite the 38% market price drop.',
    hi: '38% मूल्य गिरावट के बावजूद शुद्ध लाभ ≥ ₹3,000 तक पहुँचाएँ।',
    kn: '38% ಬೆಲೆ ಕುಸಿತದ ನಡುವೆಯೂ ನಿವ್ವಳ ಲಾಭವನ್ನು ≥ ₹3,000 ಕ್ಕೆ ತಲುಪಿಸಿ.',
  },
  situation: {
    en: 'An oversupply at the regional mandi causes crop selling prices to plunge by 38%. Hidden transport & middlemen costs push single-crop farms toward loss.',
    hi: 'मंडी में अधिक आवक के कारण फसल का विक्रय मूल्य 38% गिर गया है। परिवहन और भंडारण खर्च से मुनाफा खतरे में है।',
    kn: 'ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಬೆಳೆ ಬೆಲೆ 38% ಕುಸಿದಿದೆ. ಸಾಗಣೆ ಮತ್ತು ಸಂಗ್ರಹಣೆ ವೆಚ್ಚದಿಂದ ಲಾಭ ಕಡಿಮೆಯಾಗಿದೆ.',
  },
  mitraPrompt: {
    en: 'Crop market prices fell by 38%! Can crop diversification and cooperative grain storage protect village farmers from losses?',
    hi: 'फसल के दाम 38% गिर गए हैं! क्या बहु-फसल खेती और सहकारी भंडारण किसानों को नुकसान से बचा सकते हैं?',
    kn: 'ಬೆಳೆ ಬೆಲೆ 38% ಕುಸಿದಿದೆ! ಬೆಳೆ ವೈವಿಧ್ಯೀಕರಣ ಮತ್ತು ಸಹಕಾರಿ ಗೋದಾಮು ಹೇಗೆ ರಕ್ಷಣೆ ನೀಡುತ್ತವೆ?',
  },
  triggerConditionDescription: {
    en: 'Simulates a 38% drop in farmgate selling prices while keeping input & hidden costs active.',
    hi: 'उत्पादन एवं छिपे खर्चों के साथ फसल मूल्य में 38% गिरावट का अनुकरण।',
    kn: 'ಬೆಲೆ 38% ಕುಸಿದಾಗ ವೆಚ್ಚ ಮತ್ತು ಆದಾಯದ ಲೆಕ್ಕಾಚಾರವನ್ನು ಪರಿಶೀಲಿಸುತ್ತದೆ.',
  },
  educationalConcepts: ['Profit & Loss', 'Percentages', 'Revenue vs Expenditure', 'Crop Diversification', 'Storage Economics'],
  recommendedActions: [
    {
      id: 'market_diversify',
      label: {
        en: 'Diversify Farm: Mix High-Value Pulses with Main Crop',
        hi: 'बहु-फसल: मुख्य फसल के साथ दालें (Pulses) उगाएँ',
        kn: 'ಬೆಳೆ ವೈವಿಧ್ಯೀಕರಣ: ಬೇಳೆಕಾಳುಗಳನ್ನು ಮಿಶ್ರಣ ಮಾಡಿ',
      },
      costNote: '+16% price resilience & N₂ soil boost',
      apply: (state) => {
        const next = structuredClone(state);
        next.farms = next.farms.map((f) =>
          f.id === next.selectedPlotId
            ? { ...f, cropDiversified: true, secondaryCrop: 'pulses' }
            : f
        );
        return next;
      },
    },
    {
      id: 'market_grain_storage',
      label: {
        en: 'Use Cooperative Grain Store (Wait for Better Price)',
        hi: 'सहकारी अनाज भंडारण का उपयोग करें',
        kn: 'ಸಹಕಾರಿ ಧಾನ್ಯ ಗೋದಾಮು ಬಳಸಿ',
      },
      costNote: '₹7,500 store • +18% recovery buffer',
      apply: (state) => {
        const next = structuredClone(state);
        next.farms = next.farms.map((f) =>
          f.id === next.selectedPlotId ? { ...f, storeHarvestForLater: true } : f
        );
        if (!next.buildings.some((b) => b.type === 'grain_storage')) {
          next.buildings.push({
            id: `store_${Date.now()}`,
            name: 'Cooperative Grain Store',
            type: 'grain_storage',
            tileX: 34,
            tileY: 44,
            terrainZone: 'midland_plain',
            costInr: 7500,
            dailyEnergyDemandKwh: 0.4,
            dailyWaterDemandL: 0,
            removable: true,
          });
        }
        return next;
      },
    },
    {
      id: 'market_switch_pulses',
      label: {
        en: 'Switch Selected Plot to High-Margin Pulses / Vegetables',
        hi: 'कम लागत और अधिक लाभ वाली दालें/सब्ज़ी चुनें',
        kn: 'ಹೆಚ್ಚು ಲಾಭದಾಯಕ ಬೇಳೆ/ತರಕಾರಿ ಬೆಳೆ ಆಯ್ಕೆಮಾಡಿ',
      },
      costNote: 'Lower fertilizer cost + resilient value',
      apply: (state) => {
        const next = structuredClone(state);
        next.farms = next.farms.map((f) =>
          f.id === next.selectedPlotId ? { ...f, crop: 'pulses' } : f
        );
        return next;
      },
    },
  ],
  applyTriggerConditions: (state) => {
    const next = structuredClone(state);
    next.conditions.scenario = 'market_crash';
    next.conditions.marketPriceMultiplier = 0.62;
    next.conditions.rainfallMm = 140;
    next.conditions.gridAvailabilityFactor = 1.0;
    return next;
  },
  evaluateSuccess: (_state, sim) => {
    const profit = sim.economy.netProfitOrLossInr;
    const passed = profit >= 3000;
    const progressPct = passed ? 100 : Math.max(10, Math.min(92, Math.round(((profit + 8000) / 11000) * 100)));
    return {
      passed,
      progressPct,
      statusMessage: passed
        ? `Farm stays profitable (+₹${profit.toLocaleString()}) even during a market crash through diversification & storage!`
        : `Projected net result: ${profit >= 0 ? `₹${profit.toLocaleString()}` : `-₹${Math.abs(profit).toLocaleString()}`} (target ≥ ₹3,000). Diversify crops or use storage!`,
    };
  },
  buildContextualQuestion: (state, sim) => {
    const farmSummary = sim.farmBreakdowns[0];
    const farm = state.farms[0];
    const spec = CROP_SPECS[farm.crop];
    const rev = farmSummary?.estimatedRevenueInr ?? 20000;
    const opPlusHidden = (farmSummary?.operatingCostInr ?? 12000) + (farmSummary?.hiddenCostsInr ?? 3000);
    const net = rev - opPlusHidden;
    return {
      id: `q_market_${rev}_${opPlusHidden}`,
      type: 'numeric',
      concept: 'profit_loss_hidden_costs',
      prompt: {
        en: `For your ${spec.name} harvest, seasonal revenue is ₹${rev.toLocaleString()} and total operating + hidden transport/storage cost is ₹${opPlusHidden.toLocaleString()}. Calculate net profit (₹):`,
        hi: `आपकी ${spec.name} उपज से कुल आय ₹${rev.toLocaleString()} है तथा संचालन व छिपे खर्च ₹${opPlusHidden.toLocaleString()} हैं। शुद्ध लाभ (₹) कितना होगा?`,
        kn: `ನಿಮ್ಮ ${spec.name} ಬೆಳೆಯ ಆದಾಯ ₹${rev.toLocaleString()} ಮತ್ತು ಒಟ್ಟು ವೆಚ್ಚ ₹${opPlusHidden.toLocaleString()}. ನಿವ್ವಳ ಲಾಭ (₹) ಎಷ್ಟು?`,
      },
      numericAnswer: net,
      tolerance: 5,
      unit: '₹',
      hint: {
        en: `Net Profit = Revenue − Total Operating & Hidden Expenses = ₹${rev} − ₹${opPlusHidden}.`,
        hi: `शुद्ध लाभ = आय − कुल खर्च = ₹${rev} − ₹${opPlusHidden}।`,
        kn: `ನಿವ್ವಳ ಲಾಭ = ಆದಾಯ − ಒಟ್ಟು ವೆಚ್ಚ = ₹${rev} − ₹${opPlusHidden}.`,
      },
      explanation: {
        en: `Always include hidden costs (transport, storage, packaging, maintenance) alongside seeds and labour to compute true Profit = ₹${net.toLocaleString()}.`,
        hi: 'सही लाभ जानने के लिए बीज व मजदूरी के साथ परिवहन और भंडारण जैसे छिपे खर्च भी जोड़ने ज़रूरी हैं।',
        kn: 'ನಿಜವಾದ ಲಾಭವನ್ನು ಲೆಕ್ಕಹಾಕಲು ಸಾಗಣೆ ಮತ್ತು ಸಂಗ್ರಹಣೆಯಂತಹ ಗುಪ್ತ ವೆಚ್ಚಗಳನ್ನು ಸಹ ಸೇರಿಸಬೇಕು.',
      },
    };
  },
};
