import { Lang, ZoneId } from '../../learning/types';

export type CivicCenterId =
  | 'village_hospital'
  | 'railway_station'
  | 'village_marketplace'
  | 'cooperative_bank';

export interface VillageNpcDef {
  id: string;
  spriteKey: string;
  icon: string;
  name: Record<Lang, string>;
  role: Record<Lang, string>;
  tileX: number;
  tileY: number;
  /** Multiple rotating dialogues so NPCs don't repeat the exact same greeting */
  dialogues: Record<Lang, string[]>;
  offerLabel: Record<Lang, string>;
  /** Target experience launched when accepted */
  targetKind: 'civic' | 'core_lab' | 'learning_house';
  targetId: CivicCenterId | ZoneId | string;
  curriculumEntityKey: string;
  xpReward: number;
}

export interface VillageEventDef {
  id: string;
  icon: string;
  title: Record<Lang, string>;
  subtitle: Record<Lang, string>;
  targetKind: 'civic' | 'core_lab';
  targetId: CivicCenterId | ZoneId;
  bonusXp: number;
  curriculumEntityKey: string;
}

export const CIVIC_BUILDING_TITLES: Record<CivicCenterId, Record<Lang, string>> = {
  village_hospital: {
    en: 'Village Hospital & Health Centre',
    hi: 'गाँव अस्पताल एवं स्वास्थ्य केंद्र',
    kn: 'ಗ್ರಾಮ ಆಸ್ಪತ್ರೆ ಮತ್ತು ಆರೋಗ್ಯ ಕೇಂದ್ರ',
  },
  railway_station: {
    en: 'Village Railway Station',
    hi: 'गाँव रेलवे स्टेशन',
    kn: 'ಗ್ರಾಮ ರೈಲ್ವೆ ನಿಲ್ದಾಣ',
  },
  village_marketplace: {
    en: 'Village Marketplace (5 Shops)',
    hi: 'गाँव बाज़ार (5 दुकानें)',
    kn: 'ಗ್ರಾಮ ಮಾರುಕಟ್ಟೆ (5 ಅಂಗಡಿಗಳು)',
  },
  cooperative_bank: {
    en: 'Village Cooperative Bank',
    hi: 'गाँव सहकारी बैंक',
    kn: 'ಗ್ರಾಮ ಸಹಕಾರಿ ಬ್ಯಾಂಕ್',
  },
};

