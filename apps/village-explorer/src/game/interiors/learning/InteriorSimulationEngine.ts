import { Lang } from '../../../learning/types';
import {
  InteractiveStationDefinition,
  StationQuestionSpec,
  StationSimulationSpec,
} from '../core/InteriorDefinition';

export interface InteriorSimulationOutput {
  headline: Record<Lang, string>;
  metrics: Array<{ label: string; value: string; good: boolean }>;
  visualState: 'optimal' | 'warning' | 'overload';
  explanation: Record<Lang, string>;
}

/**
 * Deterministic physics, chemistry, biology, and industrial math evaluator
 * driving interactive machinery inside all 7 isometric facilities.
 * Works 100% offline with scientifically grounded formulas.
 */
export function runInteriorStationSimulation(
  sim: StationSimulationSpec,
  values: Record<string, number>
): InteriorSimulationOutput {
  switch (sim.type) {
    case 'rice_weighing': {
      const sacks = values.sacks ?? 20;
      const kgPerSack = values.kgPerSack ?? 50;
      const moisture = values.moisturePct ?? 14;
      const totalKg = sacks * kgPerSack;
      const idealDryKg = Math.round(totalKg * (1 - Math.max(0, moisture - 12) * 0.012));
      const good = moisture <= 15;
      return {
        headline: {
          en: `Incoming Paddy: ${totalKg} kg (${idealDryKg} kg effective dry grain)`,
          hi: `कुल धान: ${totalKg} किग्रा (${idealDryKg} किग्रा प्रभावी सूखा दाना)`,
          kn: `ಒಟ್ಟು ಭತ್ತ: ${totalKg} ಕೆಜಿ (${idealDryKg} ಕೆಜಿ ಒಣ ಧಾನ್ಯ)`,
        },
        metrics: [
          { label: 'Gross Paddy Mass', value: `${totalKg} kg`, good: true },
          { label: 'Moisture Content', value: `${moisture}%`, good },
          { label: 'Milling Readiness', value: good ? 'Safe (<15%)' : 'Needs Drying', good },
        ],
        visualState: good ? 'optimal' : 'warning',
        explanation: {
          en: 'Paddy stored above 15% moisture risks fungal spoilage and broken grains during dehusking; accurate weighing prevents inventory loss.',
          hi: '15% से अधिक नमी वाले धान में फफूँद लग सकती है और कुटाई में दाने टूटते हैं।',
          kn: '15% ಕ್ಕಿಂತ ಹೆಚ್ಚು ತೇವಾಂಶವಿರುವ ಭತ್ತದಲ್ಲಿ ಮಿಲ್ಲಿಂಗ್ ಸಮಯದಲ್ಲಿ ಅಕ್ಕಿ ಒಡೆಯುವ ಸಾಧ್ಯತೆ ಹೆಚ್ಚು.',
        },
      };
    }

    case 'rice_cleaning': {
      const batchKg = values.batchKg ?? 1000;
      const impurityPct = values.impurityPct ?? 6;
      const fanSpeed = values.fanSpeed ?? 70;
      const removedKg = Math.round(batchKg * (impurityPct / 100) * Math.min(1, fanSpeed / 75));
      const cleanPaddyKg = Math.round(batchKg - removedKg);
      const good = fanSpeed >= 65 && fanSpeed <= 90;
      return {
        headline: {
          en: `Separated ${removedKg} kg husks/dust -> ${cleanPaddyKg} kg clean paddy`,
          hi: `${removedKg} किग्रा कचरा अलग -> ${cleanPaddyKg} किग्रा स्वच्छ धान`,
          kn: `${removedKg} ಕೆಜಿ ಕಸ ಬೇರ್ಪಡಿಸಿ ${cleanPaddyKg} ಕೆಜಿ ಶುದ್ಧ ಭತ್ತ ಪಡೆಯಲಾಗಿದೆ`,
        },
        metrics: [
          { label: 'Impurities Removed', value: `${removedKg} kg`, good: removedKg > 0 },
          { label: 'Clean Paddy Output', value: `${cleanPaddyKg} kg`, good: true },
          { label: 'Airflow Balance', value: fanSpeed > 90 ? 'Too Strong!' : good ? 'Optimal' : 'Low Separation', good },
        ],
        visualState: good ? 'optimal' : 'warning',
        explanation: {
          en: 'Winnowing and sieving use terminal velocity differences: light chaff blows away cleanly above 65% fan airflow without carrying heavy rice kernels (above 90%).',
          hi: 'ओसाई (Winnowing) हल्के भूसे को भारी दानों से हवा के वेग द्वारा अलग करती है।',
          kn: 'ತೂರುವಿಕೆ (ವಿನ್ನೋವಿಂಗ್) ಗಾಳಿಯ ವೇಗದಿಂದ ಹಗುರವಾದ ಹೊಟ್ಟನ್ನು ಭಾರವಾದ ಧಾನ್ಯಗಳಿಂದ ಬೇರ್ಪಡಿಸುತ್ತದೆ.',
        },
      };
    }

    case 'rice_milling': {
      const paddyKg = values.paddyKg ?? 500;
      const rollerGapMm = values.rollerGap ?? 1.8;
      // Optimal gap ~ 1.6-2.0mm gives ~68% head+total recovery; too tight breaks grain
      const penalty = rollerGapMm < 1.4 ? (1.4 - rollerGapMm) * 28 : rollerGapMm > 2.2 ? (rollerGapMm - 2.2) * 18 : 0;
      const recoveryPct = Math.max(42, Math.round((68 - penalty) * 10) / 10);
      const headRiceKg = Math.round((paddyKg * recoveryPct) / 100);
      const huskKg = Math.round(paddyKg * 0.22);
      const good = rollerGapMm >= 1.5 && rollerGapMm <= 2.1;
      return {
        headline: {
          en: `Milling Recovery: ${recoveryPct}% (${headRiceKg} kg whole milled rice)`,
          hi: `मिलिंग रिकवरी: ${recoveryPct}% (${headRiceKg} किग्रा साबुत चावल)`,
          kn: `ಮಿಲ್ಲಿಂಗ್ ಇಳುವರಿ: ${recoveryPct}% (${headRiceKg} ಕೆಜಿ ಅಕ್ಕಿ)`,
        },
        metrics: [
          { label: 'Rice Recovery %', value: `${recoveryPct}%`, good },
          { label: 'Milled Rice', value: `${headRiceKg} kg`, good: true },
          { label: 'Husk Byproduct', value: `${huskKg} kg`, good: true },
        ],
        visualState: good ? 'optimal' : rollerGapMm < 1.4 ? 'overload' : 'warning',
        explanation: {
          en: 'Friction rubber-roll dehuskers peel the silica husk off brown rice. A 1.6–2.0 mm gap maximizes whole-grain recovery (~68%) without crushing kernels.',
          hi: 'सही रोलर गैप (1.6–2.0 मिमी) दानों को बिना तोड़े अधिकतम ~68% चावल देता है।',
          kn: 'ಸರಿಯಾದ ರೋಲರ್ ಅಂತರವು (1.6–2.0 ಮಿಮೀ) ಕಾಳುಗಳನ್ನು ಒಡೆಯದೆ ಗರಿಷ್ಠ ~68% ಅಕ್ಕಿಯನ್ನು ನೀಡುತ್ತದೆ.',
        },
      };
    }

    case 'rice_packaging': {
      const milledKg = values.milledKg ?? 600;
      const bagSizeKg = values.bagSizeKg ?? 25;
      const pricePerKg = values.pricePerKg ?? 48;
      const bagsCount = Math.floor(milledKg / bagSizeKg);
      const revenue = bagsCount * bagSizeKg * pricePerKg;
      const millCost = Math.round(milledKg * 34);
      const netProfit = revenue - millCost;
      return {
        headline: {
          en: `Packed ${bagsCount} bags (${bagSizeKg} kg) • Est. Net Margin ₹${netProfit}`,
          hi: `${bagsCount} बोरियाँ तैयार (${bagSizeKg} किग्रा) • अनुमानित लाभ ₹${netProfit}`,
          kn: `${bagsCount} ಚೀಲಗಳು ಪ್ಯಾಕ್ (${bagSizeKg} ಕೆಜಿ) • ನಿವ್ವಳ ಲಾಭ ₹${netProfit}`,
        },
        metrics: [
          { label: 'Full Bags Packed', value: `${bagsCount}`, good: bagsCount > 0 },
          { label: 'Gross Revenue', value: `₹${revenue}`, good: true },
          { label: 'Net Margin', value: `₹${netProfit}`, good: netProfit > 0 },
        ],
        visualState: netProfit > 0 ? 'optimal' : 'warning',
        explanation: {
          en: 'Dividing total grain by uniform bag mass quantifies inventory accurately while tracking Revenue − Production Cost ensures cooperative profitability.',
          hi: 'समान वजन के पैकेट और कुल लागत घटाकर शुद्ध लाभ की सटीक गणना होती है।',
          kn: 'ಸಮಾನ ತೂಕದ ಪ್ಯಾಕೇಜಿಂಗ್ ಮತ್ತು ಒಟ್ಟು ವೆಚ್ಚ-ಆದಾಯ ಲೆಕ್ಕಾಚಾರವು ಲಾಭವನ್ನು ಖಚಿತಪಡಿಸುತ್ತದೆ.',
        },
      };
    }

    case 'water_coagulation': {
      const alumMgL = values.alumDose ?? 25;
      const rawNtu = values.turbidity ?? 80;
      const settledNtu = Math.max(4, Math.round(rawNtu * Math.exp(-alumMgL / 18)));
      const good = settledNtu <= 18;
      return {
        headline: {
          en: `Clarifier Settling: ${rawNtu} NTU -> ${settledNtu} NTU`,
          hi: `अवसादन टैंक: गंदलापन ${rawNtu} NTU -> ${settledNtu} NTU`,
          kn: `ಸೆಡಿಮೆಂಟೇಶನ್ ಟ್ಯಾಂಕ್: ${rawNtu} NTU -> ${settledNtu} NTU`,
        },
        metrics: [
          { label: 'Settled Turbidity', value: `${settledNtu} NTU`, good },
          { label: 'Floc Formation', value: alumMgL >= 20 ? 'Rapid Floc' : 'Weak Floc', good: alumMgL >= 20 },
          { label: 'Sludge Load', value: alumMgL > 45 ? 'Excess Alum' : 'Balanced', good: alumMgL <= 45 },
        ],
        visualState: alumMgL > 45 ? 'warning' : good ? 'optimal' : 'warning',
        explanation: {
          en: 'Coagulants neutralize negative charges on fine clay particles so they clump into heavier flocs that settle cleanly under gravity.',
          hi: 'फिटकरी (Alum) मिट्टी के सूक्ष्म कणों को भारी गुच्छों (Flocs) में जोड़कर नीचे बैठा देती है।',
          kn: 'ಆಲಮ್ (ಕೊಯಾಗ್ಯುಲೆಂಟ್) ಸೂಕ್ಷ್ಮ ಮಣ್ಣಿನ ಕಣಗಳನ್ನು ಒಟ್ಟುಗೂಡಿಸಿ ಗುರುತ್ವಾಕರ್ಷಣೆಯಿಂದ ಕೆಳಗೆ ನೆಲೆಸುವಂತೆ ಮಾಡುತ್ತದೆ.',
        },
      };
    }

    case 'water_filtration': {
      const layers = values.filterLayers ?? 3; // Sand + Gravel + Activated Charcoal
      const flowLpm = values.flowRate ?? 120;
      const exitNtu = Math.max(0.8, Math.round((18 / (layers * 2.1)) * (flowLpm / 110) * 10) / 10);
      const good = exitNtu <= 3.5;
      return {
        headline: {
          en: `Filtered Output: ${exitNtu} NTU through ${layers}-stage media bed`,
          hi: `${layers}-स्तरीय फिल्टर आउटपुट: ${exitNtu} NTU स्वच्छ जल`,
          kn: `${layers}-ಹಂತದ ಶುದ್ಧೀಕರಣ: ${exitNtu} NTU`,
        },
        metrics: [
          { label: 'Filtered Turbidity', value: `${exitNtu} NTU`, good },
          { label: 'Media Stages', value: `${layers} beds`, good: layers >= 3 },
          { label: 'Contact Time', value: flowLpm <= 140 ? 'Adequate' : 'Too Fast!', good: flowLpm <= 140 },
        ],
        visualState: good ? 'optimal' : 'warning',
        explanation: {
          en: 'Fine sand traps suspended silt, gravel supports drainage, and activated charcoal adsorbs odours & trace organics when flow rate isn’t rushed.',
          hi: 'रेत, बजरी और सक्रिय चारकोल परतें ठोस कणों व गंध को छानती हैं।',
          kn: 'ಮರಳು, ಜಲ್ಲಿ ಮತ್ತು ಇದ್ದಿಲು ಪದರಗಳು ಕಲ್ಮಶ ಮತ್ತು ವಾಸನೆಯನ್ನು ಹೀರಿಕೊಳ್ಳುತ್ತವೆ.',
        },
      };
    }

    case 'water_ph': {
      const ph = values.phLevel ?? 7.2;
      const chlorineMg = values.chlorine ?? 0.6;
      const phOk = ph >= 6.5 && ph <= 8.5;
      const clOk = chlorineMg >= 0.2 && chlorineMg <= 1.2;
      const safe = phOk && clOk;
      return {
        headline: {
          en: `Water Safety: pH ${ph} • Residual Chlorine ${chlorineMg} mg/L`,
          hi: `जल गुणवत्ता: pH ${ph} • अवशिष्ट क्लोरीन ${chlorineMg} mg/L`,
          kn: `ನೀರಿನ ಗುಣಮಟ್ಟ: pH ${ph} • ಕ್ಲೋರಿನ್ ${chlorineMg} mg/L`,
        },
        metrics: [
          { label: 'Potable pH Range', value: `${ph} (target 6.5–8.5)`, good: phOk },
          { label: 'Disinfection Residual', value: `${chlorineMg} mg/L`, good: clOk },
          { label: 'WHO / BIS Status', value: safe ? 'Safe to Supply' : 'Adjust Dosing', good: safe },
        ],
        visualState: safe ? 'optimal' : 'overload',
        explanation: {
          en: 'Safe drinking water maintains near-neutral pH (6.5–8.5) so pipes don’t corrode and residual chlorine (0.2–1.0 mg/L) keeps water pathogen-free during distribution.',
          hi: 'सुरक्षित पेयजल का pH 6.5–8.5 तथा क्लोरीन 0.2–1.0 mg/L के बीच होना चाहिए।',
          kn: 'ಸುರಕ್ಷಿತ ಕುಡಿಯುವ ನೀರಿನ pH 6.5–8.5 ಮತ್ತು ಕ್ಲೋರಿನ್ 0.2–1.0 mg/L ಇರಬೇಕು.',
        },
      };
    }

    case 'water_storage': {
      const radiusM = values.tankRadius ?? 3;
      const heightM = values.fillHeight ?? 5;
      const demandL = values.villageDemandL ?? 90000;
      const volumeL = Math.round(Math.PI * radiusM * radiusM * heightM * 1000);
      const meetsDemand = volumeL >= demandL;
      return {
        headline: {
          en: `Cylindrical Tank Volume: ${(volumeL / 1000).toFixed(1)} kL (${volumeL} L)`,
          hi: `टंकी क्षमता: ${(volumeL / 1000).toFixed(1)} kL (${volumeL} लीटर)`,
          kn: `ಟ್ಯಾಂಕ್ ಸಾಮರ್ಥ್ಯ: ${(volumeL / 1000).toFixed(1)} kL (${volumeL} ಲೀ)`,
        },
        metrics: [
          { label: 'Tank Volume (πr²h)', value: `${volumeL} L`, good: true },
          { label: 'Daily Village Need', value: `${demandL} L`, good: true },
          { label: 'Supply Reserve', value: meetsDemand ? 'Sufficient' : 'Shortfall!', good: meetsDemand },
        ],
        visualState: meetsDemand ? 'optimal' : 'warning',
        explanation: {
          en: 'Volume of a cylindrical reservoir is V = π × r² × h (1 m³ = 1,000 litres), letting village engineers guarantee daily water security.',
          hi: 'बेलनाकार टंकी का आयतन V = πr²h होता है (1 घन मीटर = 1,000 लीटर)।',
          kn: 'ಸಿಲಿಂಡರಾಕಾರದ ಟ್ಯಾಂಕ್ ಘನಫಲ V = πr²h ಆಗಿದೆ (1 ಘನ ಮೀಟರ್ = 1,000 ಲೀಟರ್).',
        },
      };
    }

    case 'power_turbine': {
      const steamBar = values.pressureBar ?? 20;
      const nozzlePct = values.valvePct ?? 75;
      const mechKw = Math.round(steamBar * (nozzlePct / 100) * 14);
      const safe = steamBar <= 28;
      return {
        headline: {
          en: `Turbine Shaft Output: ${mechKw} kW Mechanical Power`,
          hi: `टरबाइन आउटपुट: ${mechKw} kW यांत्रिक ऊर्जा`,
          kn: `ಟರ್ಬೈನ್ ಶಕ್ತಿ: ${mechKw} kW ಯಾಂತ್ರಿಕ ಶಕ್ತಿ`,
        },
        metrics: [
          { label: 'Mechanical Power', value: `${mechKw} kW`, good: mechKw >= 160 },
          { label: 'Steam / Head Pressure', value: `${steamBar} bar`, good: safe },
          { label: 'Energy Conversion', value: 'Thermal -> Mechanical', good: true },
        ],
        visualState: !safe ? 'overload' : mechKw >= 160 ? 'optimal' : 'warning',
        explanation: {
          en: 'Expanding steam or falling water spins turbine blades, converting potential/thermal energy into rotational kinetic energy within safe pressure limits (≤ 28 bar).',
          hi: 'भाप या जल की ऊर्जा टरबाइन ब्लेड घुमाकर घूर्णन गतिज ऊर्जा बनाती है।',
          kn: 'ಹಬೆ ಅಥವಾ ನೀರಿನ ಶಕ್ತಿಯು ಟರ್ಬೈನ್ ಬ್ಲೇಡ್‌ಗಳನ್ನು ತಿರುಗಿಸಿ ಯಾಂತ್ರಿಕ ಶಕ್ತಿಯನ್ನು ಉತ್ಪಾದಿಸುತ್ತದೆ.',
        },
      };
    }

    case 'power_generator': {
      const voltageV = values.voltage ?? 240;
      const currentA = values.current ?? 50;
      const powerW = voltageV * currentA;
      const powerKw = Math.round((powerW / 1000) * 10) / 10;
      const good = voltageV >= 220 && voltageV <= 250 && powerKw >= 10;
      return {
        headline: {
          en: `Electrical Output P = V × I = ${powerKw} kW (${powerW} W)`,
          hi: `विद्युत शक्ति P = V × I = ${powerKw} kW (${powerW} W)`,
          kn: `ವಿದ್ಯುತ್ ಶಕ್ತಿ P = V × I = ${powerKw} kW (${powerW} W)`,
        },
        metrics: [
          { label: 'Apparent Power (V×I)', value: `${powerW} W (${powerKw} kW)`, good: true },
          { label: 'Grid Voltage', value: `${voltageV} V`, good: voltageV >= 220 && voltageV <= 250 },
          { label: 'Current Draw', value: `${currentA} A`, good: currentA <= 80 },
        ],
        visualState: good ? 'optimal' : 'warning',
        explanation: {
          en: 'Faraday electromagnetic induction converts rotating turbine motion into AC electricity where instantaneous power P = V × I.',
          hi: 'फैराडे के विद्युत-चुंबकीय प्रेरण से घूर्णन ऊर्जा बिजली में बदलती है (P = V × I)।',
          kn: 'ಫ್ಯಾರಡೆ ವಿದ್ಯುತ್ಕಾಂತೀಯ ಪ್ರೇರಣೆಯಿಂದ ಯಾಂತ್ರಿಕ ಶಕ್ತಿಯು ವಿದ್ಯುತ್ ಆಗುತ್ತದೆ (P = V × I).',
        },
      };
    }

    case 'power_solar': {
      const tiltDeg = values.tiltAngle ?? 20;
      const panels = values.panelCount ?? 40;
      const cosineLoss = Math.cos(((tiltDeg - 18) * Math.PI) / 180);
      const solarKw = Math.max(0.5, Math.round(panels * 0.35 * Math.max(0.5, cosineLoss) * 10) / 10);
      const co2SavedKg = Math.round(solarKw * 5 * 0.82);
      const good = Math.abs(tiltDeg - 18) <= 8;
      return {
        headline: {
          en: `Solar Array Output: ${solarKw} kW • Saves ~${co2SavedKg} kg CO₂/day`,
          hi: `सौर पैनल आउटपुट: ${solarKw} kW • ~${co2SavedKg} किग्रा CO₂ बचत/दिन`,
          kn: `ಸೌರ ಉತ್ಪಾದನೆ: ${solarKw} kW • ದಿನಕ್ಕೆ ~${co2SavedKg} ಕೆಜಿ CO₂ ಉಳಿತಾಯ`,
        },
        metrics: [
          { label: 'PV Output Power', value: `${solarKw} kW`, good: true },
          { label: 'Tilt Alignment', value: `${tiltDeg}° (Best ~18°)`, good },
          { label: 'Clean Air Impact', value: `-${co2SavedKg} kg CO₂`, good: true },
        ],
        visualState: good ? 'optimal' : 'warning',
        explanation: {
          en: 'Photovoltaic cells generate maximum power when sunlight hits nearly perpendicular to the panel (~18° local latitude tilt), cutting fossil fuel emissions cleanly.',
          hi: 'सूर्य किरणों के लंबवत (~18° कोण) गिरने पर सौर पैनल अधिकतम स्वच्छ बिजली बनाते हैं।',
          kn: 'ಸೂರ್ಯನ ಕಿರಣಗಳು ನೇರವಾಗಿ (~18° ಕೋನದಲ್ಲಿ) ಬಿದ್ದಾಗ ಸೌರ ಫಲಕಗಳು ಗರಿಷ್ಠ ವಿದ್ಯುತ್ ನೀಡುತ್ತವೆ.',
        },
      };
    }

    case 'power_grid_balance': {
      const solarKw = values.solarSupply ?? 85;
      const hydroKw = values.hydroSupply ?? 65;
      const demandKw = values.villageDemand ?? 140;
      const totalSupply = solarKw + hydroKw;
      const netMargin = totalSupply - demandKw;
      const balanced = netMargin >= 0 && netMargin <= 30;
      return {
        headline: {
          en: `Grid Balance: ${totalSupply} kW Supply vs ${demandKw} kW Demand (${netMargin >= 0 ? `+${netMargin}` : netMargin} kW)`,
          hi: `ग्रिड संतुलन: ${totalSupply} kW आपूर्ति बनाम ${demandKw} kW मांग`,
          kn: `ಗ್ರಿಡ್ ಸಮತೋಲನ: ${totalSupply} kW ಪೂರೈಕೆ vs ${demandKw} kW ಬೇಡಿಕೆ`,
        },
        metrics: [
          { label: 'Total Generation', value: `${totalSupply} kW`, good: totalSupply >= demandKw },
          { label: 'Village Peak Load', value: `${demandKw} kW`, good: true },
          { label: 'Frequency Stability', value: netMargin < 0 ? 'Brownout Risk!' : balanced ? '50.0 Hz Stable' : 'Store Surplus', good: netMargin >= 0 },
        ],
        visualState: netMargin < 0 ? 'overload' : balanced ? 'optimal' : 'warning',
        explanation: {
          en: 'An electrical grid stays at steady 50 Hz only when real-time Supply ≥ Demand. Surplus daytime solar energy should charge batteries or pump water.',
          hi: 'ग्रिड को स्थिर (50 Hz) रखने के लिए बिजली आपूर्ति और खपत में संतुलन आवश्यक है।',
          kn: 'ವಿದ್ಯುತ್ ಗ್ರಿಡ್ ಸ್ಥಿರವಾಗಿರಲು ಪೂರೈಕೆ ಮತ್ತು ಬೇಡಿಕೆಯ ಸಮತೋಲನ ಅತ್ಯಗತ್ಯ.',
        },
      };
    }

    case 'agri_soil_ph': {
      const soilPh = values.soilPh ?? 6.8;
      const nitrogen = values.nitrogenKgHa ?? 110;
      const phGood = soilPh >= 6.0 && soilPh <= 7.5;
      const nGood = nitrogen >= 90;
      return {
        headline: {
          en: `Soil Lab Result: pH ${soilPh} • Available Nitrogen ${nitrogen} kg/ha`,
          hi: `मृदा जाँच: pH ${soilPh} • नाइट्रोजन ${nitrogen} किग्रा/हेक्टेयर`,
          kn: `ಮಣ್ಣು ಪರೀಕ್ಷೆ: pH ${soilPh} • ನೈಟ್ರೋಜನ್ ${nitrogen} ಕೆಜಿ/ಹೆ`,
        },
        metrics: [
          { label: 'Soil Acidity (pH)', value: `${soilPh}`, good: phGood },
          { label: 'Nitrogen Index', value: `${nitrogen} kg/ha`, good: nGood },
          { label: 'Remediation Advice', value: soilPh < 6 ? 'Add Lime' : soilPh > 7.5 ? 'Add Gypsum' : 'Neutral Fertile', good: phGood },
        ],
        visualState: phGood && nGood ? 'optimal' : 'warning',
        explanation: {
          en: 'Most village food crops absorb NPK nutrients best in neutral soil (pH 6.0–7.5). Acidic soils are buffered with agricultural lime; alkaline soils with gypsum.',
          hi: 'अधिकांश फसलें उदासीन मिट्टी (pH 6.0–7.5) में पोषक तत्व सबसे अच्छी तरह सोखती हैं।',
          kn: 'ಹೆಚ್ಚಿನ ಬೆಳೆಗಳು ತಟಸ್ಥ ಮಣ್ಣಿನಲ್ಲಿ (pH 6.0–7.5) ಪೋಷಕಾಂಶಗಳನ್ನು ಚೆನ್ನಾಗಿ ಹೀರಿಕೊಳ್ಳುತ್ತವೆ.',
        },
      };
    }

    case 'agri_seed_trial': {
      const seeds = values.seedCount ?? 50;
      const tempC = values.tempC ?? 26;
      const moistureOk = (values.moisturePct ?? 65) >= 50;
      const ratePct =
        tempC >= 20 && tempC <= 32 && moistureOk ? 90 : tempC < 16 || tempC > 38 ? 38 : 65;
      const sprouted = Math.round((seeds * ratePct) / 100);
      return {
        headline: {
          en: `Germination Trial: ${sprouted}/${seeds} seeds sprouted (${ratePct}% viability)`,
          hi: `अंकुरण परीक्षण: ${sprouted}/${seeds} बीज अंकुरित (${ratePct}%)`,
          kn: `ಮೊಳಕೆ ಪರೀಕ್ಷೆ: ${sprouted}/${seeds} ಬೀಜಗಳು ಮೊಳಕೆಯೊಡೆದಿವೆ (${ratePct}%)`,
        },
        metrics: [
          { label: 'Germination Rate', value: `${ratePct}%`, good: ratePct >= 80 },
          { label: 'Chamber Temp', value: `${tempC} °C`, good: tempC >= 20 && tempC <= 32 },
          { label: 'Seedling Quality', value: ratePct >= 80 ? 'Certified Batch' : 'Sub-optimal', good: ratePct >= 80 },
        ],
        visualState: ratePct >= 80 ? 'optimal' : 'warning',
        explanation: {
          en: 'Seed embryos need water to activate enzymes, oxygen for respiration, and warm soil (20–32 °C) before chlorophyll-bearing shoots emerge.',
          hi: 'बीज अंकुरण के लिए उचित नमी, ऑक्सीजन और 20–32 °C तापमान आवश्यक होता है।',
          kn: 'ಬೀಜ ಮೊಳಕೆಯೊಡೆಯಲು ತೇವಾಂಶ, ಆಮ್ಲಜನಕ ಮತ್ತು 20–32 °C ಉಷ್ಣಾಂಶ ಅಗತ್ಯ.',
        },
      };
    }

    case 'agri_greenhouse': {
      const sunHours = values.sunHours ?? 7;
      const co2Ppm = values.co2Ppm ?? 450;
      const photoRate = Math.round(Math.min(100, (sunHours / 8) * 55 + (co2Ppm / 600) * 45));
      const good = photoRate >= 72;
      return {
        headline: {
          en: `Greenhouse Photosynthesis Index: ${photoRate}/100`,
          hi: `ग्रीनहाउस प्रकाश-संश्लेषण सूचकांक: ${photoRate}/100`,
          kn: `ಹಸಿರುಮನೆ ದ್ಯುತಿಸಂಶ್ಲೇಷಣೆ ಸೂಚ್ಯಂಕ: ${photoRate}/100`,
        },
        metrics: [
          { label: 'Photosynthesis Rate', value: `${photoRate}%`, good },
          { label: 'Sunlight Window', value: `${sunHours} hrs`, good: sunHours >= 6 },
          { label: 'CO₂ Concentration', value: `${co2Ppm} ppm`, good: co2Ppm >= 380 },
        ],
        visualState: good ? 'optimal' : 'warning',
        explanation: {
          en: '6 CO₂ + 6 H₂O + Sunlight -> Glucose + 6 O₂. Greenhouses trap infrared warmth while letting light in, boosting leaf sugar production steadily.',
          hi: 'ग्रीनहाउस प्रकाश और CO₂ संतुलन से पौधों में प्रकाश-संश्लेषण तेज़ करता है।',
          kn: 'ಹಸಿರುಮನೆಯು ಬೆಳಕು ಮತ್ತು CO₂ ಸಮತೋಲನದಿಂದ ದ್ಯುತಿಸಂಶ್ಲೇಷಣೆಯನ್ನು ಹೆಚ್ಚಿಸುತ್ತದೆ.',
        },
      };
    }

    case 'agri_irrigation_compare': {
      const cropWaterL = values.baseWaterL ?? 10000;
      const dripEff = 0.9;
      const floodEff = 0.48;
      const dripApplied = Math.round(cropWaterL / dripEff);
      const floodApplied = Math.round(cropWaterL / floodEff);
      const savedL = floodApplied - dripApplied;
      return {
        headline: {
          en: `Drip (${dripApplied} L) vs Flood (${floodApplied} L) -> Saves ${savedL} L!`,
          hi: `ड्रिप (${dripApplied} L) बनाम बाढ़ सिंचाई (${floodApplied} L) -> ${savedL} L बचत!`,
          kn: `ಹನಿ ನೀರಾವರಿ (${dripApplied} L) vs ಪ್ರವಾಹ (${floodApplied} L) -> ${savedL} L ಉಳಿತಾಯ!`,
        },
        metrics: [
          { label: 'Drip Total Water', value: `${dripApplied} L (90% eff.)`, good: true },
          { label: 'Flood Total Water', value: `${floodApplied} L (48% eff.)`, good: false },
          { label: 'Net Water Saved', value: `${savedL} L`, good: true },
        ],
        visualState: 'optimal',
        explanation: {
          en: 'Delivering drops straight to the root zone slashes evaporation & deep percolation losses by nearly half compared with open flood furrows.',
          hi: 'ड्रिप सिंचाई सीधे जड़ों तक बूंद-बूंद पानी पहुँचाकर लगभग आधा पानी बचाती है।',
          kn: 'ಹನಿ ನೀರಾವರಿಯು ನೇರವಾಗಿ ಬೇರುಗಳಿಗೆ ನೀರು ತಲುಪಿಸಿ ಸುಮಾರು ಅರ್ಧದಷ್ಟು ನೀರನ್ನು ಉಳಿಸುತ್ತದೆ.',
        },
      };
    }

    case 'dairy_reception': {
      const litres = values.milkLitres ?? 400;
      const fatPct = values.fatPct ?? 4.5;
      const snf = 8.5;
      const payoutRate = Math.round(32 + fatPct * 3.8);
      const totalPayout = litres * payoutRate;
      const pure = fatPct >= 3.5;
      return {
        headline: {
          en: `Milk Lot: ${litres} L @ ${fatPct}% Fat • Cooperative Rate ₹${payoutRate}/L`,
          hi: `दूध संग्रह: ${litres} ली @ ${fatPct}% फैट • दर ₹${payoutRate}/ली`,
          kn: `ಹಾಲು ಸಂಗ್ರಹ: ${litres} ಲೀ @ ${fatPct}% ಕೊಬ್ಬು • ದರ ₹${payoutRate}/ಲೀ`,
        },
        metrics: [
          { label: 'Lactometer SNF', value: `${snf}%`, good: true },
          { label: 'Fat Content', value: `${fatPct}%`, good: pure },
          { label: 'Farmer Payout', value: `₹${totalPayout}`, good: true },
        ],
        visualState: pure ? 'optimal' : 'warning',
        explanation: {
          en: 'Lactometers measure milk specific gravity (1.028–1.032) to detect dilution while butterfat percentage determines nutrition and fair cooperative pricing.',
          hi: 'लैक्टोमीटर दूध के घनत्व (विशिष्ट गुरुत्व) से शुद्धता की जाँच करता है।',
          kn: 'ಲ್ಯಾಕ್ಟೋಮೀಟರ್ ಹಾಲಿನ ಸಾಂದ್ರತೆಯನ್ನು ಅಳೆದು ಶುದ್ಧತೆಯನ್ನು ಪರೀಕ್ಷಿಸುತ್ತದೆ.',
        },
      };
    }

    case 'dairy_pasteurization': {
      const tempC = values.tempC ?? 72;
      const holdSec = values.holdSec ?? 15;
      const pathogenKill = tempC >= 72 && holdSec >= 15;
      const scorched = tempC > 82;
      return {
        headline: {
          en: `HTST Heat Profile: ${tempC} °C held for ${holdSec} s`,
          hi: `पाश्चुरीकरण तापमान: ${tempC} °C पर ${holdSec} सेकंड`,
          kn: `ಪಾಶ್ಚರೀಕರಣ: ${tempC} °C ನಲ್ಲಿ ${holdSec} ಸೆಕೆಂಡು`,
        },
        metrics: [
          { label: 'Harmful Microbes', value: pathogenKill ? 'Eliminated (99.9%)' : 'Incomplete!', good: pathogenKill },
          { label: 'Protein & Taste', value: scorched ? 'Overheated!' : 'Preserved', good: !scorched },
          { label: 'HTST Target', value: '72 °C / 15 s', good: pathogenKill && !scorched },
        ],
        visualState: pathogenKill && !scorched ? 'optimal' : 'overload',
        explanation: {
          en: 'Louis Pasteur showed that heating milk to 72 °C for 15 seconds (HTST) kills harmful pathogens without boiling away vitamins or natural flavour.',
          hi: '72 °C पर 15 सेकंड गर्म करने (HTST) से हानिकारक जीवाणु नष्ट हो जाते हैं और पोषण बना रहता है।',
          kn: 'ಹಾಲನ್ನು 72 °C ನಲ್ಲಿ 15 ಸೆಕೆಂಡು ಕಾಯಿಸುವುದರಿಂದ (HTST) ಸೂಕ್ಷ್ಮಜೀವಿಗಳು ನಾಶವಾಗುತ್ತವೆ.',
        },
      };
    }

    case 'dairy_cooling': {
      const startC = values.hotTemp ?? 72;
      const coolantC = values.chillerTemp ?? 4;
      const rate = values.flowRatio ?? 2;
      const finalC = Math.max(coolantC, Math.round(startC - (startC - coolantC) * Math.min(0.98, 0.72 + rate * 0.12)));
      const safe = finalC <= 8;
      return {
        headline: {
          en: `Plate Heat Exchanger Chilled Milk: ${startC} °C -> ${finalC} °C`,
          hi: `प्लेट कूलर द्वारा ठंडा दूध: ${startC} °C -> ${finalC} °C`,
          kn: `ಹಾಲಿನ ತಂಪಾಗಿಸುವಿಕೆ: ${startC} °C -> ${finalC} °C`,
        },
        metrics: [
          { label: 'Outlet Milk Temp', value: `${finalC} °C`, good: safe },
          { label: 'Bacteria Growth', value: safe ? 'Suppressed (<8 °C)' : 'Slow Cooling Risk', good: safe },
          { label: 'Heat Transfer', value: 'Conduction + Convection', good: true },
        ],
        visualState: safe ? 'optimal' : 'warning',
        explanation: {
          en: 'Heat flows from warm milk (72 °C) across thin stainless plates into chilled water, rapidly dropping below 6 °C to halt surviving bacterial division.',
          hi: 'तेज़ ठंडक (< 6 °C) बचे हुए जीवाणुओं की वृद्धि को तुरंत रोक देती है।',
          kn: 'ವೇಗವಾಗಿ ತಂಪಾಗಿಸುವುದರಿಂದ (< 6 °C) ಬ್ಯಾಕ್ಟೀರಿಯಾ ಬೆಳವಣಿಗೆಯು ತಕ್ಷಣವೇ ನಿಲ್ಲುತ್ತದೆ.',
        },
      };
    }

    case 'dairy_packaging': {
      const litres = values.litres ?? 500;
      const pouchMl = values.pouchMl ?? 500;
      const crateCap = 24;
      const pouches = Math.floor((litres * 1000) / pouchMl);
      const crates = Math.floor(pouches / crateCap);
      return {
        headline: {
          en: `Packed ${pouches} pouches (${pouchMl} mL) across ${crates} cold crates`,
          hi: `${pouches} पैकेट (${pouchMl} mL) • ${crates} कोल्ड क्रेट्स तैयार`,
          kn: `${pouches} ಪ್ಯಾಕೆಟ್‌ಗಳು (${pouchMl} mL) • ${crates} ಕ್ರೇಟ್‌ಗಳು`,
        },
        metrics: [
          { label: 'Total Pouches', value: `${pouches}`, good: true },
          { label: 'Full Crates (24/crate)', value: `${crates}`, good: crates > 0 },
          { label: 'Cold Chain Temp', value: '4 °C Active', good: true },
        ],
        visualState: 'optimal',
        explanation: {
          en: 'Converting litres to millilitres (1 L = 1,000 mL) lets dairy operators schedule exact pouch film and insulated crate transport.',
          hi: '1 लीटर = 1,000 मिलीलीटर के रूपांतरण से सही पैकेट व क्रेट संख्या निकलती है।',
          kn: '1 ಲೀಟರ್ = 1,000 ಮಿಲಿಲೀಟರ್ ಪರಿವರ್ತನೆಯಿಂದ ನಿಖರ ಪ್ಯಾಕೆಟ್ ಎಣಿಕೆ ಸಾಧ್ಯ.',
        },
      };
    }

    case 'textile_fibres': {
      const cottonKg = values.cottonKg ?? 120;
      const lintPct = values.lintPct ?? 34;
      const lintKg = Math.round((cottonKg * lintPct) / 100);
      const seedKg = cottonKg - lintKg;
      return {
        headline: {
          en: `Ginning Separation: ${lintKg} kg Cotton Lint + ${seedKg} kg Cottonseed`,
          hi: `ओटाई (Ginning): ${lintKg} किग्रा रुई + ${seedKg} किग्रा बिनौला`,
          kn: `ಜಿನ್ನಿಂಗ್ ಬೇರ್ಪಡಿಸುವಿಕೆ: ${lintKg} ಕೆಜಿ ಹತ್ತಿ + ${seedKg} ಕೆಜಿ ಬೀಜ`,
        },
        metrics: [
          { label: 'Spinnable Lint Yield', value: `${lintKg} kg`, good: true },
          { label: 'Seed Oil Byproduct', value: `${seedKg} kg`, good: true },
          { label: 'Fibre Breathability', value: 'High (Natural Cellulose)', good: true },
        ],
        visualState: 'optimal',
        explanation: {
          en: 'Ginning combs cotton lint (natural cellulose) off seeds. Cotton absorbs sweat and lets air circulate cleanly in hot rural summers.',
          hi: 'ओटाई (Ginning) कपास के रेशों को बीजों से अलग करती है; सूती कपड़ा पसीना सोखता है।',
          kn: 'ಜಿನ್ನಿಂಗ್ ಪ್ರಕ್ರಿಯೆಯು ಹತ್ತಿ ನಾರುಗಳನ್ನು ಬೀಜಗಳಿಂದ ಬೇರ್ಪಡಿಸುತ್ತದೆ.',
        },
      };
    }

    case 'textile_loom': {
      const warpThreads = values.warpPerCm ?? 28;
      const weftThreads = values.weftPerCm ?? 24;
      const widthM = values.fabricWidthM ?? 1.2;
      const lengthM = values.fabricLengthM ?? 10;
      const areaSqm = Math.round(widthM * lengthM * 10) / 10;
      const balanced = Math.abs(warpThreads - weftThreads) <= 6;
      return {
        headline: {
          en: `Woven Cloth: ${areaSqm} m² (${warpThreads}×${weftThreads} threads/cm weave)`,
          hi: `बुना कपड़ा: ${areaSqm} वर्ग मीटर (${warpThreads}×${weftThreads} धागे/सेमी)`,
          kn: `ನೇಯ್ದ ಬಟ್ಟೆ: ${areaSqm} ಚ.ಮೀ (${warpThreads}×${weftThreads} ಎಳೆ/ಸೆಂ.ಮೀ)`,
        },
        metrics: [
          { label: 'Fabric Area (W×L)', value: `${areaSqm} m²`, good: true },
          { label: 'Weave Density', value: `${warpThreads + weftThreads}/cm²`, good: balanced },
          { label: 'Warp-Weft Tension', value: balanced ? 'Balanced Weave' : 'Skew Risk', good: balanced },
        ],
        visualState: balanced ? 'optimal' : 'warning',
        explanation: {
          en: 'Looms interlace lengthwise warp yarn with crosswise weft yarn at right angles. Matching density prevents tearing or puckering.',
          hi: 'करघा (Loom) ताने (Warp) और बाने (Weft) को समकोण पर गूंथकर मज़बूत कपड़ा बनाता है।',
          kn: 'ಮಗ್ಗವು ಉದ್ದ ಮತ್ತು ಅಡ್ಡ ದಾರಗಳನ್ನು ಹೆಣೆದು ಬಟ್ಟೆಯನ್ನು ತಯಾರಿಸುತ್ತದೆ.',
        },
      };
    }

    case 'textile_dyeing': {
      const vatTemp = values.vatTempC ?? 60;
      const mordantPh = values.dyePh ?? 7.0;
      const fastnessPct =
        vatTemp >= 55 && vatTemp <= 75 && mordantPh >= 6.5 && mordantPh <= 8.0 ? 94 : 62;
      const good = fastnessPct >= 85;
      return {
        headline: {
          en: `Turmeric / Indigo Eco-Dye Fixation: ${fastnessPct}% Wash Fastness`,
          hi: `प्राकृतिक रंगाई स्थिरीकरण: ${fastnessPct}% रंग पक्कापन`,
          kn: `ನೈಸರ್ಗಿಕ ಬಣ್ಣ ಸ್ಥಿರತೆ: ${fastnessPct}%`,
        },
        metrics: [
          { label: 'Colour Fastness', value: `${fastnessPct}%`, good },
          { label: 'Bath pH (Mordant)', value: `${mordantPh}`, good: mordantPh >= 6.5 && mordantPh <= 8.0 },
          { label: 'Effluent Safety', value: 'Biodegradable Natural Dye', good: true },
        ],
        visualState: good ? 'optimal' : 'warning',
        explanation: {
          en: 'Mordants (like alum) bridge natural dyes chemically to cellulose cotton fibres; extreme acid/alkali shifts natural indicator colours like turmeric!',
          hi: 'मॉर्डेंट (फिटकरी) प्राकृतिक रंग को कपास के रेशों से रासायनिक रूप से जोड़ता है।',
          kn: 'ಮಾರ್ಡೆಂಟ್ ನೈಸರ್ಗಿಕ ಬಣ್ಣಗಳನ್ನು ಹತ್ತಿ ನಾರುಗಳಿಗೆ ಗಟ್ಟಿಯಾಗಿ ಬಂಧಿಸುತ್ತದೆ.',
        },
      };
    }

    case 'textile_cutting': {
      const rollSqm = values.rollSqm ?? 24;
      const shirtSqm = values.shirtSqm ?? 1.8;
      const wasteFactor = values.wastePct ?? 12;
      const usableSqm = rollSqm * (1 - wasteFactor / 100);
      const shirts = Math.floor(usableSqm / shirtSqm);
      const lowWaste = wasteFactor <= 15;
      return {
        headline: {
          en: `Cut Yield: ${shirts} garments from ${rollSqm} m² (${wasteFactor}% trim waste)`,
          hi: `कटाई उपज: ${rollSqm} वर्ग मी से ${shirts} वस्त्र (${wasteFactor}% कतरन)`,
          kn: `ಕತ್ತರಿಸುವ ಇಳುವರಿ: ${rollSqm} ಚ.ಮೀ ನಿಂದ ${shirts} ಬಟ್ಟೆಗಳು (${wasteFactor}% ವ್ಯರ್ಥ)`,
        },
        metrics: [
          { label: 'Finished Garments', value: `${shirts}`, good: shirts > 0 },
          { label: 'Trim Waste', value: `${wasteFactor}%`, good: lowWaste },
          { label: 'Usable Fabric', value: `${usableSqm.toFixed(1)} m²`, good: true },
        ],
        visualState: lowWaste ? 'optimal' : 'warning',
        explanation: {
          en: 'Tessellating rectangular patterns tightly across cloth reduces scrap waste below 15%, saving raw cotton, water, and cost per garment.',
          hi: 'पैटर्न को सटाकर काटने से कतरन 15% से कम रहती है और लागत घटती है।',
          kn: 'ಪ್ಯಾಟರ್ನ್‌ಗಳನ್ನು ಸಮರ್ಪಕವಾಗಿ ಜೋಡಿಸಿ ಕತ್ತರಿಸುವುದರಿಂದ ಬಟ್ಟೆ ವ್ಯರ್ಥವಾಗುವುದು 15% ಕ್ಕಿಂತ ಕಡಿಮೆಯಾಗುತ್ತದೆ.',
        },
      };
    }

    case 'const_concrete_mix': {
      const bagsCement = values.cementBags ?? 2; // 1 : 2 : 4 nominal M15 mix
      const sandParts = values.sandRatio ?? 2;
      const gravelParts = values.gravelRatio ?? 4;
      const waterRatio = values.waterCementRatio ?? 0.5;
      const properRatio = sandParts === 2 && gravelParts === 4 && waterRatio >= 0.45 && waterRatio <= 0.55;
      const estVolM3 = Math.round(bagsCement * 0.21 * 100) / 100;
      return {
        headline: {
          en: `Concrete Mix 1:${sandParts}:${gravelParts} (${waterRatio} W/C) -> ~${estVolM3} m³`,
          hi: `कंक्रीट अनुपात 1:${sandParts}:${gravelParts} -> ~${estVolM3} घन मीटर`,
          kn: `ಕಾಂಕ್ರೀಟ್ ಮಿಶ್ರಣ 1:${sandParts}:${gravelParts} -> ~${estVolM3} ಘ.ಮೀ`,
        },
        metrics: [
          { label: 'M15 Standard Ratio', value: `1 : ${sandParts} : ${gravelParts}`, good: properRatio },
          { label: 'Water-Cement Ratio', value: `${waterRatio}`, good: waterRatio >= 0.45 && waterRatio <= 0.55 },
          { label: 'Educational Estimate', value: `~${estVolM3} m³`, good: true },
        ],
        visualState: properRatio ? 'optimal' : 'warning',
        explanation: {
          en: 'Educational model: Standard 1:2:4 mix fills voids cleanly—sand fills gaps between crushed gravel while cement paste coats every grain without excess weakening water.',
          hi: 'शैक्षिक मॉडल: 1:2:4 कंक्रीट मिश्रण में रेत और गिट्टी के बीच रिक्त स्थान सीमेंट से मजबूती से भरते हैं।',
          kn: 'ಶೈಕ್ಷಣಿಕ ಮಾದರಿ: 1:2:4 ಅನುಪಾತದಲ್ಲಿ ಮರಳು ಮತ್ತು ಜಲ್ಲಿ ನಡುವಿನ ಜಾಗವನ್ನು ಸಿಮೆಂಟ್ ಭದ್ರವಾಗಿ ತುಂಬುತ್ತದೆ.',
        },
      };
    }

    case 'const_materials': {
      const materialChoice = values.materialIdx ?? 1; // 1=Bamboo, 2=Reinforced Steel-Concrete, 3=Unfired Clay
      const names = ['Mud Brick', 'Bamboo Truss', 'Steel-Concrete'];
      const scores = [
        { comp: 'Moderate', tens: 'Very Low', eco: 'Lowest CO₂', ok: false },
        { comp: 'Good', tens: 'High Flexible', eco: 'Renewable Local', ok: true },
        { comp: 'Very High', tens: 'High (Steel Rebar)', eco: 'High Embodied Energy', ok: true },
      ];
      const sel = scores[Math.min(2, Math.max(0, materialChoice))];
      return {
        headline: {
          en: `Material Test (${names[Math.min(2, Math.max(0, materialChoice))]}): Compression ${sel.comp} • Tension ${sel.tens}`,
          hi: `सामग्री परीक्षण: संपीड़न ${sel.comp} • तनाव शक्ति ${sel.tens}`,
          kn: `ವಸ್ತು ಪರೀಕ್ಷೆ: ಸಂಕೋಚನ ${sel.comp} • ಎಳೆತ ${sel.tens}`,
        },
        metrics: [
          { label: 'Compression Strength', value: sel.comp, good: sel.ok },
          { label: 'Tension Resistance', value: sel.tens, good: sel.ok },
          { label: 'Sustainability Note', value: sel.eco, good: true },
        ],
        visualState: sel.ok ? 'optimal' : 'warning',
        explanation: {
          en: 'Educational model: Concrete and brick resist squeezing (compression), whereas steel rods or bamboo fibres handle bending and pulling (tension).',
          hi: 'ईंट व कंक्रीट दबाव सहते हैं, जबकि स्टील या बांस खिंचाव (Tension) संभालते हैं।',
          kn: 'ಕಾಂಕ್ರೀಟ್ ಮತ್ತು ಇಟ್ಟಿಗೆ ಒತ್ತಡವನ್ನು ತಡೆದುಕೊಂಡರೆ, ಉಕ್ಕು ಮತ್ತು ಬಿದಿರು ಎಳೆತವನ್ನು ತಡೆಯುತ್ತವೆ.',
        },
      };
    }

    case 'const_crane_load': {
      const loadN = values.loadN ?? 1200;
      const pulleys = values.pulleys ?? 4;
      const effortN = Math.round(loadN / Math.max(1, pulleys));
      const good = pulleys >= 2;
      return {
        headline: {
          en: `Pulley Mechanical Advantage = ${pulleys} -> Effort Needed: ${effortN} N`,
          hi: `घिरनी यांत्रिक लाभ = ${pulleys} -> आवश्यक बल: ${effortN} N`,
          kn: `ಪುಲ್ಲಿ ಯಾಂತ್ರಿಕ ಲಾಭ = ${pulleys} -> ಅಗತ್ಯ ಬಲ: ${effortN} N`,
        },
        metrics: [
          { label: 'Suspended Beam Load', value: `${loadN} N`, good: true },
          { label: 'Effort Force (L ÷ MA)', value: `${effortN} N`, good: effortN <= 400 },
          { label: 'Supporting Ropes', value: `${pulleys}`, good },
        ],
        visualState: good ? 'optimal' : 'warning',
        explanation: {
          en: 'A movable pulley system splits weight across n supporting rope segments, dividing lifting force by n while pulling n× longer cable.',
          hi: 'चल घिरनी प्रणाली (Pulley) वजन को कई रस्सियों में बाँटकर उठाने का बल कम कर देती है।',
          kn: 'ಪುಲ್ಲಿ ವ್ಯವಸ್ಥೆಯು ಭಾರವನ್ನು ಅನೇಕ ಹಗ್ಗಗಳಲ್ಲಿ ಹಂಚಿ ಎತ್ತುವ ಬಲವನ್ನು ಕಡಿಮೆ ಮಾಡುತ್ತದೆ.',
        },
      };
    }

    case 'const_bridge_model': {
      const triangles = values.trussBays ?? 4;
      const loadKg = values.testLoadKg ?? 400;
      const maxSafeKg = triangles * 140;
      const safe = loadKg <= maxSafeKg && triangles >= 3;
      return {
        headline: {
          en: `Educational Truss Model: ${triangles} Triangle Bays hold up to ~${maxSafeKg} kg`,
          hi: `शैक्षिक ट्रस मॉडल: ${triangles} त्रिभुज ~${maxSafeKg} किग्रा भार सहते हैं`,
          kn: `ಶೈಕ್ಷಣಿಕ ಟ್ರಸ್ ಮಾದರಿ: ${triangles} ತ್ರಿಕೋನಗಳು ~${maxSafeKg} ಕೆಜಿ ತಡೆದುಕೊಳ್ಳುತ್ತವೆ`,
        },
        metrics: [
          { label: 'Simulated Span Load', value: `${loadKg} kg`, good: safe },
          { label: 'Triangle Truss Capacity', value: `~${maxSafeKg} kg`, good: triangles >= 3 },
          { label: 'Structural Status', value: safe ? 'Rigid & Stable' : 'Overstressed!', good: safe },
        ],
        visualState: safe ? 'optimal' : 'overload',
        explanation: {
          en: 'Note: Conceptual school geometry model (not a certified structural tool). Triangles cannot deform sideways without changing side lengths, spreading forces across tension and compression struts.',
          hi: 'शैक्षिक मॉडल: त्रिभुज बिना भुजा बदले झुकते नहीं, इसलिए पुलों में त्रिकोणीय ट्रस उपयोग होता है।',
          kn: 'ಶೈಕ್ಷಣಿಕ ಮಾದರಿ: ತ್ರಿಕೋನಗಳು ಆಕಾರ ಬದಲಿಸದೆ ಭಾರವನ್ನು ಸಮವಾಗಿ ಹಂಚುತ್ತವೆ.',
        },
      };
    }
  }
}

