import { Lang, ZoneId } from '../../../learning/types';

export type RiceMillStationId =
  | 'area_receiving'
  | 'area_cleaning'
  | 'area_dehusking'
  | 'area_milling'
  | 'area_packaging'
  | 'area_warehouse';

export interface RiceMillStationDef {
  id: RiceMillStationId;
  order: number;
  icon: string;
  title: Record<Lang, string>;
  areaLabel: Record<Lang, string>;
  teachTopics: string[];
  ncertMappingNote: string;
  relatedZone: ZoneId;
  /** World X/Z coordinates inside the 3D factory */
  position: { x: number; z: number };
  interactRadius: number;
  lakshmiBrief: Record<Lang, string>;
  prediction?: {
    prompt: Record<Lang, string>;
    options: Array<{ id: string; label: Record<Lang, string>; isExpected: boolean }>;
    feedback: Record<Lang, string>;
  };
  question: {
    id: string;
    format: 'mcq' | 'numeric' | 'fill_blank';
    concept: string;
    prompt: Record<Lang, string>;
    options?: Record<Lang, string[]>;
    correctIndex?: number;
    numericAnswer?: number;
    tolerance?: number;
    unit?: string;
    blankAnswers?: string[];
    hint: Record<Lang, string>;
    explanation: Record<Lang, string>;
  };
  xpReward: number;
}