export const VILLAGE_NPCS: VillageNpcDef[] = [
  {
    id: 'npc_dr_meera',
    spriteKey: 'npc_doctor',
    icon: '👩‍⚕️',
    name: { en: 'Dr. Meera', hi: 'डॉ. मीरा', kn: 'ಡಾ. ಮೀರಾ' },
    role: { en: 'Village Doctor', hi: 'ग्राम चिकित्सक', kn: 'ಗ್ರಾಮ ವೈದ್ಯರು' },
    tileX: 7.0,
    tileY: 48.2,
    dialogues: {
      en: [
        'Hello {name}! Would you like to discover how the human heart pumps blood around the body?',
        'Welcome to the Village Hospital, {name}! Shall we explore human organs or check Science vs. Myth?',
        'Hi {name}! Remember, asking science questions about growing up and health is always healthy and safe.',
      ],
      hi: [
        'नमस्ते {name}! क्या आप जानना चाहेंगे कि मानव हृदय शरीर में रक्त कैसे पंप करता है?',
        'गाँव अस्पताल में स्वागत है, {name}! क्या हम मानव अंगों या "विज्ञान या मिथक" का पता लगाएँ?',
        'नमस्ते {name}! स्वास्थ्य और किशोरावस्था के बारे में वैज्ञानिक सवाल पूछना हमेशा अच्छा होता है।',
      ],
      kn: [
        'ನಮಸ್ಕಾರ {name}! ಮಾನವನ ಹೃದಯವು ದೇಹದಾದ್ಯಂತ ರಕ್ತವನ್ನು ಹೇಗೆ ಪಂಪ್ ಮಾಡುತ್ತದೆ ಎಂದು ತಿಳಿಯೋಣವೇ?',
        'ಗ್ರಾಮ ಆಸ್ಪತ್ರೆಗೆ ಸುಸ್ವಾಗತ, {name}! ಮಾನವ ಅಂಗಗಳು ಅಥವಾ "ವಿಜ್ಞಾನ ಅಥವಾ ಮಿಥ್ಯ" ಪರೀಕ್ಷಿಸೋಣವೇ?',
        'ಹಲೋ {name}! ಬೆಳೆಯುವ ವಯಸ್ಸು ಮತ್ತು ಆರೋಗ್ಯದ ಬಗ್ಗೆ ವೈಜ್ಞಾನಿಕವಾಗಿ ತಿಳಿದುಕೊಳ್ಳುವುದು ಬಹಳ ಮುಖ್ಯ.',
      ],
    },
    offerLabel: { en: 'Enter Village Hospital', hi: 'अस्पताल में जाएँ', kn: 'ಆಸ್ಪತ್ರೆಗೆ ಪ್ರವೇಶಿಸಿ' },
    targetKind: 'civic',
    targetId: 'village_hospital',
    curriculumEntityKey: 'village_hospital',
    xpReward: 40,
  },
  {
    id: 'npc_nurse_kavita',
    spriteKey: 'npc_nurse',
    icon: '🩺',
    name: { en: 'Nurse Kavita', hi: 'नर्स कविता', kn: 'ನರ್ಸ್ ಕವಿತಾ' },
    role: { en: 'Community Health Nurse', hi: 'सामुदायिक स्वास्थ्य नर्स', kn: 'ಆರೋಗ್ಯ ದಾದಿ' },
    tileX: 10.6,
    tileY: 45.8,
    dialogues: {
      en: [
        'Hi {name}! Clean water, handwashing, and knowing how your body grows keep our whole village healthy!',
        'Hello {name}! Would you like to visit our private "Growing Up & Understanding Your Body" learning room?',
      ],
      hi: [
        'नमस्ते {name}! स्वच्छ जल, हाथ धोना और अपने शरीर को समझना पूरे गाँव को स्वस्थ रखता है!',
        'हैलो {name}! क्या आप हमारे निजी "बड़े होना और अपने शरीर को समझना" कक्ष में सीखना चाहेंगे?',
      ],
      kn: [
        'ನಮಸ್ಕಾರ {name}! ಶುದ್ಧ ನೀರು, ಕೈ ತೊಳೆಯುವುದು ಮತ್ತು ದೇಹದ ಬೆಳವಣಿಗೆಯನ್ನು ತಿಳಿಯುವುದು ಆರೋಗ್ಯಕ್ಕೆ ಮುಖ್ಯ!',
        'ಹಲೋ {name}! ನಮ್ಮ ಸುರಕ್ಷಿತ "ಬೆಳೆಯುವ ವಯಸ್ಸು ಮತ್ತು ನಿಮ್ಮ ದೇಹವನ್ನು ತಿಳಿಯಿರಿ" ವಿಭಾಗವನ್ನು ನೋಡೋಣವೇ?',
      ],
    },
    offerLabel: { en: 'Explore Health Lab', hi: 'स्वास्थ्य प्रयोगशाला खोलें', kn: 'ಆರೋಗ್ಯ ಲ್ಯಾಬ್ ತೆರೆಯಿರಿ' },
    targetKind: 'civic',
    targetId: 'village_hospital',
    curriculumEntityKey: 'village_hospital',
    xpReward: 35,
  },
  {
    id: 'npc_station_master_raj',
    spriteKey: 'npc_station_master',
    icon: '🚉',
    name: { en: 'Station Master Raj', hi: 'स्टेशन मास्टर राज', kn: 'ಸ್ಟೇಷನ್ ಮಾಸ್ಟರ್ ರಾಜ್' },
    role: { en: 'Railway Station Master', hi: 'रेलवे स्टेशन मास्टर', kn: 'ರೈಲ್ವೆ ನಿಲ್ದಾಣಾಧಿಕಾರಿ' },
    tileX: 49.5,
    tileY: 48.0,
    dialogues: {
      en: [
        'All aboard, {name}! Can you figure out how long the Gaon Express will take to cover 120 km?',
        'Welcome to the platform, {name}! Our train timetable needs a sharp math explorer—can you help?',
        'Hello {name}! Let’s experiment with Speed = Distance ÷ Time right here on the railway tracks!',
      ],
      hi: [
        'स्वागत है, {name}! क्या आप बता सकते हैं कि गाँव एक्सप्रेस 120 किमी तय करने में कितना समय लेगी?',
        'प्लेटफ़ॉर्म पर स्वागत है, {name}! हमारी ट्रेन समय-सारणी की गणना में क्या आप मदद करेंगे?',
        'नमस्ते {name}! आइए रेलवे ट्रैक पर चाल = दूरी ÷ समय का प्रयोग करें!',
      ],
      kn: [
        'ಸುಸ್ವಾಗತ {name}! ಗಾಂವ್ ಎಕ್ಸ್‌ಪ್ರೆಸ್ 120 ಕಿ.ಮೀ ದೂರವನ್ನು ಕ್ರಮಿಸಲು ಎಷ್ಟು ಸಮಯ ತೆಗೆದುಕೊಳ್ಳುತ್ತದೆ ಎಂದು ಲೆಕ್ಕ ಹಾಕುವಿರಾ?',
        'ಪ್ಲಾಟ್‌ಫಾರ್ಮ್‌ಗೆ ಸ್ವಾಗತ {name}! ರೈಲು ವೇಳಾಪಟ್ಟಿ ಲೆಕ್ಕಾಚಾರದಲ್ಲಿ ಸಹಾಯ ಮಾಡುವಿರಾ?',
        'ನಮಸ್ಕಾರ {name}! ವೇಗ = ದೂರ ÷ ಸಮಯ ಸೂತ್ರವನ್ನು ಇಲ್ಲಿ ಪ್ರಯೋಗಿಸೋಣ!',
      ],
    },
    offerLabel: { en: 'Open Railway Lab', hi: 'रेलवे लैब खोलें', kn: 'ರೈಲ್ವೆ ಲ್ಯಾಬ್ ತೆರೆಯಿರಿ' },
    targetKind: 'civic',
    targetId: 'railway_station',
    curriculumEntityKey: 'railway_station',
    xpReward: 40,
  },
  {
    id: 'npc_conductor_salim',
    spriteKey: 'npc_conductor',
    icon: '🎟️',
    name: { en: 'Conductor Salim', hi: 'कंडक्टर सलीम', kn: 'ಕಂಡಕ್ಟರ್ ಸಲೀಮ್' },
    role: { en: 'Train Ticket Inspector', hi: 'टिकट निरीक्षक', kn: 'ಟಿಕೆಟ್ ಪರಿಶೀಲಕರು' },
    tileX: 45.2,
    tileY: 48.0,
    dialogues: {
      en: [
        'Tickets please, {name}! Help a family calculate their train fare with student discounts at the counter.',
        'Hi {name}! Compare two trains on our live motion track to see which arrives earliest!',
      ],
      hi: [
        'टिकट कृपया, {name}! टिकट काउंटर पर परिवार के किराये और छात्र छूट की गणना में मदद करें।',
        'नमस्ते {name}! देखें कि हमारे लाइव मोशन ट्रैक पर कौन-सी ट्रेन पहले पहुँचती है!',
      ],
      kn: [
        'ಟಿಕೆಟ್ ದಯವಿಟ್ಟು {name}! ಟಿಕೆಟ್ ಕೌಂಟರ್‌ನಲ್ಲಿ ಕುಟುಂಬದ ಪ್ರಯಾಣ ದರ ಮತ್ತು ರಿಯಾಯಿತಿ ಲೆಕ್ಕ ಹಾಕಿ.',
        'ಹಲೋ {name}! ಯಾವ ರೈಲು ಬೇಗ ತಲುಪುತ್ತದೆ ಎಂದು ಲೈವ್ ಚಲನೆಯ ಟ್ರ್ಯಾಕ್‌ನಲ್ಲಿ ನೋಡೋಣ!',
      ],
    },
    offerLabel: { en: 'Visit Ticket Counter', hi: 'टिकट काउंटर पर जाएँ', kn: 'ಟಿಕೆಟ್ ಕೌಂಟರ್ ತೆರೆಯಿರಿ' },
    targetKind: 'civic',
    targetId: 'railway_station',
    curriculumEntityKey: 'railway_station',
    xpReward: 35,
  },
  {
    id: 'npc_shopkeeper_mohan',
    spriteKey: 'npc_shopkeeper',
    icon: '🛒',
    name: { en: 'Mohan Bhai', hi: 'मोहन भाई', kn: 'ಮೋಹನ್ ಭಾಯಿ' },
    role: { en: 'Village Shopkeeper', hi: 'दुकानदार', kn: 'ಅಂಗಡಿ ಮಾಲೀಕರು' },
    tileX: 34.5,
    tileY: 48.2,
    dialogues: {
      en: [
        'Namaste {name}! Can you calculate how much profit I made selling 10 notebooks today?',
        'Welcome to the Village Market, {name}! Step behind the counter and help customers calculate their bills!',
        'Hello {name}! Festival discounts are live—can you figure out the final price after 15% off?',
      ],
      hi: [
        'नमस्ते {name}! क्या आप गणना कर सकते हैं कि आज 10 कॉपियाँ बेचकर मुझे कितना लाभ हुआ?',
        'गाँव बाज़ार में स्वागत है, {name}! काउंटर पर आएँ और ग्राहकों का बिल बनाने में मदद करें!',
        'हैलो {name}! त्यौहार छूट चल रही है—क्या आप 15% छूट के बाद अंतिम मूल्य निकाल सकते हैं?',
      ],
      kn: [
        'ನಮಸ್ಕಾರ {name}! ಇಂದು 10 ನೋಟ್‌ಬುಕ್ ಮಾರಿ ನನಗೆ ಎಷ್ಟು ಲಾಭವಾಯಿತು ಎಂದು ಲೆಕ್ಕ ಹಾಕುವಿರಾ?',
        'ಗ್ರಾಮ ಮಾರುಕಟ್ಟೆಗೆ ಸ್ವಾಗತ {name}! ಗ್ರಾಹಕರ ಬಿಲ್ ಮತ್ತು ಚಿಲ್ಲರೆ ಲೆಕ್ಕಾಚಾರದಲ್ಲಿ ಸಹಾಯ ಮಾಡಿ!',
        'ಹಲೋ {name}! 15% ರಿಯಾಯಿತಿ ನಂತರ ಅಂತಿಮ ಬೆಲೆ ಎಷ್ಟಾಗುತ್ತದೆ ಎಂದು ಕಂಡುಹಿಡಿಯಿರಿ!',
      ],
    },
    offerLabel: { en: 'Open Village Market', hi: 'गाँव बाज़ार खोलें', kn: 'ಮಾರುಕಟ್ಟೆ ತೆರೆಯಿರಿ' },
    targetKind: 'civic',
    targetId: 'village_marketplace',
    curriculumEntityKey: 'village_marketplace',
    xpReward: 40,
  },
  {
    id: 'npc_vendor_lakshmi',
    spriteKey: 'npc_vendor',
    icon: '🥬',
    name: { en: 'Lakshmi Akka', hi: 'लक्ष्मी अक्का', kn: 'ಲಕ್ಷ್ಮಿ ಅಕ್ಕ' },
    role: { en: 'Fresh Vegetable Vendor', hi: 'सब्जी विक्रेता', kn: 'ತರಕಾರಿ ವ್ಯಾಪಾರಿ' },
    tileX: 38.6,
    tileY: 48.2,
    dialogues: {
      en: [
        'Fresh harvest, {name}! Help me weigh 2 kg rice, 1 kg sugar, and 3 kg vegetables and find the exact change!',
        'Hello {name}! Comparing prices per kilogram helps every family save money at the bazaar.',
      ],
      hi: [
        'ताज़ी सब्ज़ियाँ, {name}! 2 किग्रा चावल, 1 किग्रा चीनी और 3 किग्रा सब्ज़ियों का बिल बनाने में मदद करें!',
        'नमस्ते {name}! प्रति किलोग्राम कीमत की तुलना करने से हर परिवार की बचत होती है।',
      ],
      kn: [
        'ತಾಜಾ ತರಕಾರಿಗಳು {name}! 2 ಕೆ.ಜಿ ಅಕ್ಕಿ, 1 ಕೆ.ಜಿ ಸಕ್ಕರೆ ಮತ್ತು 3 ಕೆ.ಜಿ ತರಕಾರಿಗಳ ಒಟ್ಟು ಬಿಲ್ ಲೆಕ್ಕ ಹಾಕಿ!',
        'ನಮಸ್ಕಾರ {name}! ಪ್ರತಿ ಕಿಲೋಗ್ರಾಂ ಬೆಲೆ ಹೋಲಿಸುವುದರಿಂದ ಕುಟುಂಬಕ್ಕೆ ಹಣ ಉಳಿತಾಯವಾಗುತ್ತದೆ.',
      ],
    },
    offerLabel: { en: 'Help at Market Stall', hi: 'दुकान पर मदद करें', kn: 'ಅಂಗಡಿಯಲ್ಲಿ ಸಹಾಯ ಮಾಡಿ' },
    targetKind: 'civic',
    targetId: 'village_marketplace',
    curriculumEntityKey: 'village_marketplace',
    xpReward: 35,
  },
  {
    id: 'npc_bank_manager_suresh',
    spriteKey: 'npc_bank_manager',
    icon: '🏦',
    name: { en: 'Manager Suresh', hi: 'प्रबंधक सुरेश', kn: 'ಮ್ಯಾನೇಜರ್ ಸುರೇಶ್' },
    role: { en: 'Cooperative Bank Manager', hi: 'सहकारी बैंक प्रबंधक', kn: 'ಸಹಕಾರಿ ಬ್ಯಾಂಕ್ ವ್ಯವಸ್ಥಾಪಕರು' },
    tileX: 19.0,
    tileY: 48.2,
    dialogues: {
      en: [
        'Welcome, {name}! Can you help me calculate the Simple Interest on a village farmer’s deposit?',
        'Hello {name}! Open your virtual educational wallet inside the Cooperative Bank and practice saving!',
        'Good day, {name}! Can you help a village family plan a ₹12,000 monthly budget without overspending?',
      ],
      hi: [
        'स्वागत है, {name}! क्या आप किसान की जमा राशि पर साधारण ब्याज की गणना करने में मदद करेंगे?',
        'नमस्ते {name}! सहकारी बैंक में अपना शैक्षिक वॉलेट खोलें और बचत का अभ्यास करें!',
        'शुभ दिन, {name}! क्या आप एक परिवार का ₹12,000 मासिक बजट बनाने में मदद करेंगे?',
      ],
      kn: [
        'ಸುಸ್ವಾಗತ {name}! ರೈತರ ಠೇವಣಿಯ ಸರಳ ಬಡ್ಡಿಯನ್ನು ಲೆಕ್ಕಾಚಾರ ಮಾಡಲು ಸಹಾಯ ಮಾಡುವಿರಾ?',
        'ನಮಸ್ಕಾರ {name}! ಸಹಕಾರಿ ಬ್ಯಾಂಕ್‌ನಲ್ಲಿ ನಿಮ್ಮ ಶೈಕ್ಷಣಿಕ ವಾಲೆಟ್ ತೆರೆದು ಉಳಿತಾಯ ಅಭ್ಯಾಸ ಮಾಡಿ!',
        'ಶುಭದಿನ {name}! ₹12,000 ಮಾಸಿಕ ಕುಟುಂಬದ ಬಜೆಟ್ ಯೋಜಿಸಲು ಸಹಾಯ ಮಾಡುವಿರಾ?',
      ],
    },
    offerLabel: { en: 'Enter Cooperative Bank', hi: 'सहकारी बैंक में जाएँ', kn: 'ಸಹಕಾರಿ ಬ್ಯಾಂಕ್ ತೆರೆಯಿರಿ' },
    targetKind: 'civic',
    targetId: 'cooperative_bank',
    curriculumEntityKey: 'cooperative_bank',
    xpReward: 40,
  },
  {
    id: 'npc_cashier_priya',
    spriteKey: 'npc_bank_cashier',
    icon: '💳',
    name: { en: 'Cashier Priya', hi: 'कैशियर प्रिया', kn: 'ಕ್ಯಾಷಿಯರ್ ಪ್ರಿಯಾ' },
    role: { en: 'Bank Cashier', hi: 'बैंक कैशियर', kn: 'ಬ್ಯಾಂಕ್ ಕ್ಯಾಷಿಯರ್' },
    tileX: 22.8,
    tileY: 46.2,
    dialogues: {
      en: [
        'Hi {name}! Learn how deposits, withdrawals, and cooperative loans empower rural communities!',
        'Hello {name}! Ready to try our Savings Mission—help a family save ₹2,000 in 3 months?',
      ],
      hi: [
        'नमस्ते {name}! जानें कि जमा, निकासी और सहकारी ऋण ग्रामीण समुदायों को कैसे सशक्त बनाते हैं!',
        'हैलो {name}! क्या आप 3 महीनों में ₹2,000 बचाने का मिशन पूरा करेंगे?',
      ],
      kn: [
        'ನಮಸ್ಕಾರ {name}! ಠೇವಣಿ, ಹಿಂಪಡೆಯುವಿಕೆ ಮತ್ತು ಸಹಕಾರಿ ಸಾಲಗಳು ಹಳ್ಳಿಗೆ ಹೇಗೆ ನೆರವಾಗುತ್ತವೆ ಎಂದು ತಿಳಿಯಿರಿ!',
        'ಹಲೋ {name}! 3 ತಿಂಗಳಲ್ಲಿ ₹2,000 ಉಳಿಸುವ ಗುರಿಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಲು ಸಿದ್ಧರೇ?',
      ],
    },
    offerLabel: { en: 'Try Banking Missions', hi: 'बैंकिंग मिशन आज़माएँ', kn: 'ಬ್ಯಾಂಕಿಂಗ್ ಮಿಷನ್ ಪ್ರಯತ್ನಿಸಿ' },
    targetKind: 'civic',
    targetId: 'cooperative_bank',
    curriculumEntityKey: 'cooperative_bank',
    xpReward: 35,
  },
  {
    id: 'npc_farmer_gopal',
    spriteKey: 'npc_farmer',
    icon: '👨‍🌾',
    name: { en: 'Farmer Gopal', hi: 'किसान गोपाल', kn: 'ರೈತ ಗೋಪಾಲ್' },
    role: { en: 'Village Agriculturist', hi: 'ग्राम किसान', kn: 'ಗ್ರಾಮ ಕೃಷಿಕ' },
    tileX: 38.4,
    tileY: 8.6,
    dialogues: {
      en: [
        'Namaste {name}! My crops need water—can you help me compare drip irrigation vs. flood irrigation?',
        'Hello {name}! Let’s measure our field area and calculate how much water we can save today!',
      ],
      hi: [
        'नमस्ते {name}! मेरी फसलों को पानी चाहिए—क्या आप ड्रिप और फ्लड सिंचाई की तुलना करेंगे?',
        'हैलो {name}! आइए खेत का क्षेत्रफल मापें और जल संरक्षण की गणना करें!',
      ],
      kn: [
        'ನಮಸ್ಕಾರ {name}! ನನ್ನ ಬೆಳೆಗಳಿಗೆ ನೀರು ಬೇಕು—ಹನಿ ನೀರಾವರಿ ಎಷ್ಟು ನೀರು ಉಳಿಸುತ್ತದೆ ಎಂದು ನೋಡೋಣವೇ?',
        'ಹಲೋ {name}! ನಮ್ಮ ಹೊಲದ ವಿಸ್ತೀರ್ಣ ಮತ್ತು ಬೆಳೆ ನೀರಿನ ಅಗತ್ಯವನ್ನು ಲೆಕ್ಕ ಹಾಕೋಣ!',
      ],
    },
    offerLabel: { en: 'Open Farm Lab', hi: 'खेत प्रयोगशाला खोलें', kn: 'ಕೃಷಿ ಲ್ಯಾಬ್ ತೆರೆಯಿರಿ' },
    targetKind: 'core_lab',
    targetId: 'farm',
    curriculumEntityKey: 'farm',
    xpReward: 30,
  },
  {
    id: 'npc_scientist_asha',
    spriteKey: 'npc_scientist',
    icon: '👩‍🔬',
    name: { en: 'Scientist Asha', hi: 'वैज्ञानिक आशा', kn: 'ವಿಜ್ಞಾನಿ ಆಶಾ' },
    role: { en: 'Soil & Water Researcher', hi: 'मृदा एवं जल शोधकर्ता', kn: 'ಮಣ್ಣು ಮತ್ತು ಜಲ ವಿಜ್ಞಾನಿ' },
    tileX: 34.0,
    tileY: 29.2,
    dialogues: {
      en: [
        'Hello {name}! This red soil tastes sour—let’s test its pH and neutralise it with lime at the Soil Lab!',
        'Hi {name}! Did you know turmeric turns reddish-brown in alkaline solutions? Come test soil chemistry!',
      ],
      hi: [
        'नमस्ते {name}! आइए मृदा प्रयोगशाला में मिट्टी का pH जाँचें और चूने से उदासीनीकरण सीखें!',
        'हैलो {name}! क्या आप जानते हैं हल्दी क्षारीय घोल में लाल-भूरी हो जाती है? आइए प्रयोग करें!',
      ],
      kn: [
        'ನಮಸ್ಕಾರ {name}! ಮಣ್ಣಿನ ಲ್ಯಾಬ್‌ನಲ್ಲಿ ಮಣ್ಣಿನ pH ಪರೀಕ್ಷಿಸಿ ಸುಣ್ಣದಿಂದ ತಟಸ್ಥಗೊಳಿಸೋಣ ಬನ್ನಿ!',
        'ಹಲೋ {name}! ಅರಿಶಿನವು ಕ್ಷಾರೀಯ ದ್ರಾವಣದಲ್ಲಿ ಕೆಂಪು-ಕಂದು ಬಣ್ಣಕ್ಕೆ ತಿರುಗುತ್ತದೆ ಎಂದು ನಿಮಗೆ ಗೊತ್ತೇ?',
      ],
    },
    offerLabel: { en: 'Open Soil Lab', hi: 'मृदा लैब खोलें', kn: 'ಮಣ್ಣಿನ ಲ್ಯಾಬ್ ತೆರೆಯಿರಿ' },
    targetKind: 'core_lab',
    targetId: 'soil',
    curriculumEntityKey: 'soil',
    xpReward: 30,
  },
  {
    id: 'npc_engineer_vikram',
    spriteKey: 'npc_engineer',
    icon: '👷',
    name: { en: 'Engineer Vikram', hi: 'इंजीनियर विक्रम', kn: 'ಎಂಜಿನಿಯರ್ ವಿಕ್ರಮ್' },
    role: { en: 'Solar & Hydraulic Engineer', hi: 'सौर एवं जल अभियंता', kn: 'ಸೌರ ಮತ್ತು ಜಲ ಎಂಜಿನಿಯರ್' },
    tileX: 25.4,
    tileY: 36.2,
    dialogues: {
      en: [
        'Hey {name}! Dust on our solar panels cuts electrical output—help me optimise the Solar Array!',
        'Hello {name}! Let’s measure voltage, current, and daily kilowatt-hour yield together!',
      ],
      hi: [
        'नमस्ते {name}! सौर पैनलों पर धूल बिजली घटाती है—आइए सौर ऊर्जा लैब का परीक्षण करें!',
        'हैलो {name}! आइए वोल्टेज, धारा और दैनिक विद्युत ऊर्जा की गणना करें!',
      ],
      kn: [
        'ನಮಸ್ಕಾರ {name}! ಸೌರ ಫಲಕಗಳ ಮೇಲಿನ ಧೂಳು ವಿದ್ಯುತ್ ಕಡಿಮೆ ಮಾಡುತ್ತದೆ—ಸೌರ ಲ್ಯಾಬ್ ಪರಿಶೀಲಿಸೋಣ!',
        'ಹಲೋ {name}! ವೋಲ್ಟೇಜ್, ಕರೆಂಟ್ ಮತ್ತು ದಿನದ ವಿದ್ಯುತ್ ಉತ್ಪಾದನೆಯನ್ನು ಲೆಕ್ಕ ಹಾಕೋಣ!',
      ],
    },
    offerLabel: { en: 'Open Solar Lab', hi: 'सौर लैब खोलें', kn: 'ಸೌರ ಲ್ಯಾಬ್ ತೆರೆಯಿರಿ' },
    targetKind: 'core_lab',
    targetId: 'solar',
    curriculumEntityKey: 'solar',
    xpReward: 30,
  },
  {
    id: 'npc_forest_officer_dev',
    spriteKey: 'npc_forest_officer',
    icon: '🌳',
    name: { en: 'Officer Dev', hi: 'वन अधिकारी देव', kn: 'ಅರಣ್ಯಾಧಿಕಾರಿ ದೇವ್' },
    role: { en: 'Forest & Water Officer', hi: 'वन एवं जल अधिकारी', kn: 'ಅರಣ್ಯ ಮತ್ತು ಜಲ ಅಧಿಕಾರಿ' },
    tileX: 25.5,
    tileY: 17.5,
    dialogues: {
      en: [
        'Namaste {name}! Our village Banyan and Neem trees protect topsoil and recharge the Community Well!',
        'Hello {name}! Test how pulleys make drawing groundwater easier at our Community Well Lab.',
      ],
      hi: [
        'नमस्ते {name}! हमारे बरगद और नीम के पेड़ मिट्टी बचाते हैं और कुएं का भूजल बढ़ाते हैं!',
        'हैलो {name}! कुएं की घिरनी (पुली) का यांत्रिक लाभ समझने के लिए कुआँ लैब देखें।',
      ],
      kn: [
        'ನಮಸ್ಕಾರ {name}! ನಮ್ಮ ಆಲದ ಮತ್ತು ಬೇವಿನ ಮರಗಳು ಮಣ್ಣನ್ನು ರಕ್ಷಿಸಿ ಅಂತರ್ಜಲ ಹೆಚ್ಚಿಸುತ್ತವೆ!',
        'ಹಲೋ {name}! ಬಾವಿಯ ಕಪ್ಪಿ ಹೇಗೆ ನೀರು ಎಳೆಯುವುದನ್ನು ಸುಲಭಗೊಳಿಸುತ್ತದೆ ಎಂದು ಪರೀಕ್ಷಿಸಿ.',
      ],
    },
    offerLabel: { en: 'Open Well Lab', hi: 'कुआँ लैब खोलें', kn: 'ಬಾವಿ ಲ್ಯಾಬ್ ತೆರೆಯಿರಿ' },
    targetKind: 'core_lab',
    targetId: 'well',
    curriculumEntityKey: 'well',
    xpReward: 30,
  },
];