export function gradeStationQuestion(
  station: InteractiveStationDefinition,
  userAnswer: string | number,
  lang: Lang
): { correct: boolean; feedback: string } {
  const q: StationQuestionSpec = station.question;
  let correct = false;

  if (q.format === 'numeric') {
    const num =
      typeof userAnswer === 'number'
        ? userAnswer
        : parseFloat(String(userAnswer).replace(/[^0-9.\-]/g, ''));
    if (!Number.isNaN(num) && q.numericAnswer !== undefined) {
      correct = Math.abs(num - q.numericAnswer) <= (q.tolerance ?? 1);
    }
  } else if (q.format === 'fill_blank') {
    const clean = String(userAnswer).trim().toLowerCase().replace(/[.,!?;:]/g, '');
    correct = (q.blankAnswers || []).some((a) => a.toLowerCase() === clean);
  } else if (q.format === 'open') {
    const txt = String(userAnswer).trim().toLowerCase();
    const kws = q.keywords || [];
    const hits = kws.filter((k) => txt.includes(k.toLowerCase())).length;
    correct = txt.length >= 12 && hits >= 1;
  } else {
    const idx = typeof userAnswer === 'number' ? userAnswer : parseInt(String(userAnswer), 10);
    correct = idx === q.correctIndex;
  }

  return {
    correct,
    feedback: correct
      ? q.explanation[lang] || q.explanation.en
      : q.hint[lang] || q.hint.en,
  };
}