export const RICE_MILL_STATIONS: RiceMillStationDef[] = [
  {
    id: 'area_receiving',
    order: 1,
    icon: '⚖️',
    title: {
      en: 'Area 1: Raw Material Weighing Station',
      hi: 'क्षेत्र 1: कच्चा धान तौल केंद्र',
      kn: 'ವಿಭಾಗ 1: ಕಚ್ಚಾ ಭತ್ತ ತೂಕದ ಕೇಂದ್ರ',
    },
    areaLabel: { en: 'Reception & Weighing', hi: 'रिसेप्शन व तौल', kn: 'ಸ್ವಾಗತ ಮತ್ತು ತೂಕ' },
    teachTopics: ['Mass', 'Weight & Units (kg vs g)', 'Measurement', 'Arithmetic'],
    ncertMappingNote: 'NCERT Class 6 Science Ch. 5 & Math Unit Conversion (verified); Agricultural Batch Economics (interdisciplinary extension)',
    relatedZone: 'farm',
    position: { x: -11.0, z: 5.5 },
    interactRadius: 2.9,
    lakshmiBrief: {
      en: 'Welcome to our rice mill! Today we have received 500 kg of paddy. Measure the incoming batch on our scale and convert kilograms into grams.',
      hi: 'हमारी चावल मिल में स्वागत है! आज 500 किग्रा धान आया है। इसे तौलकर किग्रा से ग्राम में बदलें।',
      kn: 'ನಮ್ಮ ಅಕ್ಕಿ ಗಿರಣಿಗೆ ಸ್ವಾಗತ! ಇಂದು 500 ಕೆಜಿ ಭತ್ತ ಬಂದಿದೆ. ತೂಕ ಮಾಡಿ ಕೆಜಿಯಿಂದ ಗ್ರಾಂಗಳಿಗೆ ಪರಿವರ್ತಿಸಿ.',
    },
    question: {
      id: 'q_rm3d_1',
      format: 'numeric',
      concept: 'Metric Mass Conversion (1 kg = 1,000 g)',
      prompt: {
        en: 'We weighed 500 kg of incoming raw paddy. How many grams (g) is 500 kg?',
        hi: 'तौल काँटे पर 500 किग्रा धान मापा गया। 500 किग्रा कितने ग्राम (g) के बराबर है?',
        kn: 'ನಾವು 500 ಕೆಜಿ ಭತ್ತ ತೂಕ ಮಾಡಿದ್ದೇವೆ. 500 ಕೆಜಿ ಎಷ್ಟು ಗ್ರಾಂ (g) ಗೆ ಸಮ?',
      },
      numericAnswer: 500000,
      tolerance: 50,
      unit: 'g',
      hint: {
        en: 'Multiply kilograms by 1,000 (1 kg = 1,000 g).',
        hi: '500 को 1,000 से गुणा करें।',
        kn: '500 ಅನ್ನು 1,000 ದಿಂದ ಗುಣಿಸಿ.',
      },
      explanation: {
        en: '1 kg = 1,000 g, so 500 kg × 1,000 = 500,000 grams.',
        hi: '1 किग्रा = 1,000 ग्राम, इसलिए 500 × 1,000 = 5,00,000 ग्राम।',
        kn: '1 ಕೆಜಿ = 1,000 ಗ್ರಾಂ, ಆದ್ದರಿಂದ 500 × 1,000 = 5,00,000 ಗ್ರಾಂ.',
      },
    },
    xpReward: 40,
  },
  {
    id: 'area_cleaning',
    order: 2,
    icon: '🌪️',
    title: {
      en: 'Area 2: Grain Cleaning & Conveyor Section',
      hi: 'क्षेत्र 2: अनाज सफ़ाई व कन्वेयर अनुभाग',
      kn: 'ವಿಭಾಗ 2: ಧಾನ್ಯ ಸ್ವಚ್ಛತಾ ವಿಭಾಗ',
    },
    areaLabel: { en: 'Cleaning Line', hi: 'सफ़ाई लाइन', kn: 'ಸ್ವಚ್ಛತಾ ಘಟಕ' },
    teachTopics: ['Separation of Mixtures', 'Sieving & Winnowing', 'Material Properties'],
    ncertMappingNote: 'NCERT Class 6 Science Ch. 9 (Separation of Substances)',
    relatedZone: 'farm',
    position: { x: -10.5, z: -3.5 },
    interactRadius: 2.9,
    lakshmiBrief: {
      en: 'Raw paddy arrives mixed with dry straw, dust, and tiny stones. Start the vibrating screen and cyclone blower to separate impurities cleanly!',
      hi: 'कच्चे धान में सूखे तिनके, धूल व कंकड़ मिले होते हैं। चलनी व पंखा चलाकर अशुद्धियाँ अलग करें।',
      kn: 'ಕಚ್ಚಾ ಭತ್ತದಲ್ಲಿ ಹುಲ್ಲು, ಧೂಳು ಮತ್ತು ಸಣ್ಣ ಕಲ್ಲುಗಳು ಇರುತ್ತವೆ. ಜರಡಿ ಮತ್ತು ಗಾಳಿಯಿಂದ ಅವುಗಳನ್ನು ಬೇರ್ಪಡಿಸಿ.',
    },
    question: {
      id: 'q_rm3d_2',
      format: 'mcq',
      concept: 'Separation of Mixtures — Sieving & Winnowing',
      prompt: {
        en: 'How does our cleaner machine separate BOTH tiny pebbles AND light straw chaff from paddy?',
        hi: 'सफ़ाई मशीन धान से छोटे कंकड़ और हल्का भूसा दोनों को कैसे अलग करती है?',
        kn: 'ಸ್ವಚ್ಛತಾ ಯಂತ್ರವು ಭತ್ತದಿಂದ ಸಣ್ಣ ಕಲ್ಲುಗಳು ಮತ್ತು ಹಗುರ ಹೊಟ್ಟು ಎರಡನ್ನೂ ಹೇಗೆ ಬೇರ್ಪಡಿಸುತ್ತದೆ?',
      },
      options: {
        en: [
          'Mesh sieving separates by particle size, while airflow winnowing removes lighter chaff',
          'Dissolving stones in cold water',
          'Using magnets to attract rice seeds',
          'Freezing the grain into solid ice',
        ],
        hi: [
          'जाली (छानना) आकार के आधार पर तथा हवा (ओसाई) हल्के भूसे को भार के आधार पर अलग करती है',
          'कंकड़ को पानी में घोलकर',
          'चुंबक से चावल खींचकर',
          'दाने जमाकर',
        ],
        kn: [
          'ಜರಡಿ ಗಾತ್ರದ ಆಧಾರದ ಮೇಲೆ ಮತ್ತು ಗಾಳಿ ತೂರುವಿಕೆ ಹಗುರ ಹೊಟ್ಟನ್ನು ತೂಕದ ಆಧಾರದ ಮೇಲೆ ಬೇರ್ಪಡಿಸುತ್ತದೆ',
          'ನೀರಿನಲ್ಲಿ ಕರಗಿಸಿ',
          'ಕಾಂತದಿಂದ ಎಳೆದು',
          'ಮಂಜುಗಡ್ಡೆ ಮಾಡಿ',
        ],
      },
      correctIndex: 0,
      hint: {
        en: 'Two physical properties are used: size (mesh holes) and weight in air.',
        hi: 'आकार (जाली) और हवा में वजन (ओसाई) के सिद्धांत को सोचें।',
        kn: 'ಗಾತ್ರ (ಜರಡಿ) ಮತ್ತು ಗಾಳಿಯಲ್ಲಿ ತೂಕದ ವ್ಯತ್ಯಾಸವನ್ನು ಗಮನಿಸಿ.',
      },
      explanation: {
        en: 'Vibrating sieves filter oversized/undersized solids by size, while fan airflow blows away low-density husk/chaff.',
        hi: 'कंपन करने वाली छलनी आकार से व तेज हवा कम घनत्व वाले तिनकों को भार से अलग करती है।',
        kn: 'ಜರಡಿಯು ಗಾತ್ರದಿಂದ ಮತ್ತು ಗಾಳಿಯು ಕಡಿಮೆ ಸಾಂದ್ರತೆಯ ಕಸವನ್ನು ತೂಕದಿಂದ ಬೇರ್ಪಡಿಸುತ್ತದೆ.',
      },
    },
    xpReward: 45,
  },
  {
    id: 'area_dehusking',
    order: 3,
    icon: '⚙️',
    title: {
      en: 'Area 3: Rubber-Roll Dehusking Section',
      hi: 'क्षेत्र 3: छिलका उतार (डिहस्किंग) अनुभाग',
      kn: 'ವಿಭಾಗ 3: ಹೊಟ್ಟು ತೆಗೆಯುವ ವಿಭಾಗ',
    },
    areaLabel: { en: 'Dehusker Rollers', hi: 'रोलर मशीन', kn: 'ರೋಲರ್ ಯಂತ್ರ' },
    teachTopics: ['Friction & Shear Forces', 'Rotational Energy Transfer', 'By-product Separation'],
    ncertMappingNote: 'NCERT Class 8 Science Ch. 5 & Ch. 9 (Forces & Friction)',
    relatedZone: 'well',
    position: { x: -2.0, z: -4.5 },
    interactRadius: 2.9,
    lakshmiBrief: {
      en: 'Two rubber rollers spin at slightly different speeds. Their friction peels the tough outer silica husk cleanly without crushing the inner rice kernel!',
      hi: 'दो रबर रोलर अलग गति से घूमते हैं। उनके घर्षण से बाहरी भूसी बिना दाना तोड़े उतर जाती है।',
      kn: 'ಎರಡು ರಬ್ಬರ್ ರೋಲರ್‌ಗಳು ಬೇರೆ ವೇಗದಲ್ಲಿ ತಿರುಗುತ್ತವೆ. ಅವುಗಳ ಘರ್ಷಣೆಯಿಂದ ಸಿಪ್ಪೆ ಬೇರ್ಪಡುತ್ತದೆ.',
    },
    question: {
      id: 'q_rm3d_3',
      format: 'fill_blank',
      concept: 'Friction Force in Mechanical Dehusking',
      prompt: {
        en: 'Fill in the blank: The opposing contact force between two different-speed rubber rollers that peels paddy husk is called ________.',
        hi: 'रिक्त स्थान भरें: अलग गति वाले दो रबर रोलरों के बीच छिलका उतारने वाले संपर्क बल को ________ (Friction) कहते हैं।',
        kn: 'ಖಾಲಿ ಜಾಗ ತುಂಬಿ: ಭತ್ತದ ಸಿಪ್ಪೆ ತೆಗೆಯಲು ರೋಲರ್‌ಗಳ ನಡುವೆ ಕೆಲಸ ಮಾಡುವ ಸಂಪರ್ಕ ಬಲವನ್ನು ________ ಎನ್ನುತ್ತಾರೆ.',
      },
      blankAnswers: ['friction', 'shear'],
      hint: {
        en: 'Force opposing relative motion between surfaces in contact.',
        hi: 'अंग्रेजी शब्द: friction।',
        kn: 'ಇಂಗ್ಲಿಷ್ ಪದ: friction.',
      },
      explanation: {
        en: 'Controlled shear friction between differential-speed rollers strips the husk while preserving brown rice kernels.',
        hi: 'अलग गति वाले रोलरों का घर्षण (Friction) सुरक्षित रूप से छिलका उतारता है।',
        kn: 'ರೋಲರ್‌ಗಳ ನಡುವಿನ ಘರ್ಷಣೆಯು (Friction) ಧಾನ್ಯವನ್ನು ಒಡೆಯದೆ ಹೊಟ್ಟನ್ನು ತೆಗೆಯುತ್ತದೆ.',
      },
    },
    xpReward: 45,
  },
  {
    id: 'area_milling',
    order: 4,
    icon: '🔬',
    title: {
      en: 'Area 4: Milling & Quality Inspection',
      hi: 'क्षेत्र 4: मिलिंग एवं गुणवत्ता जाँच',
      kn: 'ವಿಭಾಗ 4: ಮಿಲ್ಲಿಂಗ್ ಮತ್ತು ಗುಣಮಟ್ಟ ಪರೀಕ್ಷೆ',
    },
    areaLabel: { en: 'Milling & QA Table', hi: 'मिलिंग व गुणवत्ता', kn: 'ಮಿಲ್ಲಿಂಗ್ ಮತ್ತು ಪರೀಕ್ಷೆ' },
    teachTopics: ['Percentages & Ratios', 'Mass Balance', 'Recovery Efficiency'],
    ncertMappingNote: 'NCERT Class 7–8 Comparing Quantities & Mass Conservation (Interdisciplinary Mill Efficiency Model)',
    relatedZone: 'farm',
    position: { x: 6.5, z: -4.0 },
    interactRadius: 2.9,
    lakshmiBrief: {
      en: 'Before polishing, predict the mass balance! Does 500 kg of paddy become 500 kg of rice, or do husk, bran, and impurities account for the difference?',
      hi: 'पॉलिश करने से पहले अनुमान लगाएँ: क्या 500 किग्रा धान से पूरा 500 किग्रा चावल बनेगा?',
      kn: 'ಮಿಲ್ಲಿಂಗ್ ಮಾಡುವ ಮೊದಲು ಊಹಿಸಿ: 500 ಕೆಜಿ ಭತ್ತದಿಂದ ಪೂರ್ಣ 500 ಕೆಜಿ ಅಕ್ಕಿ ಸಿಗುತ್ತದೆಯೇ?',
    },
    prediction: {
      prompt: {
        en: 'Predict: Do you think the weight of the final milled rice output will equal the 500 kg incoming paddy weight?',
        hi: 'अनुमान लगाएँ: क्या अंतिम तैयार चावल का वजन पूरे 500 किग्रा कच्चे धान के बराबर होगा?',
        kn: 'ಊಹಿಸಿ: ಅಂತಿಮ ಅಕ್ಕಿಯ ತೂಕವು ಕಚ್ಚಾ 500 ಕೆಜಿ ಭತ್ತದ ತೂಕಕ್ಕೆ ಸಮವಾಗಿರುತ್ತದೆಯೇ?',
      },
      options: [
        {
          id: 'less_byproducts',
          label: {
            en: 'No — output is lower (~65% illustrative recovery) because husks, bran & impurities separate out',
            hi: 'नहीं — चावल कम (~65%) होगा क्योंकि भूसी, चोकर व कचरा अलग होता है',
            kn: 'ಇಲ್ಲ — ಅಕ್ಕಿ ಕಡಿಮೆ (~65%) ಇರುತ್ತದೆ ಏಕೆಂದರೆ ಹೊಟ್ಟು ಮತ್ತು ಕಸ ಬೇರ್ಪಡುತ್ತದೆ',
          },
          isExpected: true,
        },
        {
          id: 'equal_500',
          label: {
            en: 'Yes — all 500 kg turns into edible white rice with zero byproducts',
            hi: 'हाँ — पूरा 500 किग्रा बिना किसी अवशेष के चावल बन जाएगा',
            kn: 'ಹೌದು — ಪೂರ್ಣ 500 ಕೆಜಿ ಅಕ್ಕಿಯಾಗುತ್ತದೆ',
          },
          isExpected: false,
        },
      ],
      feedback: {
        en: 'Great scientific intuition! Total mass is conserved across rice + husk + bran + impurities (~65% edible rice in our educational model).',
        hi: 'बिल्कुल सही! कुल द्रव्यमान चावल + भूसी + चोकर + कचरे में बँटता है।',
        kn: 'ಸರಿಯಾದ ಚಿಂತನೆ! ಒಟ್ಟು ತೂಕವು ಅಕ್ಕಿ + ಹೊಟ್ಟು + ತೌಡು + ಕಸವಾಗಿ ವಿಭಜನೆಯಾಗುತ್ತದೆ.',
      },
    },
    question: {
      id: 'q_rm3d_4',
      format: 'numeric',
      concept: 'Percentage Recovery Output Calculation',
      prompt: {
        en: 'Using our editable 65% educational recovery rate, how many kg of milled rice are produced from 500 kg of paddy?',
        hi: '65% शैक्षिक रिकवरी दर से 500 किग्रा धान से कितने किग्रा चावल प्राप्त होगा?',
        kn: '65% ಶೈಕ್ಷಣಿಕ ಇಳುವರಿ ದರದಂತೆ 500 ಕೆಜಿ ಭತ್ತದಿಂದ ಎಷ್ಟು ಕೆಜಿ ಅಕ್ಕಿ ಸಿಗುತ್ತದೆ?',
      },
      numericAnswer: 325,
      tolerance: 1,
      unit: 'kg',
      hint: {
        en: 'Compute 500 × 0.65.',
        hi: '500 × 0.65 की गुणा करें।',
        kn: '500 × 0.65 ಗುಣಿಸಿ.',
      },
      explanation: {
        en: '500 kg × 65% (0.65) = 325 kg of milled rice! The remaining 175 kg comprises husk, bran, and removed impurities.',
        hi: '500 × 0.65 = 325 किग्रा तैयार चावल और 175 किग्रा भूसी/चोकर/कचरा।',
        kn: '500 × 0.65 = 325 ಕೆಜಿ ಅಕ್ಕಿ ಹಾಗೂ ಉಳಿದ 175 ಕೆಜಿ ಹೊಟ್ಟು/ತೌಡು/ಕಸ.',
      },
    },
    xpReward: 50,
  },
  {
    id: 'area_packaging',
    order: 5,
    icon: '📦',
    title: {
      en: 'Area 5: Automated Packaging & Weighing Line',
      hi: 'क्षेत्र 5: पैकेजिंग व तौल लाइन',
      kn: 'ವಿಭಾಗ 5: ಪ್ಯಾಕೇಜಿಂಗ್ ಮತ್ತು ತೂಕ ವಿಭಾಗ',
    },
    areaLabel: { en: 'Packaging Line', hi: 'पैकिंग कन्वेयर', kn: 'ಪ್ಯಾಕಿಂಗ್ ವಿಭಾಗ' },
    teachTopics: ['Division & Remainders', 'Packet Mass Sizing', 'Production Planning'],
    ncertMappingNote: 'NCERT Class 6–7 Multiplication, Division & Commercial Units',
    relatedZone: 'house',
    position: { x: 10.5, z: 2.5 },
    interactRadius: 2.9,
    lakshmiBrief: {
      en: 'Choose sack sizes (e.g., 25 kg or 10 kg), run the packaging conveyor, and compute how many complete bags fill from 325 kg rice!',
      hi: 'बोरी का आकार चुनें (जैसे 25 किग्रा या 10 किग्रा) और 325 किग्रा चावल से भरी कुल बोरियाँ गिनें।',
      kn: 'ಚೀಲದ ತೂಕ ಆಯ್ಕೆ ಮಾಡಿ (ಉದಾ. 25 ಕೆಜಿ), 325 ಕೆಜಿ ಅಕ್ಕಿಯಿಂದ ಎಷ್ಟು ಚೀಲ ತುಂಬುತ್ತದೆ ಎಂದು ಲೆಕ್ಕಹಾಕಿ.',
    },
    question: {
      id: 'q_rm3d_5',
      format: 'numeric',
      concept: 'Division & Exact Packaging Capacity',
      prompt: {
        en: 'From 325 kg of milled rice, how many full 25 kg packets can our packaging conveyor fill?',
        hi: '325 किग्रा चावल से 25 किग्रा के कितने पूरे पैकेट भरे जा सकते हैं?',
        kn: '325 ಕೆಜಿ ಅಕ್ಕಿಯಿಂದ 25 ಕೆಜಿಯ ಎಷ್ಟು ಪೂರ್ಣ ಪ್ಯಾಕೆಟ್‌ಗಳನ್ನು ತುಂಬಬಹುದು?',
      },
      numericAnswer: 13,
      tolerance: 0.2,
      unit: 'bags',
      hint: {
        en: 'Divide 325 ÷ 25.',
        hi: '325 ÷ 25 भाग करें।',
        kn: '325 ÷ 25 ಭಾಗಿಸಿ.',
      },
      explanation: {
        en: '325 kg ÷ 25 kg/packet = 13 exact packets with 0 kg left loose.',
        hi: '325 ÷ 25 = 13 पूरे पैकेट (शेष 0 किग्रा)।',
        kn: '325 ÷ 25 = 13 ಪೂರ್ಣ ಪ್ಯಾಕೆಟ್‌ಗಳು.',
      },
    },
    xpReward: 45,
  },
  {
    id: 'area_warehouse',
    order: 6,
    icon: '🚚',
    title: {
      en: 'Area 6: Warehouse, Economics & Dispatch Bay',
      hi: 'क्षेत्र 6: गोदाम, अर्थशास्त्र व प्रेषण केंद्र',
      kn: 'ವಿಭಾಗ 6: ಗೋದಾಮು, ಅರ್ಥಶಾಸ್ತ್ರ ಮತ್ತು ರವಾನೆ',
    },
    areaLabel: { en: 'Warehouse & Dispatch', hi: 'गोदाम व डिस्पैच', kn: 'ಗೋದಾಮು ಮತ್ತು ರವಾನೆ' },
    teachTopics: ['Inventory Subtraction', 'Energy & Labour Costs', 'Illustrative Profit/Loss'],
    ncertMappingNote: 'NCERT Class 7–8 Comparing Quantities (Profit & Loss + Interdisciplinary Mill Economics)',
    relatedZone: 'solar',
    position: { x: 3.0, z: 6.0 },
    interactRadius: 2.9,
    lakshmiBrief: {
      en: 'Inspect finished stacks in the warehouse, dispatch an order cleanly, and review illustrative electricity, labour, transport costs, and profit/loss!',
      hi: 'गोदाम स्टॉक की जाँच करें, ऑर्डर भेजें और बिजली, श्रम व परिवहन लागत का आर्थिक विवरण देखें।',
      kn: 'ಗೋದಾಮು ದಾಸ್ತಾನು ಪರಿಶೀಲಿಸಿ, ಆರ್ಡರ್ ರವಾನಿಸಿ ಮತ್ತು ವಿದ್ಯುತ್, ಕೂಲಿ, ಸಾಗಣೆ ವೆಚ್ಚ ಹಾಗೂ ಲಾಭ-ನಷ್ಟ ಲೆಕ್ಕಹಾಕಿ.',
    },
    question: {
      id: 'q_rm3d_6',
      format: 'numeric',
      concept: 'Warehouse Inventory & Dispatch Accounting',
      prompt: {
        en: 'If 13 full rice bags (25 kg each) are stacked in our warehouse and we dispatch 9 bags to the village market, how many bags remain in stock?',
        hi: 'गोदाम में रखी 13 बोरियों में से 9 बोरियाँ बाजार भेजने के बाद कितनी बोरियाँ शेष बचेंगी?',
        kn: 'ಗೋದಾಮಿನಲ್ಲಿರುವ 13 ಚೀಲಗಳಲ್ಲಿ 9 ಚೀಲಗಳನ್ನು ಮಾರುಕಟ್ಟೆಗೆ ಕಳುಹಿಸಿದರೆ ಇನ್ನೆಷ್ಟು ಚೀಲಗಳು ಉಳಿಯುತ್ತವೆ?',
      },
      numericAnswer: 4,
      tolerance: 0.2,
      unit: 'bags',
      hint: {
        en: 'Subtract 13 − 9.',
        hi: '13 − 9 घटाएँ।',
        kn: '13 − 9 ಕಳೆಯಿರಿ.',
      },
      explanation: {
        en: '13 bags − 9 dispatched = 4 bags (100 kg) remaining safely stored on pallets.',
        hi: '13 − 9 = 4 बोरियाँ (100 किग्रा) शेष स्टॉक।',
        kn: '13 − 9 = 4 ಚೀಲಗಳು (100 ಕೆಜಿ) ದಾಸ್ತಾನು ಉಳಿದಿದೆ.',
      },
    },
    xpReward: 60,
  },
];
