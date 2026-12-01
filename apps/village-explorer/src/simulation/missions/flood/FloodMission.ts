import { MissionDefinition } from '../MissionContext';

export const FLOOD_MISSION: MissionDefinition = {
  id: 'flood',
  scenario: 'flood',
  icon: '🌊',
  xpReward: 120,
  title: {
    en: 'Mission 2: Heavy Rainfall & Flooding',
    hi: 'मिशन 2: भारी वर्षा और बाढ़ प्रबंधन',
    kn: 'ಮಿಷನ್ 2: ಭಾರಿ ಮಳೆ ಮತ್ತು ಪ್ರವಾಹ ನಿರ್ವಹಣೆ',
  },
  objective: {
    en: 'Bring simulated waterlogging risk below 35% and drainage score to ≥ 70%.',
    hi: 'जलभराव जोखिम को 35% से कम करें और जल निकासी स्कोर ≥ 70% तक पहुँचाएँ।',
    kn: 'ಜಲಾವೃತ ಅಪಾಯವನ್ನು 35% ಕ್ಕಿಂತ ಕಡಿಮೆ ಮಾಡಿ ಮತ್ತು ಒಳಚರಂಡಿ ಸ್ಕೋರ್ ≥ 70% ತಲುಪಿಸಿ.',
  },
  situation: {
    en: 'An intense monsoon cloudburst brings 255 mm simulated rainfall. Water accumulates in low-lying southern basin plots and threatens crops with root waterlogging.',
    hi: 'तेज़ मानसूनी बारिश (255 मिमी) के कारण निचले इलाकों में पानी भरने लगा है और फसलों की जड़ों के सड़ने का खतरा बढ़ गया है।',
    kn: 'ಭಾರಿ ಮಳೆಯಿಂದಾಗಿ (255 ಮಿಮೀ) ತಗ್ಗು ಪ್ರದೇಶಗಳಲ್ಲಿ ನೀರು ನಿಂತು ಬೆಳೆಗಳಿಗೆ ಜಲಾವೃತ ಅಪಾಯ ಎದುರಾಗಿದೆ.',
  },
  mitraPrompt: {
    en: 'Why does rainwater collect in lower village areas? Where should we build drainage channels and rainwater harvesting pits?',
    hi: 'बारिश का पानी निचले क्षेत्रों में ही क्यों जमा होता है? हमें जल निकासी नालियाँ कहाँ बनानी चाहिए?',
    kn: 'ಮಳೆನೀರು ತಗ್ಗು ಪ್ರದೇಶಗಳಲ್ಲಿ ಏಕೆ ಸಂಗ್ರಹವಾಗುತ್ತದೆ? ನಾವು ಒಳಚರಂಡಿ ಕಾಲುವೆಗಳನ್ನು ಎಲ್ಲಿ ನಿರ್ಮಿಸಬೇಕು?',
  },
  triggerConditionDescription: {
    en: 'Evaluates simulated relative elevation, low-lying placements, and drainage channel count.',
    hi: 'सापेक्ष ऊँचाई, निचले घरों व नालियों की संख्या के आधार पर सक्रिय।',
    kn: 'ಗ್ರಾಮದ ಸಾಪೇಕ್ಷ ಎತ್ತರ ಮತ್ತು ಒಳಚರಂಡಿ ಮಾರ್ಗಗಳನ್ನು ಆಧರಿಸಿ ಸಕ್ರಿಯವಾಗುತ್ತದೆ.',
  },
  educationalConcepts: ['Gravity', 'Relative Elevation & Slope', 'Drainage Geometry', 'Soil Erosion'],
  recommendedActions: [
    {
      id: 'flood_add_drainage',
      label: {
        en: 'Construct Stone-Lined Drainage Channel',
        hi: 'पत्थर की जल निकासी नाली (Drainage Channel) बनाएँ',
        kn: 'ಒಳಚರಂಡಿ ಕಾಲುವೆ (Drainage Channel) ನಿರ್ಮಿಸಿ',
      },
      costNote: '₹5,500 • -20% waterlogging',
      apply: (state) => {
        const next = structuredClone(state);
        next.terrain.drainageChannels += 1;
        next.buildings.push({
          id: `drain_${Date.now()}`,
          name: 'Drainage Channel',
          type: 'drainage_channel',
          tileX: 28,
          tileY: 36,
          terrainZone: 'low_lying_basin',
          costInr: 5500,
          dailyEnergyDemandKwh: 0,
          dailyWaterDemandL: 0,
          removable: true,
        });
        return next;
      },
    },
    {
      id: 'flood_contour_bunding',
      label: {
        en: 'Add Contour Bunding & Sloped Protection',
        hi: 'मेड़बंदी / समोच्च कृषि (Contour Farming) अपनाएँ',
        kn: 'ಕಾಂಟೂರ್ ಬಂಡಿಂಗ್ ಮತ್ತು ಮಣ್ಣಿನ ಸವೆತ ತಡೆ ಅಳವಡಿಸಿ',
      },
      costNote: '₹2,200 • reduces erosion',
      apply: (state) => {
        const next = structuredClone(state);
        next.farms = next.farms.map((f) => ({ ...f, contourFarming: true }));
        next.terrain.slopeSoilErosionRisk = Math.max(5, next.terrain.slopeSoilErosionRisk - 15);
        return next;
      },
    },
    {
      id: 'flood_harvest_stormwater',
      label: {
        en: 'Divert Runoff into Rainwater Harvesting Pond',
        hi: 'अतिरिक्त पानी को वर्षा जल तालाब में मोड़ें',
        kn: 'ಹೆಚ್ಚುವರಿ ನೀರನ್ನು ಮಳೆನೀರು ಕೊಯ್ಲು ಕೆರೆಗೆ ತಿರುಗಿಸಿ',
      },
      costNote: '₹8,500 • stores storm runoff',
      apply: (state) => {
        const next = structuredClone(state);
        next.resources.rainwaterHarvestingUnits += 1;
        next.buildings.push({
          id: `rwh_flood_${Date.now()}`,
          name: 'Stormwater Recharge Unit',
          type: 'rainwater_harvester',
          tileX: 40,
          tileY: 28,
          terrainZone: 'low_lying_basin',
          costInr: 8500,
          dailyEnergyDemandKwh: 0,
          dailyWaterDemandL: 0,
          removable: true,
        });
        return next;
      },
    },
  ],
  applyTriggerConditions: (state) => {
    const next = structuredClone(state);
    next.conditions.scenario = 'flood';
    next.conditions.rainfallMm = 255;
    next.conditions.temperatureC = 25;
    next.conditions.gridAvailabilityFactor = 1.0;
    next.conditions.marketPriceMultiplier = 1.0;
    return next;
  },
  evaluateSuccess: (_state, sim) => {
    const riskOk = sim.environment.waterloggingRiskPct < 35;
    const drainOk = sim.environment.drainageCapacityScore >= 70;
    const pct = (riskOk ? 50 : Math.max(10, 50 - (sim.environment.waterloggingRiskPct - 35))) + (drainOk ? 50 : Math.min(40, Math.round((sim.environment.drainageCapacityScore / 70) * 40)));
    return {
      passed: riskOk && drainOk,
      progressPct: Math.min(100, Math.round(pct)),
      statusMessage:
        riskOk && drainOk
          ? 'Village protected! Storm drainage routes excess water cleanly toward the pond and recharge pits.'
          : `Waterlogging risk is ${sim.environment.waterloggingRiskPct}% (target < 35%), drainage score ${sim.environment.drainageCapacityScore}% (target ≥ 70%). Build drainage channels!`,
    };
  },
  buildContextualQuestion: (_state, sim) => ({
    id: `q_flood_${sim.environment.drainageCapacityScore}`,
    type: 'mcq',
    concept: 'gravity_drainage_slope',
    prompt: {
      en: 'Heavy rain has flooded lower southern plots. Which principle explains why a channel sloped downward from the high ground to the village pond prevents stagnation?',
      hi: 'भारी बारिश में ऊँची भूमि से तालाब की ओर ढलान वाली नाली जलभराव क्यों रोकती है?',
      kn: 'ಭಾರಿ ಮಳೆಯಲ್ಲಿ ಎತ್ತರದ ಪ್ರದೇಶದಿಂದ ಕೆರೆಯ ಕಡೆಗೆ ಇಳಿಜಾರಿನ ಕಾಲುವೆ ಏಕೆ ನೀರು ನಿಲ್ಲದಂತೆ ತಡೆಯುತ್ತದೆ?',
    },
    options: {
      en: [
        'Gravity pulls water downhill from higher elevation to lower potential energy regions.',
        'Water naturally flows uphill to escape wet soil.',
        'Drainage channels remove water only by freezing it.',
        'Trees repel rainwater into outer space.',
      ],
      hi: [
        'गुरुत्वाकर्षण बल पानी को ऊँचाई से निचले स्तर (तालाब) की ओर बहाता है।',
        'पानी अपने आप नीचे से ऊपर चढ़ता है।',
        'नालियाँ पानी को बर्फ बनाकर हटाती हैं।',
        'पेड़ पानी को अंतरिक्ष में भेज देते हैं।',
      ],
      kn: [
        'ಗುರುತ್ವಾಕರ್ಷಣೆಯು ನೀರನ್ನು ಎತ್ತರದಿಂದ ತಗ್ಗಿನ ಪ್ರದೇಶದ ಕಡೆಗೆ ಹರಿಸುತ್ತದೆ.',
        'ನೀರು ನೈಸರ್ಗಿಕವಾಗಿ ಮೇಲ್ಮುಖವಾಗಿ ಹರಿಯುತ್ತದೆ.',
        'ಕಾಲುವೆಗಳು ನೀರನ್ನು ಮಂಜುಗಡ್ಡೆಯನ್ನಾಗಿ ಮಾಡುತ್ತವೆ.',
        'ಮರಗಳು ಮಳೆನೀರನ್ನು ಆಕಾಶಕ್ಕೆ ತಳ್ಳುತ್ತವೆ.',
      ],
    },
    correctIndex: 0,
    hint: {
      en: 'Think about gravitational force and height difference between the ridge and the pond.',
      hi: 'गुरुत्वाकर्षण बल और ऊँचाई के अंतर के बारे में सोचें।',
      kn: 'ಗುರುತ್ವಾಕರ್ಷಣೆ ಮತ್ತು ಎತ್ತರದ ವ್ಯತ್ಯಾಸವನ್ನು ಯೋಚಿಸಿ.',
    },
    explanation: {
      en: 'Gravity pulls water down a slope; grading drainage channels toward reservoirs protects roots and houses from waterlogging (NCERT Class 9 Gravitation & Class 8 Pressure).',
      hi: 'गुरुत्वाकर्षण के कारण पानी ढलान से नीचे बहता है, जिससे खेतों और घरों में जलभराव नहीं होता।',
      kn: 'ಗುರುತ್ವಾಕರ್ಷಣೆಯು ನೀರನ್ನು ಇಳಿಜಾರಿನಲ್ಲಿ ಕೆಳಗೆ ಎಳೆಯುತ್ತದೆ, ಇದು ಜಲಾವೃತವನ್ನು ತಡೆಯುತ್ತದೆ.',
    },
  }),
};
