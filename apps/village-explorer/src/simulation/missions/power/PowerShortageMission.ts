import { MissionDefinition } from '../MissionContext';

export const POWER_SHORTAGE_MISSION: MissionDefinition = {
  id: 'power',
  scenario: 'power_shortage',
  icon: '⚡',
  xpReward: 120,
  title: {
    en: 'Mission 3: Village Power Shortage',
    hi: 'मिशन 3: गाँव बिजली संकट',
    kn: 'ಮಿಷನ್ 3: ಗ್ರಾಮ ವಿದ್ಯುತ್ ಕೊರತೆ',
  },
  objective: {
    en: 'Achieve positive daily energy balance (surplus ≥ 0 kWh/day) with Solar share ≥ 45%.',
    hi: 'दैनिक ऊर्जा संतुलन सकारात्मक (≥ 0 kWh/दिन) करें और सौर हिस्सेदारी ≥ 45% रखें।',
    kn: 'ದೈನಂದಿನ ವಿದ್ಯುತ್ ಸಮತೋಲನ ≥ 0 kWh ಮತ್ತು ಸೌರಶಕ್ತಿ ಪಾಲು ≥ 45% ಸಾಧಿಸಿ.',
  },
  situation: {
    en: 'Grid electricity supply dropped to 35% (5.6 kWh/day). Hospital, village homes, and irrigation pumps compete for limited power.',
    hi: 'ग्रिड बिजली आपूर्ति घटकर 35% (5.6 kWh/दिन) रह गई है। अस्पताल, घर और सिंचाई पंपों को पर्याप्त बिजली नहीं मिल पा रही है।',
    kn: 'ಗ್ರಿಡ್ ವಿದ್ಯುತ್ ಪೂರೈಕೆ 35% ಕ್ಕೆ ಇಳಿದಿದೆ. ಆಸ್ಪತ್ರೆ ಮತ್ತು ನೀರಾವರಿ ಪಂಪ್‌ಗಳಿಗೆ ವಿದ್ಯುತ್ ಕೊರತೆ ಉಂಟಾಗಿದೆ.',
  },
  mitraPrompt: {
    en: 'Your irrigation pump requires electricity, but the grid is down to 35%! How can solar panels and gravity storage solve this shortage?',
    hi: 'आपके पंप को बिजली चाहिए, पर ग्रिड बिजली केवल 35% है! सौर पैनल और गुरुत्वाकर्षण टंकी कैसे मदद कर सकते हैं?',
    kn: 'ನಿಮ್ಮ ಪಂಪ್‌ಗೆ ವಿದ್ಯುತ್ ಬೇಕು, ಆದರೆ ಗ್ರಿಡ್ ಶಕ್ತಿ 35% ಮಾತ್ರ ಇದೆ! ಸೌರ ಪ್ಯಾನಲ್‌ಗಳು ಹೇಗೆ ಸಹಾಯ ಮಾಡುತ್ತವೆ?',
  },
  triggerConditionDescription: {
    en: 'Triggered when village electrical demand exceeds degraded grid capacity.',
    hi: 'जब ग्रिड कटौती में ऊर्जा की माँग आपूर्ति से अधिक हो जाए।',
    kn: 'ವಿದ್ಯುತ್ ಬೇಡಿಕೆಯು ಸೀಮಿತ ಗ್ರಿಡ್ ಪೂರೈಕೆಯನ್ನು ಮೀರಿದಾಗ ಸಕ್ರಿಯವಾಗುತ್ತದೆ.',
  },
  educationalConcepts: ['Electricity', 'Energy Conversion', 'Renewable Solar Energy', 'Unit Multiplication'],
  recommendedActions: [
    {
      id: 'power_add_solar',
      label: {
        en: 'Install 2× 500W Solar Panel Units (+3.0 kWh/day)',
        hi: '2× 500W सौर पैनल लगाएँ (+3.0 kWh/दिन)',
        kn: '2× 500W ಸೌರ ಪ್ಯಾನಲ್ ಘಟಕ ಅಳವಡಿಸಿ (+3.0 kWh/ದಿನ)',
      },
      costNote: '₹24,000 • clean generation',
      apply: (state) => {
        const next = structuredClone(state);
        next.resources.solarPanelsCount += 2;
        next.buildings.push(
          {
            id: `solar_a_${Date.now()}`,
            name: 'Rooftop Solar Unit A',
            type: 'solar_array',
            tileX: 22,
            tileY: 36,
            terrainZone: 'midland_plain',
            costInr: 12000,
            dailyEnergyDemandKwh: 0,
            dailyWaterDemandL: 0,
            removable: true,
          },
          {
            id: `solar_b_${Date.now() + 1}`,
            name: 'Rooftop Solar Unit B',
            type: 'solar_array',
            tileX: 25,
            tileY: 36,
            terrainZone: 'midland_plain',
            costInr: 12000,
            dailyEnergyDemandKwh: 0,
            dailyWaterDemandL: 0,
            removable: true,
          }
        );
        return next;
      },
    },
    {
      id: 'power_solar_pump',
      label: {
        en: 'Switch Farm to High-Efficiency Solar Pump + Drip',
        hi: 'खेत में सोलर पंप और ड्रिप सिंचाई लगाएँ',
        kn: 'ಸೌರ ಪಂಪ್ ಮತ್ತು ಹನಿ ನೀರಾವರಿ ಅಳವಡಿಸಿ',
      },
      costNote: '₹11,000 • cuts grid pump load 65%',
      apply: (state) => {
        const next = structuredClone(state);
        next.farms = next.farms.map((f) =>
          f.id === next.selectedPlotId ? { ...f, solarPumpEnabled: true, irrigation: 'drip' } : f
        );
        return next;
      },
    },
  ],
  applyTriggerConditions: (state) => {
    const next = structuredClone(state);
    next.conditions.scenario = 'power_shortage';
    next.conditions.gridAvailabilityFactor = 0.35;
    next.conditions.rainfallMm = 140;
    next.conditions.marketPriceMultiplier = 1.0;
    return next;
  },
  evaluateSuccess: (_state, sim) => {
    const balanceOk = sim.energy.deficitOrSurplusKwhPerDay >= 0;
    const solarOk = sim.energy.solarSharePct >= 45;
    const pct = (balanceOk ? 60 : 25) + (solarOk ? 40 : Math.min(35, sim.energy.solarSharePct));
    return {
      passed: balanceOk && solarOk,
      progressPct: Math.min(100, Math.round(pct)),
      statusMessage:
        balanceOk && solarOk
          ? `Energy resilient! Solar supplies ${sim.energy.solarSharePct}% of village energy cleanly.`
          : `Energy balance: ${sim.energy.deficitOrSurplusKwhPerDay >= 0 ? '+' : ''}${sim.energy.deficitOrSurplusKwhPerDay} kWh/day (Solar: ${sim.energy.solarSharePct}%). Add solar arrays or solar pump!`,
    };
  },
  buildContextualQuestion: (state, sim) => {
    const panels = state.resources.solarPanelsCount + state.buildings.filter((b) => b.type === 'solar_array').length;
    const expectedKwh = Number((panels * 1.5).toFixed(1));
    return {
      id: `q_power_${panels}`,
      type: 'numeric',
      concept: 'solar_energy_unit_conversion',
      prompt: {
        en: `Your village currently has ${panels} solar unit(s), each generating 1.5 kWh/day under simulated sunlight. How many total kWh of solar electricity do they generate per day?`,
        hi: `आपके गाँव में अभी ${panels} सौर इकाइयाँ हैं, और प्रत्येक 1.5 kWh/दिन बिजली बनाती है। प्रतिदिन कुल कितने kWh सौर बिजली बनेगी?`,
        kn: `ನಿಮ್ಮ ಗ್ರಾಮದಲ್ಲಿ ${panels} ಸೌರ ಘಟಕಗಳಿದ್ದು, ಪ್ರತಿಯೊಂದೂ ದಿನಕ್ಕೆ 1.5 kWh ಉತ್ಪಾದಿಸುತ್ತದೆ. ದಿನಕ್ಕೆ ಒಟ್ಟು ಎಷ್ಟು kWh ವಿದ್ಯುತ್ ಉತ್ಪಾದನೆಯಾಗುತ್ತದೆ?`,
      },
      numericAnswer: expectedKwh,
      tolerance: 0.2,
      unit: 'kWh',
      hint: {
        en: `Multiply ${panels} × 1.5 kWh/day. Notice that current total demand is ${sim.energy.totalDemandKwhPerDay} kWh/day.`,
        hi: `${panels} × 1.5 kWh/दिन को गुणा करें।`,
        kn: `${panels} × 1.5 ಗುಣಿಸಿ.`,
      },
      explanation: {
        en: `${panels} units × 1.5 kWh/unit = ${expectedKwh} kWh/day! Solar arrays convert sunlight directly into DC electrical energy via the photovoltaic effect.`,
        hi: `${panels} × 1.5 = ${expectedKwh} kWh/दिन सौर ऊर्जा प्राप्त होती है।`,
        kn: `${panels} × 1.5 = ${expectedKwh} kWh/ದಿನ ಸೌರ ಶಕ್ತಿ ಉತ್ಪಾದನೆಯಾಗುತ್ತದೆ.`,
      },
    };
  },
};