export const VILLAGE_EVENTS: VillageEventDef[] = [
  {
    id: 'event_health_camp',
    icon: '🏥',
    title: {
      en: 'Village Health Camp Active!',
      hi: 'गाँव स्वास्थ्य शिविर जारी!',
      kn: 'ಗ್ರಾಮ ಆರೋಗ್ಯ ಶಿಬಿರ ನಡೆಯುತ್ತಿದೆ!',
    },
    subtitle: {
      en: 'Visit the Village Hospital to explore Human Anatomy, Hygiene & Myth Buster (+50 Bonus XP).',
      hi: 'मानव शरीर रचना, स्वच्छता और मिथक जांचने के लिए अस्पताल जाएँ (+50 बोनस XP)।',
      kn: 'ಮಾನವ ಅಂಗರಚನೆ, ಸ್ವಚ್ಛತೆ ಮತ್ತು ವಿಜ್ಞಾನ ಸತ್ಯ ತಿಳಿಯಲು ಆಸ್ಪತ್ರೆಗೆ ಭೇಟಿ ನೀಡಿ (+50 ಬೋನಸ್ XP).',
    },
    targetKind: 'civic',
    targetId: 'village_hospital',
    bonusXp: 50,
    curriculumEntityKey: 'village_hospital',
  },
  {
    id: 'event_railway_arrival',
    icon: '🚄',
    title: {
      en: 'Gaon Express Arriving Soon!',
      hi: 'गाँव एक्सप्रेस पहुँच रही है!',
      kn: 'ಗಾಂವ್ ಎಕ್ಸ್‌ಪ್ರೆಸ್ ಆಗಮಿಸುತ್ತಿದೆ!',
    },
    subtitle: {
      en: 'Head to the Railway Station to solve Speed-Distance-Time & Timetable challenges (+50 Bonus XP).',
      hi: 'चाल-दूरी-समय और समय-सारणी चुनौतियों के लिए रेलवे स्टेशन जाएँ (+50 बोनस XP)।',
      kn: 'ವೇಗ-ದೂರ-ಸಮಯ ಮತ್ತು ವೇಳಾಪಟ್ಟಿ ಸವಾಲುಗಳಿಗಾಗಿ ರೈಲ್ವೆ ನಿಲ್ದಾಣಕ್ಕೆ ಹೋಗಿ (+50 ಬೋನಸ್ XP).',
    },
    targetKind: 'civic',
    targetId: 'railway_station',
    bonusXp: 50,
    curriculumEntityKey: 'railway_station',
  },
  {
    id: 'event_market_day',
    icon: '🛍️',
    title: {
      en: 'Weekly Village Market Day!',
      hi: 'साप्ताहिक गाँव बाज़ार दिवस!',
      kn: 'ವಾರದ ಗ್ರಾಮ ಸಂತೆ ದಿನ!',
    },
    subtitle: {
      en: '5 shops are buzzing! Practice Profit, Loss, Discounts & Billing at the Marketplace (+50 Bonus XP).',
      hi: '5 दुकानें खुली हैं! बाज़ार में लाभ-हानि, छूट और बिल गणना करें (+50 बोनस XP)।',
      kn: '5 ಅಂಗಡಿಗಳು ಸಿದ್ಧವಾಗಿವೆ! ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಲಾಭ-ನಷ್ಟ, ರಿಯಾಯಿತಿ ಮತ್ತು ಬಿಲ್ ಲೆಕ್ಕ ಹಾಕಿ (+50 ಬೋನಸ್ XP).',
    },
    targetKind: 'civic',
    targetId: 'village_marketplace',
    bonusXp: 50,
    curriculumEntityKey: 'village_marketplace',
  },
  {
    id: 'event_savings_week',
    icon: '🏦',
    title: {
      en: 'Cooperative Savings Week!',
      hi: 'सहकारी बचत सप्ताह!',
      kn: 'ಸಹಕಾರಿ ಉಳಿತಾಯ ಸಪ್ತಾಹ!',
    },
    subtitle: {
      en: 'Visit the Cooperative Bank to calculate Simple Interest & plan a family budget (+50 Bonus XP).',
      hi: 'साधारण ब्याज और पारिवारिक बजट के लिए सहकारी बैंक जाएँ (+50 बोनस XP)।',
      kn: 'ಸರಳ ಬಡ್ಡಿ ಮತ್ತು ಕುಟುಂಬ ಬಜೆಟ್ ಯೋಜಿಸಲು ಸಹಕಾರಿ ಬ್ಯಾಂಕ್‌ಗೆ ಭೇಟಿ ನೀಡಿ (+50 ಬೋನಸ್ XP).',
    },
    targetKind: 'civic',
    targetId: 'cooperative_bank',
    bonusXp: 50,
    curriculumEntityKey: 'cooperative_bank',
  },
  {
    id: 'event_science_exhibition',
    icon: '🔬',
    title: {
      en: 'Village STEM Science Exhibition!',
      hi: 'गाँव STEM विज्ञान प्रदर्शनी!',
      kn: 'ಗ್ರಾಮ STEM ವಿಜ್ಞಾನ ಪ್ರದರ್ಶನ!',
    },
    subtitle: {
      en: 'Showcase renewable energy by experimenting at the Solar Energy Lab (+50 Bonus XP).',
      hi: 'सौर ऊर्जा प्रयोगशाला में प्रयोग करके नवीकरणीय ऊर्जा सीखें (+50 बोनस XP)।',
      kn: 'ಸೌರ ಶಕ್ತಿ ಲ್ಯಾಬ್‌ನಲ್ಲಿ ಪ್ರಯೋಗ ಮಾಡಿ ನವೀಕರಿಸಬಹುದಾದ ಶಕ್ತಿಯನ್ನು ಪ್ರದರ್ಶಿಸಿ (+50 ಬೋನಸ್ XP).',
    },
    targetKind: 'core_lab',
    targetId: 'solar',
    bonusXp: 50,
    curriculumEntityKey: 'solar',
  },
];
