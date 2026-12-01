import { CROP_SPECS } from '../../cropsAndCosts';
import { MissionDefinition } from '../MissionContext';

export const DROUGHT_MISSION: MissionDefinition = {
  id: 'drought',
  scenario: 'drought',
  icon: '🌵',
  xpReward: 120,
  title: {
    en: 'Mission 1: Drought & Water Shortage',
    hi: 'मिशन 1: सूखा और जल संकट',
    kn: 'ಮಿಷನ್ 1: ಬರಗಾಲ ಮತ್ತು ನೀರಿನ ಕೊರತೆ',
  },
  objective: {
    en: 'Eliminate the seasonal water deficit and keep irrigation efficiency ≥ 65%.',
    hi: 'मौसमी जल कमी समाप्त करें और सिंचाई दक्षता ≥ 65% रखें।',
    kn: 'ನೀರಿನ ಕೊರತೆಯನ್ನು ನಿವಾರಿಸಿ ಮತ್ತು ನೀರಾವರಿ ದಕ್ಷತೆಯನ್ನು ≥ 65% ಇರಿಸಿ.',
  },
  situation: {
    en: 'Seasonal rainfall fell sharply from 140 mm to 58 mm (~41% of normal), shrinking open well & pond recharge while farm irrigation demand exceeds supply.',
    hi: 'मौसमी वर्षा 140 मिमी से घटकर 58 मिमी (~41%) रह गई है। कुएँ और तालाब का जल स्तर कम होने से खेत की माँग आपूर्ति से अधिक हो गई है।',
    kn: 'ಮಳೆಯು 140 ಮಿಮೀ ನಿಂದ 58 ಮಿಮೀ ಗೆ ಇಳಿದಿದ್ದು, ಬಾವಿ ಮತ್ತು ಕೆರೆಯ ನೀರು ಕಡಿಮೆಯಾಗಿದೆ.',
  },
  mitraPrompt: {
    en: 'Your village received less rainfall this season! What could you do to protect your crops? Which irrigation system cuts evaporation & runoff waste?',
    hi: 'इस मौसम में कम बारिश हुई है! फसलों को बचाने के लिए आप क्या करेंगे? कौन-सी सिंचाई विधि पानी की बर्बादी सबसे कम करती है?',
    kn: 'ಈ ಋತುವಿನಲ್ಲಿ ಮಳೆ ಕಡಿಮೆಯಾಗಿದೆ! ಬೆಳೆಗಳನ್ನು ರಕ್ಷಿಸಲು ನೀವು ಏನು ಮಾಡಬಹುದು? ಯಾವ ನೀರಾವರಿ ಪದ್ಧತಿ ನೀರನ್ನು ಉಳಿಸುತ್ತದೆ?',
  },
  triggerConditionDescription: {
    en: 'Relevant whenever cultivated farms depend on rainfall/wells; simulates a 59% drop in rainfall.',
    hi: 'जब खेत वर्षा और कुएँ पर निर्भर हों तब यह सूखा परिदृश्य सक्रिय होता है।',
    kn: 'ಕೃಷಿ ಭೂಮಿಯು ಮಳೆ ಮತ್ತು ಬಾವಿಯನ್ನು ಅವಲಂಬಿಸಿರುವಾಗ ಬರಗಾಲದ ಸನ್ನಿವೇಶ ಸಕ್ರಿಯವಾಗುತ್ತದೆ.',
  },
  educationalConcepts: ['Percentages', 'Ratios', 'Water Volume', 'Fluid Mechanics', 'Water Conservation'],
  recommendedActions: [
    {
      id: 'drought_switch_drip',
      label: {
        en: 'Convert Village Farms to Drip Irrigation (90% eff.)',
        hi: 'गाँव के खेतों में ड्रिप सिंचाई लगाएँ (90% दक्षता)',
        kn: 'ಗ್ರಾಮದ ಜಮೀನುಗಳಿಗೆ ಹನಿ ನೀರಾವರಿ (Drip) ಅಳವಡಿಸಿ',
      },
      costNote: '₹16,000/acre setup',
      apply: (state) => {
        const next = structuredClone(state);
        next.farms = next.farms.map((f) => ({ ...f, irrigation: 'drip' }));
        return next;
      },
    },
    {
      id: 'drought_switch_ragi',
      label: {
        en: 'Switch High-Water Crops to Ragi (Finger Millet)',
        hi: 'कम पानी वाली फसल रागी (बाजरा) चुनें',
        kn: 'ಕಡಿಮೆ ನೀರಿನ ರಾಗಿ ಬೆಳೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
      },
      costNote: 'Cuts water need ~63%',
      apply: (state) => {
        const next = structuredClone(state);
        next.farms = next.farms.map((f) =>
          f.crop === 'rice' || f.id === next.selectedPlotId ? { ...f, crop: 'ragi' } : f
        );
        return next;
      },
    },
    {
      id: 'drought_add_rwh',
      label: {
        en: 'Build Rainwater Harvesting & Recharge Unit',
        hi: 'वर्षा जल संचयन एवं रिचार्ज इकाई बनाएँ',
        kn: 'ಮಳೆನೀರು ಕೊಯ್ಲು ಘಟಕ ನಿರ್ಮಿಸಿ',
      },
      costNote: '₹8,500 one-time',
      apply: (state) => {
        const next = structuredClone(state);
        next.resources.rainwaterHarvestingUnits += 1;
        next.buildings.push({
          id: `rwh_${Date.now()}`,
          name: 'Rainwater Harvesting Unit',
          type: 'rainwater_harvester',
          tileX: 19,
          tileY: 16,
          terrainZone: 'midland_plain',
          costInr: 8500,
          dailyEnergyDemandKwh: 0,
          dailyWaterDemandL: 0,
          removable: true,
        });
        return next;
      },
    },
    {
      id: 'drought_reduce_area',
      label: {
        en: 'Adjust Cultivated Area (-0.5 Acre Conserve)',
        hi: 'खेती का क्षेत्रफल कम करें (-0.5 एकड़)',
        kn: 'ಬೆಳೆ ವಿಸ್ತೀರ್ಣವನ್ನು ಕಡಿಮೆ ಮಾಡಿ (-0.5 ಎಕರೆ)',
      },
      costNote: 'Saves water & input cost',
      apply: (state) => {
        const next = structuredClone(state);
        next.farms = next.farms.map((f) =>
          f.id === next.selectedPlotId
            ? { ...f, areaAcres: Math.max(0.5, Number((f.areaAcres - 0.5).toFixed(1))) }
            : f
        );
        return next;
      },
    },
  ],
  applyTriggerConditions: (state) => {
    const next = structuredClone(state);
    next.conditions.scenario = 'drought';
    next.conditions.rainfallMm = 58;
    next.conditions.temperatureC = 35;
    next.conditions.gridAvailabilityFactor = 1.0;
    next.conditions.marketPriceMultiplier = 1.0;
    return next;
  },
  evaluateSuccess: (_state, sim) => {
    const surplusOk = sim.water.deficitOrSurplusL >= 0;
    const effOk = sim.water.irrigationEfficiencyPct >= 65;
    const progressPct = (surplusOk ? 60 : Math.min(50, Math.round((sim.water.availableWaterL / Math.max(1, sim.water.estimatedDemandL)) * 50))) + (effOk ? 40 : 15);
    return {
      passed: surplusOk && effOk,
      progressPct: Math.min(100, progressPct),
      statusMessage:
        surplusOk && effOk
          ? 'Water balance restored! Irrigation efficiency is high enough to survive the drought.'
          : surplusOk
          ? `Water supply covers demand, but raise irrigation efficiency (${sim.water.irrigationEfficiencyPct}% -> 65%+).`
          : `Water deficit of ${Math.abs(Math.round(sim.water.deficitOrSurplusL / 1000)).toLocaleString()} kL remains. Try drip irrigation or low-water crops like Ragi.`,
    };
  },
  buildContextualQuestion: (state, _sim) => {
    const farm = state.farms.find((f) => f.id === state.selectedPlotId) || state.farms[0];
    const currentCrop = CROP_SPECS[farm.crop];
    const savedPct = 50; // Flood 45% -> Drip 90% reduces gross irrigation input by 50%
    return {
      id: `q_drought_${farm.crop}_${farm.irrigation}`,
      type: 'numeric',
      concept: 'irrigation_water_percentage',
      prompt: {
        en: `Your ${farm.areaAcres}-acre ${currentCrop.name} farm switches from Flood (45% efficiency) to Drip irrigation (90% efficiency). By what percentage (%) does gross irrigation water demand decrease?`,
        hi: `आपका ${farm.areaAcres} एकड़ का खेत बहाव (45% दक्षता) से ड्रिप सिंचाई (90% दक्षता) अपनाता है। कुल जल माँग में कितने प्रतिशत (%) की कमी आती है?`,
        kn: `ನಿಮ್ಮ ${farm.areaAcres} ಎಕರೆ ಜಮೀನು ಕಾಲುವೆ (45%) ದಿಂದ ಹನಿ ನೀರಾವರಿಗೆ (90%) ಬದಲಾದರೆ, ನೀರಿನ ಅಗತ್ಯವು ಎಷ್ಟು ಶೇಕಡಾ (%) ಕಡಿಮೆಯಾಗುತ್ತದೆ?`,
      },
      numericAnswer: savedPct,
      tolerance: 1,
      unit: '%',
      hint: {
        en: 'At 90% efficiency vs 45% efficiency, efficiency doubles (2×), so water needed becomes half (1/2 = 50% less).',
        hi: 'दक्षता 45% से दोगुनी होकर 90% हो गई है, इसलिए आवश्यक पानी ठीक आधा (50% कम) हो जाता है।',
        kn: 'ದಕ್ಷತೆಯು 45% ರಿಂದ 90% ಕ್ಕೆ ದ್ವಿಗುಣಗೊಂಡಿರುವುದರಿಂದ, ನೀರಿನ ಅಗತ್ಯ ಅರ್ಧದಷ್ಟು (50%) ಕಡಿಮೆಯಾಗುತ್ತದೆ.',
      },
      explanation: {
        en: 'Gross Water = Net Water / Efficiency. Doubling efficiency from 0.45 to 0.90 cuts gross water in half — saving 50%!',
        hi: 'कुल पानी = आवश्यक पानी ÷ दक्षता। दक्षता 0.45 से 0.90 होने पर पानी की खपत आधी (50% बचत) हो जाती है।',
        kn: 'ದಕ್ಷತೆಯನ್ನು 0.45 ರಿಂದ 0.90 ಕ್ಕೆ ದ್ವಿಗುಣಗೊಳಿಸುವುದರಿಂದ ನೀರಿನ ಬಳಕೆ ಅರ್ಧದಷ್ಟು (50% ಉಳಿತಾಯ) ಕಡಿಮೆಯಾಗುತ್ತದೆ.',
      },
    };
  },
};
