import { StoryVariationTemplate } from '../StoryState';
import { STORY_CATALOG } from './storyCatalog';

/**
 * Second curated gameplay variations across Families 2–8 so every single story family
 * offers multiple distinct, non-repetitive mysteries, clues, NPCs, and questions.
 */
export const FAMILY_EXTRA_VARIATIONS: Record<string, StoryVariationTemplate[]> = {
  story_soil_chemistry_mystery: [
    {
      variantId: 'missing_crop_nutrients_compost',
      title: {
        en: 'The Missing Nutrients & Compost Revival',
        hi: 'मिट्टी के खोए पोषक तत्व और जैविक खाद',
        kn: 'ಕಳೆದುಹೋದ ಮಣ್ಣಿನ ಪೋಷಕಾಂಶಗಳು ಮತ್ತು ಕಾಂಪೋಸ್ಟ್',
      },
      subtitle: {
        en: 'Farmer Gopal’s second plot grows stunted stalks after burning crop stubble.',
        hi: 'पराली जलाने के बाद दूसरे खेत में फसल कमज़ोर क्यों हो गई?',
        kn: 'ಬೆಳೆ ತ್ಯಾಜ್ಯ ಸುಟ್ಟ ನಂತರ ಎರಡನೇ ಹೊಲದಲ್ಲಿ ಬೆಳೆ ಏಕೆ ಕುಂಠಿತವಾಗಿದೆ?',
      },
      problemStatement: {
        en: 'Burning crop residue killed helpful soil decomposers and humus. Inspect the Farm Compost Pit & Soil Lab to restore natural fertility.',
        hi: 'खेत की खाद और मृदा लैब की जाँच करके जैविक पोषक चक्र को समझें।',
        kn: 'ಹೊಲದ ಕಾಂಪೋಸ್ಟ್ ಗುಂಡಿ ಮತ್ತು ಮಣ್ಣಿನ ಲ್ಯಾಬ್ ಪರಿಶೀಲಿಸಿ ಫಲವತ್ತತೆ ಮರಳಿಸಿ.',
      },
      npcId: 'npc_farmer_gopal',
      npcName: { en: 'Farmer Gopal', hi: 'किसान गोपाल', kn: 'ರೈತ ಗೋಪಾಲ್' },
      npcIntroDialogue: {
        en: 'My northern plot yields half what it used to after clearing weeds by fire! Help me test organic compost and vermicompost at Soil Lab.',
        hi: 'फसल अवशेष जलाने के बाद मेरे खेत की उपज आधी हो गई! आइए मृदा लैब में जैविक खाद की जाँच करें।',
        kn: 'ಬೆಳೆ ತ್ಯಾಜ್ಯ ಸುಟ್ಟ ನಂತರ ನನ್ನ ಹೊಲದ ಇಳುವರಿ ಅರ್ಧದಷ್ಟು ಕಡಿಮೆಯಾಗಿದೆ! ಮಣ್ಣಿನ ಲ್ಯಾಬ್‌ನಲ್ಲಿ ಪರೀಕ್ಷಿಸಿ.',
      },
      npcCompletionDialogue: {
        en: 'Vermicompost and green manure brought life back to the soil without harming earthworms!',
        hi: 'केंचुआ खाद और हरी खाद ने मिट्टी में फिर से जान डाल दी!',
        kn: 'ಎರೆಹುಳು ಗೊಬ್ಬರ ಮಣ್ಣಿಗೆ ಮತ್ತೆ ಜೀವ ತುಂಬಿದೆ!',
      },
      mitraIntro: {
        en: 'Investigate humus loss at Farm & Soil Lab, then compare vermicompost vs excess synthetic urea.',
        hi: 'खेत और मृदा लैब में ह्यूमस व केंचुओं की भूमिका खोजें!',
        kn: 'ಹೊಲ ಮತ್ತು ಮಣ್ಣಿನ ಲ್ಯಾಬ್‌ನಲ್ಲಿ ಸಾವಯವ ಗೊಬ್ಬರದ ಪಾತ್ರವನ್ನು ಅನ್ವೇಷಿಸಿ!',
      },
      requiredLocations: ['soil', 'farm'],
      minCluesRequired: 2,
      cluePool: [
        {
          id: 'clue_var_compost_humus',
          locationId: 'soil',
          locationName: 'Soil Lab Humus Jar',
          tileX: 36.8,
          tileY: 28.4,
          icon: '🪱',
          title: { en: 'Check Soil Organic Matter', hi: 'मिट्टी में ह्यूमस जाँचें', kn: 'ಮಣ್ಣಿನ ಸಾವಯವ ಅಂಶ ನೋಡಿ' },
          observationText: {
            en: 'Ash crusted the topsoil; humus levels dropped below 1%, causing poor water retention.',
            hi: 'मिट्टी में कार्बनिक ह्यूमस 1% से कम रह गया है जिससे नमी नहीं टिकती।',
            kn: 'ಮಣ್ಣಿನಲ್ಲಿ ಹ್ಯೂಮಸ್ 1% ಕ್ಕಿಂತ ಕಡಿಮೆಯಾಗಿದ್ದು ತೇವಾಂಶ ನಿಲ್ಲುತ್ತಿಲ್ಲ.',
          },
          evidenceLabel: {
            en: 'Clue: Decomposers + vermicompost rebuild porous humus that holds water.',
            hi: 'सुराग: केंचुआ खाद व अपघटक मिट्टी की नमी व पोषक तत्व वापस लाते हैं।',
            kn: 'ಸುಳಿವು: ಎರೆಹುಳು ಗೊಬ್ಬರ ಮಣ್ಣಿನ ತೇವಾಂಶ ಮತ್ತು ಪೋಷಕಾಂಶಗಳನ್ನು ಹೆಚ್ಚಿಸುತ್ತದೆ.',
          },
        },
        {
          id: 'clue_var_biology_microbes',
          locationId: 'farm',
          locationName: 'Northern Soil Ridge',
          tileX: 36.2,
          tileY: 6.4,
          icon: '🌾',
          title: { en: 'Inspect Beneficial Microbes', hi: 'लाभकारी सूक्ष्मजीव देखें', kn: 'ಉಪಯುಕ್ತ ಸೂಕ್ಷ್ಮಜೀವಿ ನೋಡಿ' },
          observationText: {
            en: 'Unburned mulched beds retain cool moisture and twice as many nitrogen-fixing microbes.',
            hi: 'मल्चिंग वाली बिना जली मिट्टी में दोगुने लाभकारी सूक्ष्मजीव पाए गए।',
            kn: 'ತ್ಯಾಜ್ಯ ಸುಡದ ಮಣ್ಣಿನಲ್ಲಿ ದುಪ್ಪಟ್ಟು ಉಪಯುಕ್ತ ಸೂಕ್ಷ್ಮಜೀವಿಗಳಿವೆ.',
          },
          evidenceLabel: {
            en: 'Clue: Composting stubble returns carbon & nutrients safely to crops.',
            hi: 'सुराग: पराली से खाद बनाना मिट्टी की उर्वरता बढ़ाने का सर्वश्रेष्ठ तरीका है।',
            kn: 'ಸುಳಿವು: ತ್ಯಾಜ್ಯದಿಂದ ಕಾಂಪೋಸ್ಟ್ ಮಾಡುವುದು ಮಣ್ಣಿನ ಫಲವತ್ತತೆಗೆ ಉತ್ತಮ.',
          },
        },
      ],
      targetLabKind: 'core_lab',
      targetLabId: 'soil',
      targetLabLabel: { en: 'Soil Chemistry Lab', hi: 'मृदा रसायन लैब', kn: 'ಮಣ್ಣಿನ ಲ್ಯಾಬ್' },
      ncertCurriculumId: 'NCERT_SCI8_CH02_MICROBES',
      questionVariants: [
        {
          id: 'q_var_vermi',
          difficulty: 'explorer',
          format: 'mcq',
          concept: 'vermicompost_microbes',
          prompt: {
            en: 'How do earthworms and soil microbes improve soil fertility when crop waste is composted instead of burned?',
            hi: 'फसल अवशेष जलाने के बजाय खाद बनाने पर केंचुए व सूक्ष्मजीव मिट्टी को कैसे उपजाऊ बनाते हैं?',
            kn: 'ಬೆಳೆ ತ್ಯಾಜ್ಯ ಸುಡುವ ಬದಲು ಕಾಂಪೋಸ್ಟ್ ಮಾಡಿದರೆ ಎರೆಹುಳು ಮತ್ತು ಸೂಕ್ಷ್ಮಜೀವಿಗಳು ಮಣ್ಣನ್ನು ಹೇಗೆ ಸುಧಾರಿಸುತ್ತವೆ?',
          },
          options: {
            en: [
              'They decompose organic waste into nutrient-rich humus and aerate the soil.',
              'They remove all nitrogen from the ground.',
              'They turn soil into solid plastic.',
              'They absorb every drop of groundwater.',
            ],
            hi: [
              'वे जैविक कचरे को उपजाऊ ह्यूमस में बदलते हैं और मिट्टी को हवादार बनाते हैं।',
              'वे सारी नाइट्रोजन नष्ट कर देते हैं।',
              'वे मिट्टी को प्लास्टिक बना देते हैं।',
              'वे सारा भूजल सोख लेते हैं।',
            ],
            kn: [
              'ಅವು ಸಾವಯವ ತ್ಯಾಜ್ಯವನ್ನು ಪೋಷಕಯುಕ್ತ ಹ್ಯೂಮಸ್ ಆಗಿ ಪರಿವರ್ತಿಸಿ ಮಣ್ಣನ್ನು ಸಡಿಲಗೊಳಿಸುತ್ತವೆ.',
              'ಅವು ಎಲ್ಲಾ ಸಾರಜನಕವನ್ನು ತೆಗೆಯುತ್ತವೆ.',
              'ಮಣ್ಣನ್ನು ಪ್ಲಾಸ್ಟಿಕ್ ಮಾಡುತ್ತವೆ.',
              'ಎಲ್ಲಾ ನೀರನ್ನು ಹೀರುತ್ತವೆ.',
            ],
          },
          correctIndex: 0,
          hint: {
            en: 'Think about decomposition and humus.',
            hi: 'अपघटन और ह्यूमस के बारे में सोचें।',
            kn: 'ವಿಘಟನೆ ಮತ್ತು ಹ್ಯೂಮಸ್ ಬಗ್ಗೆ ಯೋಚಿಸಿ.',
          },
          explanation: {
            en: 'Microorganisms and earthworms recycle nutrients back into porous humus without causing air pollution (NCERT Class 8 Ch. 2).',
            hi: 'केंचुए व सूक्ष्मजीव पोषक तत्वों को बिना प्रदूषण ह्यूमस में बदलते हैं।',
            kn: 'ಸೂಕ್ಷ್ಮಜೀವಿಗಳು ಮತ್ತು ಎರೆಹುಳುಗಳು ಪೋಷಕಾಂಶಗಳನ್ನು ಮಣ್ಣಿಗೆ ಮರಳಿಸುತ್ತವೆ.',
          },
        },
      ],
      decisions: [
        {
          id: 'dec_var_vermicompost',
          label: {
            en: 'Replace Stubble Burning with Community Vermicompost Pits',
            hi: 'पराली जलाने की जगह सामूहिक वर्मीकम्पोस्ट गड्ढे बनाएँ',
            kn: 'ಬೆಳೆ ತ್ಯಾಜ್ಯ ಸುಡದೆ ಎರೆಹುಳು ಗೊಬ್ಬರದ ಗುಂಡಿಗಳನ್ನು ಬಳಸಿ',
          },
          scientificReasoning: {
            en: 'Protects microbes, prevents smoke pollution, and builds organic water retention.',
            hi: 'मिट्टी के जीवों को बचाता है, धुआँ रोकता है और नमी बढ़ाता है।',
            kn: 'ಮಣ್ಣಿನ ಜೀವಿಗಳನ್ನು ರಕ್ಷಿಸಿ ಮಾಲಿನ್ಯ ತಡೆಯುತ್ತದೆ.',
          },
          outcomeType: 'resolved_optimal',
          outcomeFeedback: {
            en: 'Healthy Soil Restored! Organic humus and crop vigour rebounded cleanly.',
            hi: 'मिट्टी पुनर्जीवित! जैविक खाद से फसल फिर से स्वस्थ हो गई।',
            kn: 'ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಮರಳಿದೆ! ಬೆಳೆಗಳು ಚೆನ್ನಾಗಿ ಬೆಳೆಯುತ್ತಿವೆ.',
          },
          xpBonus: 35,
        },
      ],
      followupStoryIds: ['story_pond_ecosystem'],
      baseXp: 85,
    },
  ],
  story_engineering_pressure: [
    {
      variantId: 'broken_footbridge_trusses',
      title: {
        en: 'The Shaky Stream Bridge & Pulley Challenge',
        hi: 'हिलते पुल और घिरनी की यांत्रिकी चुनौती',
        kn: 'ಅಲುಗಾಡುವ ಸೇತುವೆ ಮತ್ತು ಕಪ್ಪಿ ಸವಾಲು',
      },
      subtitle: {
        en: 'Officer Dev noticed farmers struggling across the wooden bridge with heavy harvest sacks.',
        hi: 'किसान भारी बोरे लेकर कमज़ोर पुल पार करने में कठिनाई महसूस कर रहे हैं।',
        kn: 'ಭಾರವಾದ ಚೀಲಗಳನ್ನು ಸಾಗಿಸಲು ರೈತರು ಸೇತುವೆಯ ಮೇಲೆ ಕಷ್ಟಪಡುತ್ತಿದ್ದಾರೆ.',
      },
      problemStatement: {
        en: 'Inspect the Engineering Workshop & Community Well pulley to apply triangles and mechanical advantage.',
        hi: 'इंजीनियरिंग कार्यशाला और कुएँ की घिरनी का निरीक्षण करें।',
        kn: 'ಎಂಜಿನಿಯರಿಂಗ್ ಕಾರ್ಯಾಗಾರ ಮತ್ತು ಬಾವಿ ಕಪ್ಪಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
      },
      npcId: 'npc_forest_officer_dev',
      npcName: { en: 'Officer Dev', hi: 'वन अधिकारी देव', kn: 'ಅರಣ್ಯಾಧಿಕಾರಿ ದೇವ್' },
      npcIntroDialogue: {
        en: 'Our rectangular bridge deck wobbles under loaded grain carts! Inspect the Engineering Workshop and Well pulley system to reinforce it.',
        hi: 'भारी बोरों के नीचे हमारा आयताकार पुल हिलता है! कार्यशाला व कुएँ की घिरनी का अध्ययन कर सुधार सुझाएँ।',
        kn: 'ಭಾರದ ಚೀಲಗಳ ಕೆಳಗೆ ಸೇತುವೆ ಅಲುಗಾಡುತ್ತಿದೆ! ಎಂಜಿನಿಯರಿಂಗ್ ಕಾರ್ಯಾಗಾರ ಮತ್ತು ಬಾವಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
      },
      npcCompletionDialogue: {
        en: 'Rock steady! Adding triangular trusses stopped sideways sway immediately.',
        hi: 'मज़बूत निर्माण! त्रिकोणीय सहारे ने पुल का हिलना तुरंत रोक दिया।',
        kn: 'ಬಲವಾದ ರಚನೆ! ತ್ರಿಕೋನ ಬ್ರೇಸ್ ಸೇತುವೆಯನ್ನು ಸ್ಥಿರಗೊಳಿಸಿದೆ.',
      },
      mitraIntro: {
        en: 'Check why triangles resist bending at the Engineering Workshop, and test pulley lift force in Community Well Lab!',
        hi: 'कार्यशाला में त्रिभुज का सिद्धांत और कुएँ में घिरनी का लाभ परखें!',
        kn: 'ಕಾರ್ಯಾಗಾರದಲ್ಲಿ ತ್ರಿಕೋನ ರಚನೆ ಮತ್ತು ಬಾವಿಯಲ್ಲಿ ಕಪ್ಪಿ ಬಲವನ್ನು ಪರೀಕ್ಷಿಸಿ!',
      },
      requiredLocations: ['engineering_workshop', 'well'],
      minCluesRequired: 2,
      cluePool: [
        {
          id: 'clue_brg_rect',
          locationId: 'engineering_workshop',
          locationName: 'Bridge Timber Yard',
          tileX: 7.4,
          tileY: 18.6,
          icon: '📐',
          title: { en: 'Inspect Square vs Triangle Frame', hi: 'चौकोर बनाम त्रिकोणीय ढाँचा देखें', kn: 'ಚೌಕ ಮತ್ತು ತ್ರಿಕೋನ ಚೌಕಟ್ಟು ನೋಡಿ' },
          observationText: {
            en: 'Square pin-jointed frames collapse sideways into a rhombus under push force, whereas triangles cannot deform unless a side snaps.',
            hi: 'चौकोर ढाँचा धक्का लगते ही टेढ़ा हो जाता है, जबकि त्रिभुज अपना आकार नहीं बदलता।',
            kn: 'ಚೌಕ ಚೌಕಟ್ಟು ಒತ್ತಡದಲ್ಲಿ ಬಾಗುತ್ತದೆ, ಆದರೆ ತ್ರಿಕೋನವು ಗಟ್ಟಿಯಾಗಿ ನಿಲ್ಲುತ್ತದೆ.',
          },
          evidenceLabel: {
            en: 'Clue: Diagonal struts split squares into rigid structural triangles.',
            hi: 'सुराग: विकर्ण सहारा चौकोर फ्रेम को मज़बूत त्रिभुजों में बाँटता है।',
            kn: 'ಸುಳಿವು: ಕರ್ಣೀಯ ಬ್ರೇಸ್‌ಗಳು ತ್ರಿಕೋನಗಳನ್ನು ರಚಿಸಿ ಬಲ ನೀಡುತ್ತವೆ.',
          },
        },
        {
          id: 'clue_brg_pulley',
          locationId: 'well',
          locationName: 'Bridge Hoist Pulley',
          tileX: 23.0,
          tileY: 16.0,
          icon: '🪣',
          title: { en: 'Check Rope Hoist Advantage', hi: 'रस्सी-घिरनी का लाभ देखें', kn: 'ಕಪ್ಪಿ ಹಗ್ಗದ ಬಲ ನೋಡಿ' },
          observationText: {
            en: 'A two-pulley block-and-tackle halves the pulling effort needed to raise heavy timber beams.',
            hi: 'दो घिरनियों की प्रणाली भारी लकड़ी उठाने का बल आधा कर देती है।',
            kn: 'ಎರಡು ಕಪ್ಪಿ ವ್ಯವಸ್ಥೆ ಭಾರ ಎತ್ತುವ ಶ್ರಮವನ್ನು ಅರ್ಧದಷ್ಟು ಕಡಿಮೆ ಮಾಡುತ್ತದೆ.',
          },
          evidenceLabel: {
            en: 'Clue: Compound pulleys multiply lifting force (MA = 2).',
            hi: 'सुराग: संयुक्त घिरनी प्रणाली बल को दोगुना आसान बनाती है।',
            kn: 'ಸುಳಿವು: ಸಂಯುಕ್ತ ಕಪ್ಪಿ ಬಲವನ್ನು ದ್ವಿಗುಣಗೊಳಿಸುತ್ತದೆ.',
          },
        },
      ],
      targetLabKind: 'core_lab',
      targetLabId: 'well',
      targetLabLabel: { en: 'Community Well Lab', hi: 'सामुदायिक कुआँ लैब', kn: 'ಸಮುದಾಯ ಬಾವಿ ಲ್ಯಾಬ್' },
      ncertCurriculumId: 'NCERT_MATH7_CH07_TRIANGLES',
      questionVariants: [
        {
          id: 'q_brg_truss',
          difficulty: 'explorer',
          format: 'mcq',
          concept: 'triangular_trusses',
          prompt: {
            en: 'Why do village bridge builders add diagonal beams that turn rectangles into triangles?',
            hi: 'पुल और छत बनाते समय आयताकार ढाँचे में तिरछी लकड़ी लगाकर त्रिभुज क्यों बनाए जाते हैं?',
            kn: 'ಸೇತುವೆ ಕಟ್ಟುವಾಗ ಆಯತಾಕಾರದ ಚೌಕಟ್ಟಿನಲ್ಲಿ ಕರ್ಣೀಯ ತೊಲೆಗಳನ್ನು ಹಾಕಿ ತ್ರಿಕೋನಗಳನ್ನು ಏಕೆ ಮಾಡುತ್ತಾರೆ?',
          },
          options: {
            en: [
              'A triangle is geometrically rigid — its angles remain locked when side lengths stay fixed.',
              'Triangles use double the paint.',
              'Rectangles always melt in rain.',
              'Triangles have zero weight.',
            ],
            hi: [
              'त्रिभुज ज्यामितीय रूप से कठोर होता है — भुजाएँ स्थिर रहने पर कोण नहीं बदल सकते।',
              'पेंट की खपत बढ़ाने के लिए।',
              'आयत बारिश में पिघल जाते हैं।',
              'त्रिभुज का भार शून्य होता है।',
            ],
            kn: [
              'ತ್ರಿಕೋನವು ಗಟ್ಟಿಯಾದ ರಚನೆಯಾಗಿದ್ದು, ಬಾಹುಗಳ ಉದ್ದ ಸ್ಥಿರವಾಗಿದ್ದರೆ ಕೋನಗಳು ಬದಲಾಗುವುದಿಲ್ಲ.',
              'ಬಣ್ಣವನ್ನು ಉಳಿಸಲು.',
              'ಆಯತಗಳು ಮಳೆಯಲ್ಲಿ ಕರಗುತ್ತವೆ.',
              'ತ್ರಿಕೋನಕ್ಕೆ ತೂಕವೇ ಇಲ್ಲ.',
            ],
          },
          correctIndex: 0,
          hint: {
            en: 'Think about SSS triangle congruence (fixed sides lock exact angles!).',
            hi: 'तीन भुजाएँ तय होने पर कोण निश्चित रहते हैं।',
            kn: 'ಮೂರು ಬಾಹುಗಳು ಸ್ಥಿರವಾಗಿದ್ದರೆ ಕೋನಗಳು ಬದಲಾಗುವುದಿಲ್ಲ.',
          },
          explanation: {
            en: 'By geometric rigidity (triangle congruence), a triangle cannot change shape without compressing/stretching a strut (NCERT Class 7 Comparing/Lines & Triangles).',
            hi: 'त्रिभुज की भुजाएँ तय होने पर वह बिना टूटे मुड़ नहीं सकता, जिससे पुल सुरक्षित रहता है।',
            kn: 'ತ್ರಿಕೋನದ ಜ್ಯಾಮಿತೀಯ ದೃಢತೆಯು ಸೇತುವೆ ಬಾಗದಂತೆ ತಡೆಯುತ್ತದೆ.',
          },
        },
      ],
      decisions: [
        {
          id: 'dec_brg_diagonal',
          label: {
            en: 'Reinforce Deck with Diagonal Triangular Timber Trusses',
            hi: 'तिरछे त्रिकोणीय ट्रस से पुल को मज़बूत करें',
            kn: 'ತ್ರಿಕೋನ ಟ್ರಸ್‌ಗಳಿಂದ ಸೇತುವೆಯನ್ನು ಬಲಪಡಿಸಿ',
          },
          scientificReasoning: {
            en: 'Triangular geometry transfers vertical cargo loads directly down into bridge abutments.',
            hi: 'त्रिकोणीय ज्यामिति भार को सुरक्षित रूप से किनारों तक पहुँचाती है।',
            kn: 'ತ್ರಿಕೋನ ರೇಖಾಗಣಿತವು ಭಾರವನ್ನು ಸಮವಾಗಿ ಹಂಚುತ್ತದೆ.',
          },
          outcomeType: 'resolved_optimal',
          outcomeFeedback: {
            en: 'Bridge Secured! Loaded carts now cross the stream smoothly without sway.',
            hi: 'पुल पूरी तरह स्थिर! अब भारी वाहन आसानी से पार कर सकते हैं।',
            kn: 'ಸೇತುವೆ ಸುರಕ್ಷಿತವಾಗಿದೆ! ಭಾರವಾದ ಬಂಡಿಗಳು ಸರಾಗವಾಗಿ ದಾಟುತ್ತವೆ.',
          },
          xpBonus: 35,
        },
      ],
      followupStoryIds: ['story_railway_delay'],
      baseXp: 85,
    },
  ],
  story_health_water_hygiene: [
    {
      variantId: 'school_handwashing_hygiene',
      title: {
        en: 'The Tippy-Tap Germ Transmission Challenge',
        hi: 'हाथ धोने और कीटाणु रोकथाम की पहेली',
        kn: 'ಕೈ ತೊಳೆಯುವ ಮತ್ತು ರೋಗಾಣು ತಡೆ ಸವಾಲು',
      },
      subtitle: {
        en: 'Nurse Kavita wants a hands-free water-saving Tippy-Tap before lunch!',
        hi: 'नर्स कविता लंच से पहले कम पानी वाला टिप्पी-टैप बनाना चाहती हैं।',
        kn: 'ನರ್ಸ್ ಕವಿತಾ ಶಾಲೆಯ ಊಟದ ಮುನ್ನ ನೀರು ಉಳಿಸುವ ಟಿಪ್ಪಿ-ಟ್ಯಾಪ್ ನಿರ್ಮಿಸಲು ಬಯಸಿದ್ದಾರೆ.',
      },
      problemStatement: {
        en: 'Inspect Nurse Kavita’s Hygiene Station & Hospital Nutrition chart to stop germ spread.',
        hi: 'अस्पताल स्वच्छता केंद्र पर जाँच कर कीटाणु संक्रमण रोकने के वैज्ञानिक तरीके खोजें।',
        kn: 'ಆಸ್ಪತ್ರೆಯಲ್ಲಿ ಸ್ವಚ್ಛತಾ ಕೇಂದ್ರವನ್ನು ಪರಿಶೀಲಿಸಿ ರೋಗಾಣು ಹರಡುವಿಕೆಯನ್ನು ತಡೆಯಿರಿ.',
      },
      npcId: 'npc_nurse_kavita',
      npcName: { en: 'Nurse Kavita', hi: 'नर्स कविता', kn: 'ನರ್ಸ್ ಕವಿತಾ' },
      npcIntroDialogue: {
        en: 'Hello! Soap breaks down the oily outer coat of germs, and using a foot-pedal Tippy-Tap uses 80% less water! Inspect our clinic & well.',
        hi: 'नमस्ते! साबुन रोगाणुओं की बाहरी परत तोड़ देता है और टिप्पी-टैप 80% कम पानी खर्च करता है। आइए देखें!',
        kn: 'ನಮಸ್ಕಾರ! ಸಾಬೂನು ರೋಗಾಣುಗಳನ್ನು ನಾಶಪಡಿಸುತ್ತದೆ ಮತ್ತು ಟಿಪ್ಪಿ-ಟ್ಯಾಪ್ 80% ನೀರು ಉಳಿಸುತ್ತದೆ. ಪರಿಶೀಲಿಸಿ!',
      },
      npcCompletionDialogue: {
        en: 'Awesome public health leadership! Fewer colds and stomach bugs across the school.',
        hi: 'शानदार स्वास्थ्य नेतृत्व! स्वच्छ आदतों से पूरा गाँव स्वस्थ है।',
        kn: 'ಅತ್ಯುತ್ತಮ ಆರೋಗ್ಯ ನಾಯಕತ್ವ! ಸ್ವಚ್ಛತೆಯಿಂದ ಗ್ರಾಮ ಆರೋಗ್ಯವಾಗಿದೆ.',
      },
      mitraIntro: {
        en: 'Inspect clean-water & soap clues near Hospital & Cottage pots, then review healthy practices in Village Hospital!',
        hi: 'अस्पताल और घर के पास स्वच्छता सुराग जाँचें!',
        kn: 'ಆಸ್ಪತ್ರೆ ಮತ್ತು ಮನೆಯ ಬಳಿ ಸ್ವಚ್ಛತಾ ಸುಳಿವುಗಳನ್ನು ಪರಿಶೀಲಿಸಿ!',
      },
      requiredLocations: ['village_hospital', 'well'],
      minCluesRequired: 2,
      cluePool: [
        {
          id: 'clue_kav_soap',
          locationId: 'village_hospital',
          locationName: 'Hygiene Demonstration Table',
          tileX: 10.4,
          tileY: 46.2,
          icon: '🧼',
          title: { en: 'Inspect Soap & Surface Action', hi: 'साबुन की क्रिया देखें', kn: 'ಸಾಬೂನಿನ ಕ್ರಿಯೆ ನೋಡಿ' },
          observationText: {
            en: 'Plain water rinses dust only; washing with soap for 20 seconds lifts oily grease & inactivated viruses.',
            hi: 'सादा पानी केवल धूल हटाता है; 20 सेकंड साबुन लगाने से कीटाणु अलग हो जाते हैं।',
            kn: 'ಕೇವಲ ನೀರು ಧೂಳು ತೆಗೆಯುತ್ತದೆ; 20 ಸೆಕೆಂಡ್ ಸಾಬೂನು ಹಚ್ಚುವುದರಿಂದ ರೋಗಾಣು ದೂರವಾಗುತ್ತದೆ.',
          },
          evidenceLabel: {
            en: 'Clue: Soap molecules break lipid membranes on microbes.',
            hi: 'सुराग: साबुन के अणु रोगाणुओं की वसा परत तोड़ देते हैं।',
            kn: 'ಸುಳಿವು: ಸಾಬೂನಿನ ಅಣುಗಳು ರೋಗಾಣುಗಳ ಹೊರಪದರವನ್ನು ಒಡೆಯುತ್ತವೆ.',
          },
        },
        {
          id: 'clue_kav_covered',
          locationId: 'well',
          locationName: 'Clean Pot Ladle Spot',
          tileX: 24.5,
          tileY: 16.4,
          icon: '🏺',
          title: { en: 'Compare Dipping Cup vs Tap', hi: 'डूबे लोटे बनाम नल की जाँच', kn: 'ಲೋಟ ಮತ್ತು ನಲ್ಲಿಯ ವ್ಯತ್ಯಾಸ ನೋಡಿ' },
          observationText: {
            en: 'Dipping bare hands into drinking pots contaminates clean water; a long ladle or tap prevents contamination.',
            hi: 'पीने के मटके में हाथ डालने से पानी दूषित होता है; नल या डंडीदार करछुल इसे सुरक्षित रखता है।',
            kn: 'ಕುಡಿಯುವ ನೀರಿನ ಕೊಡಕ್ಕೆ ಕೈ ಹಾಕುವುದರಿಂದ ನೀರು ಕಲುಷಿತವಾಗುತ್ತದೆ; ನಲ್ಲಿ ಬಳಸುವುದು ಸುರಕ್ಷಿತ.',
          },
          evidenceLabel: {
            en: 'Clue: Foot-operated tap or ladle prevents hand-to-water germ transfer.',
            hi: 'सुराग: नल या करछुल से पीने का पानी साफ रहता है।',
            kn: 'ಸುಳಿವು: ನಲ್ಲಿಯ ಬಳಕೆ ನೀರನ್ನು ಶುದ್ಧವಾಗಿಡುತ್ತದೆ.',
          },
        },
      ],
      targetLabKind: 'civic_center',
      targetLabId: 'village_hospital',
      targetLabLabel: { en: 'Village Hospital', hi: 'गाँव अस्पताल', kn: 'ಗ್ರಾಮ ಆಸ್ಪತ್ರೆ' },
      ncertCurriculumId: 'NCERT_SCI8_CH03_HEALTH',
      questionVariants: [
        {
          id: 'q_kav_soap',
          difficulty: 'explorer',
          format: 'mcq',
          concept: 'soap_hygiene_prevention',
          prompt: {
            en: 'Why does washing hands with soap for 20 seconds protect better than rinsing quickly with plain water?',
            hi: 'केवल पानी से जल्दी हाथ धोने की तुलना में 20 सेकंड साबुन से हाथ धोना क्यों बेहतर है?',
            kn: 'ಕೇವಲ ನೀರಿನಲ್ಲಿ ತೊಳೆಯುವುದಕ್ಕಿಂತ 20 ಸೆಕೆಂಡ್ ಸಾಬೂನಿನಿಂದ ಕೈ ತೊಳೆಯುವುದು ಏಕೆ ಉತ್ತಮ?',
          },
          options: {
            en: [
              'Soap breaks down microbial lipid membranes & traps dirt/germs to rinse away completely.',
              'Plain water turns germs stronger instantly.',
              'Soap freezes water inside skin pores.',
              'Water cannot wash wet hands.',
            ],
            hi: [
              'साबुन रोगाणुओं की वसा झिल्ली को तोड़कर गंदगी और कीटाणुओं को बहा ले जाता है।',
              'सादा पानी कीटाणुओं को मजबूत बनाता है।',
              'साबुन पानी को बर्फ बना देता है।',
              'पानी गीले हाथ नहीं धो सकता।',
            ],
            kn: [
              'ಸಾಬೂನು ರೋಗಾಣುಗಳ ಪದರವನ್ನು ಒಡೆದು ಕೊಳೆ ಮತ್ತು ರೋಗಾಣುಗಳನ್ನು ಸಂಪೂರ್ಣ ತೊಳೆಯುತ್ತದೆ.',
              'ನೀರು ರೋಗಾಣುಗಳನ್ನು ಬಲಪಡಿಸುತ್ತದೆ.',
              'ಸಾಬೂನು ನೀರನ್ನು ಮಂಜುಗಡ್ಡೆ ಮಾಡುತ್ತದೆ.',
              'ನೀರು ಒದ್ದೆ ಕೈಗಳನ್ನು ತೊಳೆಯಲಾರದು.',
            ],
          },
          correctIndex: 0,
          hint: {
            en: 'Remember grease dissolves with soap!',
            hi: 'चिकनाई व सूक्ष्मजीव झिल्ली को हटाने में साबुन की भूमिका याद करें।',
            kn: 'ಎಣ್ಣೆ ಮತ್ತು ಕೊಳೆಯನ್ನು ಸಾಬೂನು ಹೇಗೆ ತೆಗೆಯುತ್ತದೆ ಎಂದು ಯೋಚಿಸಿ.',
          },
          explanation: {
            en: 'Soap emulsifies oils and disrupts germ envelopes, drastically lowering communicable illnesses (NCERT Class 8 Health).',
            hi: 'साबुन चिकनाई व कीटाणुओं की झिल्ली को हटाकर संक्रामक रोगों से बचाता है।',
            kn: 'ಸಾಬೂನು ಎಣ್ಣೆ ಮತ್ತು ರೋಗಾಣುಗಳನ್ನು ತೆಗೆದು ಸಾಂಕ್ರಾಮಿಕ ರೋಗಗಳನ್ನು ತಡೆಯುತ್ತದೆ.',
          },
        },
      ],
      decisions: [
        {
          id: 'dec_kav_tippy',
          label: {
            en: 'Install Foot-Pedal Tippy-Taps + Soap Bottles + Covered Water Spouts',
            hi: 'फुट-पेडल टिप्पी-टैप, साबुन व ढके नल वाले घड़े लगाएँ',
            kn: 'ಕಾಲು-ಪೆಡಲ್ ಟಿಪ್ಪಿ-ಟ್ಯಾಪ್ ಮತ್ತು ಸಾಬೂನು ಕೇಂದ್ರ ಅಳವಡಿಸಿ',
          },
          scientificReasoning: {
            en: 'Eliminates faucet handle cross-contamination while saving ~80% handwashing water.',
            hi: 'टोंटी छूने से संक्रमण रोकता है और ~80% पानी बचाता है।',
            kn: 'ಸೋಂಕನ್ನು ತಡೆದು 80% ನೀರನ್ನು ಉಳಿಸುತ್ತದೆ.',
          },
          outcomeType: 'resolved_optimal',
          outcomeFeedback: {
            en: 'Hygiene Champion! Clean hands & safe drinking pots keep everyone healthy.',
            hi: 'स्वच्छता विजेता! सुरक्षित जल व स्वच्छ हाथ सभी को स्वस्थ रखते हैं।',
            kn: 'ಸ್ವಚ್ಛತಾ ಚಾಂಪಿಯನ್! ಸುರಕ್ಷಿತ ನೀರು ಮತ್ತು ಶುದ್ಧ ಕೈಗಳು ಎಲ್ಲರನ್ನೂ ರಕ್ಷಿಸುತ್ತವೆ.',
          },
          xpBonus: 35,
        },
      ],
      followupStoryIds: ['story_water_hygiene_followup'],
      baseXp: 85,
    },
  ],
  story_power_shortage: [
    {
      variantId: 'night_microgrid_shortage',
      title: {
        en: 'The Night Without Electricity Challenge',
        hi: 'बिना बिजली की रात का समाधान',
        kn: 'ವಿದ್ಯುತ್ ಇಲ್ಲದ ರಾತ್ರಿ ಸವಾಲು',
      },
      subtitle: {
        en: 'Evenings go dark when old bulbs drain the village battery bank!',
        hi: 'शाम को पुराने बल्ब गाँव की बैटरी जल्दी क्यों खाली कर देते हैं?',
        kn: 'ಸಂಜೆ ಹಳೆಯ ಬಲ್ಬ್‌ಗಳು ಗ್ರಾಮದ ಬ್ಯಾಟರಿಯನ್ನು ಬೇಗ ಖಾಲಿ ಮಾಡುತ್ತಿರುವುದೇಕೆ?',
      },
      problemStatement: {
        en: 'Audit incandescent vs LED bulbs and battery Wh storage between House Lab & Solar Energy Lab.',
        hi: 'गाँव आवास और सौर ऊर्जा लैब में बल्बों की वाट क्षमता और बैटरी ऊर्जा की तुलना करें।',
        kn: 'ಮನೆ ಲ್ಯಾಬ್ ಮತ್ತು ಸೌರ ಲ್ಯಾಬ್ ನಡುವೆ ಬಲ್ಬ್‌ಗಳ ವ್ಯಾಟ್ ಸಾಮರ್ಥ್ಯವನ್ನು ಪರೀಕ್ಷಿಸಿ.',
      },
      npcId: 'npc_engineer_vikram',
      npcName: { en: 'Engineer Vikram', hi: 'इंजीनियर विक्रम', kn: 'ಎಂಜಿನಿಯರ್ ವಿಕ್ರಮ್' },
      npcIntroDialogue: {
        en: 'Our 1,200 Wh village battery shuts off after 4 hours at night! Compare the wattage of incandescent bulbs vs LEDs at Solar Lab.',
        hi: 'रात में 1,200 Wh बैटरी 4 घंटे में खत्म हो जाती है! पुराने बल्ब व LED की खपत का अंतर खोजें।',
        kn: 'ರಾತ್ರಿ 1,200 Wh ಬ್ಯಾಟರಿ 4 ಗಂಟೆಯಲ್ಲಿ ಖಾಲಿಯಾಗುತ್ತದೆ! ಹಳೆಯ ಬಲ್ಬ್ ಮತ್ತು LED ವ್ಯತ್ಯಾಸ ನೋಡಿ.',
      },
      npcCompletionDialogue: {
        en: 'Brilliant wattage savings! Switching 60W bulbs to 9W LEDs lets clinics and study rooms stay lit all night.',
        hi: 'शानदार बिजली बचत! 60W से 9W LED पर आने से पूरी रात रोशनी बनी रहती है।',
        kn: 'ಅದ್ಭುತ ವಿದ್ಯುತ್ ಉಳಿತಾಯ! 9W LED ಬಳಸುವುದರಿಂದ ರಾತ್ರಿ ಪೂರ್ತಿ ಬೆಳಕು ಸಿಗುತ್ತದೆ.',
      },
      mitraIntro: {
        en: 'Check wattage labels at House & Solar Labs to stretch stored solar energy cleanly through the night!',
        hi: 'घर और सौर लैब में वाट क्षमता की जाँच कर ऊर्जा बचाएँ!',
        kn: 'ಮನೆ ಮತ್ತು ಸೌರ ಲ್ಯಾಬ್‌ನಲ್ಲಿ ವ್ಯಾಟ್ ಸಾಮರ್ಥ್ಯ ಪರೀಕ್ಷಿಸಿ!',
      },
      requiredLocations: ['solar', 'house'],
      minCluesRequired: 2,
      cluePool: [
        {
          id: 'clue_ng_bulb',
          locationId: 'house',
          locationName: 'House Study Room',
          tileX: 7.5,
          tileY: 8.6,
          icon: '💡',
          title: { en: 'Check Bulb Wattage Sticker', hi: 'बल्ब की वाट क्षमता पढ़ें', kn: 'ಬಲ್ಬ್ ವ್ಯಾಟ್ ಸ್ಟಿಕ್ಕರ್ ಓದಿ' },
          observationText: {
            en: 'Five 60W filament bulbs burn 300W (mostly wasted heat!), draining 1,200 Wh in just 4 hours.',
            hi: 'पाँच 60W बल्ब 300W खपत करते हैं (अधिकांश गर्मी में बर्बाद!), जिससे बैटरी 4 घंटे में खत्म होती है।',
            kn: 'ಐದು 60W ಬಲ್ಬ್‌ಗಳು 300W ಬಳಸುತ್ತವೆ, ಇದರಿಂದ ಬ್ಯಾಟರಿ 4 ಗಂಟೆಯಲ್ಲಿ ಖಾಲಿಯಾಗುತ್ತದೆ.',
          },
          evidenceLabel: {
            en: 'Clue: Five 60W filament bulbs waste massive heat energy (300 W load).',
            hi: 'सुराग: पाँच पुराने 60W बल्ब मिलकर 300W खपत करते हैं।',
            kn: 'ಸುಳಿವು: ಐದು ಹಳೆಯ 60W ಬಲ್ಬ್‌ಗಳು 300W ಶಕ್ತಿ ವ್ಯರ್ಥ ಮಾಡುತ್ತವೆ.',
          },
        },
        {
          id: 'clue_ng_led',
          locationId: 'solar',
          locationName: 'LED Test Bench',
          tileX: 21.8,
          tileY: 37.8,
          icon: '🔋',
          title: { en: 'Compare 9W LED Consumption', hi: '9W LED की खपत देखें', kn: '9W LED ಬಳಕೆ ಹೋಲಿಸಿ' },
          observationText: {
            en: 'Five 9W LEDs produce equal brightness using only 45W total — lasting over 26 hours on 1,200 Wh!',
            hi: 'पाँच 9W LED बराबर रोशनी देते हुए केवल 45W खर्च करती हैं — 26 घंटे से अधिक चलती हैं!',
            kn: 'ಐದು 9W LED ಗಳು ಕೇವಲ 45W ಬಳಸಿ 26 ಗಂಟೆಗೂ ಹೆಚ್ಚು ಕಾಲ ಬೆಳಕು ನೀಡುತ್ತವೆ!',
          },
          evidenceLabel: {
            en: 'Clue: LEDs reduce lighting energy load by 85% for the exact same light.',
            hi: 'सुराग: LED समान प्रकाश के लिए 85% कम बिजली खर्च करती है।',
            kn: 'ಸುಳಿವು: LED ಗಳು 85% ವಿದ್ಯುತ್ ಉಳಿಸುತ್ತವೆ.',
          },
        },
      ],
      targetLabKind: 'core_lab',
      targetLabId: 'solar',
      targetLabLabel: { en: 'Solar Energy Lab', hi: 'सौर ऊर्जा लैब', kn: 'ಸೌರಶಕ್ತಿ ಲ್ಯಾಬ್' },
      ncertCurriculumId: 'NCERT_SCI8_CH04_ELECTRIC_EFFECTS',
      questionVariants: [
        {
          id: 'q_ng_led_hrs',
          difficulty: 'explorer',
          format: 'numeric',
          concept: 'watts_kwh_efficiency',
          prompt: {
            en: 'If village study rooms switch to LED bulbs drawing 100 W total instead of 300 W, how many hours will a 1,200 Wh battery last?',
            hi: 'यदि कुल लोड 300W से घटकर 100W रह जाए, तो 1,200 Wh बैटरी कितने घंटे चलेगी?',
            kn: 'ಒಟ್ಟು ಲೋಡ್ 300W ನಿಂದ 100W ಗೆ ಇಳಿದರೆ, 1,200 Wh ಬ್ಯಾಟರಿ ಎಷ್ಟು ಗಂಟೆ ಬರುತ್ತದೆ?',
          },
          numericAnswer: 12,
          tolerance: 0.2,
          unit: 'hours',
          hint: {
            en: 'Hours = Battery Capacity (1,200 Wh) ÷ Load Power (100 W).',
            hi: 'घंटे = 1,200 ÷ 100।',
            kn: 'ಗಂಟೆಗಳು = 1,200 ÷ 100.',
          },
          explanation: {
            en: '1,200 Wh ÷ 100 W = 12 hours — lasting comfortably all night long (NCERT Class 8 Ch. 4)!',
            hi: '1,200 ÷ 100 = 12 घंटे — पूरी रात पर्याप्त रोशनी!',
            kn: '1,200 ÷ 100 = 12 ಗಂಟೆಗಳು — ರಾತ್ರಿ ಪೂರ್ತಿ ಬೆಳಕು!',
          },
        },
      ],
      decisions: [
        {
          id: 'dec_ng_led_micro',
          label: {
            en: 'Upgrade Village Lamps to 9W LEDs & Prioritise Essential Study/Clinic Loads',
            hi: 'गाँव में 9W LED लगाएँ व आवश्यक रोशनी को प्राथमिकता दें',
            kn: 'ಗ್ರಾಮದ ಬಲ್ಬ್‌ಗಳನ್ನು 9W LED ಗೆ ಬದಲಿಸಿ',
          },
          scientificReasoning: {
            en: 'Eliminates resistive heating losses and triples night-time battery autonomy.',
            hi: 'ऊष्मा हानि रोककर बैटरी चलने का समय तीन गुना बढ़ा देता है।',
            kn: 'ಶಾಖ ನಷ್ಟ ತಡೆದು ಬ್ಯಾಟರಿ ಅವಧಿಯನ್ನು ಮೂರು ಪಟ್ಟು ಹೆಚ್ಚಿಸುತ್ತದೆ.',
          },
          outcomeType: 'resolved_optimal',
          outcomeFeedback: {
            en: 'Evenings Brightened! Clinics and homes stay illuminated from sunset to sunrise.',
            hi: 'शामें रोशन! क्लिनिक और घर सूर्योदय तक रोशन रहते हैं।',
            kn: 'ಸಂಜೆಗಳು ಬೆಳಗಿವೆ! ಆಸ್ಪತ್ರೆ ಮತ್ತು ಮನೆಗಳಿಗೆ ರಾತ್ರಿಯಿಡೀ ಬೆಳಕು ಸಿಗುತ್ತಿದೆ.',
          },
          simulationActionHint: 'solar',
          xpBonus: 35,
        },
      ],
      followupStoryIds: ['story_engineering_pressure'],
      baseXp: 85,
    },
  ],
  story_market_profit: [
    {
      variantId: 'village_savings_interest_challenge',
      title: {
        en: 'The Cooperative Savings & Interest Challenge',
        hi: 'सहकारी बचत और ब्याज की पहेली',
        kn: 'ಸಹಕಾರಿ ಉಳಿತಾಯ ಮತ್ತು ಬಡ್ಡಿ ಸವಾಲು',
      },
      subtitle: {
        en: 'Cashier Priya helps families plan a ₹12,000 budget and calculate deposit interest.',
        hi: 'परिवार को ₹12,000 बजट बनाने व बचत पर ब्याज निकालने में मदद करें।',
        kn: '₹12,000 ಕುಟುಂಬ ಬಜೆಟ್ ಮತ್ತು ಠೇವಣಿ ಬಡ್ಡಿ ಲೆಕ್ಕಾಚಾರದಲ್ಲಿ ಸಹಾಯ ಮಾಡಿ.',
      },
      problemStatement: {
        en: 'Inspect Cooperative Bank deposit ledgers & Market discount notices, then verify Simple Interest inside CooperativeBankModal!',
        hi: 'सहकारी बैंक और बाज़ार जाकर बचत व ब्याज गणना हल करें।',
        kn: 'ಸಹಕಾರಿ ಬ್ಯಾಂಕ್ ಮತ್ತು ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಬಡ್ಡಿ ಹಾಗೂ ಬಜೆಟ್ ಲೆಕ್ಕ ಹಾಕಿ.',
      },
      npcId: 'npc_cashier_priya',
      npcName: { en: 'Cashier Priya', hi: 'कैशियर प्रिया', kn: 'ಕ್ಯಾಷಿಯರ್ ಪ್ರಿಯಾ' },
      npcIntroDialogue: {
        en: 'Families want to save for drip pipes next season! Inspect our Interest Rate Board and compute how much ₹4,000 earns at 5% per year over 2 years.',
        hi: 'किसान परिवार अगले मौसम के लिए बचत करना चाहते हैं! 5% वार्षिक ब्याज पर ₹4,000 का 2 वर्ष का ब्याज निकालें।',
        kn: 'ಮುಂದಿನ ಋತುವಿಗೆ ಉಳಿತಾಯ ಮಾಡಲು ₹4,000 ಕ್ಕೆ 5% ಬಡ್ಡಿಯಲ್ಲಿ 2 ವರ್ಷದ ಬಡ್ಡಿ ಎಷ್ಟಾಗುತ್ತದೆ ಲೆಕ್ಕ ಹಾಕಿ.',
      },
      npcCompletionDialogue: {
        en: 'Wonderful financial planning! Consistent savings protect rural families from high-interest moneylenders.',
        hi: 'शानदार वित्तीय योजना! सहकारी बचत परिवारों को महँगे कर्ज़ से बचाती है।',
        kn: 'ಅದ್ಭುತ ಹಣಕಾಸು ಯೋಜನೆ! ಸಹಕಾರಿ ಉಳಿತಾಯ ಕುಟುಂಬಗಳನ್ನು ರಕ್ಷಿಸುತ್ತದೆ.',
      },
      mitraIntro: {
        en: 'Gather rate clues from the Cooperative Bank & Math Market, then practice Simple Interest SI = (P × R × T) / 100!',
        hi: 'सहकारी बैंक में साधारण ब्याज SI = (P × R × T) / 100 समझें!',
        kn: 'ಸಹಕಾರಿ ಬ್ಯಾಂಕ್‌ನಲ್ಲಿ ಸರಳ ಬಡ್ಡಿ SI = (P × R × T) / 100 ಲೆಕ್ಕ ಹಾಕಿ!',
      },
      requiredLocations: ['cooperative_bank', 'math_market'],
      minCluesRequired: 2,
      cluePool: [
        {
          id: 'clue_bk_si',
          locationId: 'cooperative_bank',
          locationName: 'Cooperative Savings Counter',
          tileX: 21.8,
          tileY: 46.8,
          icon: '💳',
          title: { en: 'Check Deposit Rate Notice', hi: 'जमा ब्याज दर बोर्ड देखें', kn: 'ಠೇವಣಿ ಬಡ್ಡಿ ದರ ನೋಡಿ' },
          observationText: {
            en: 'Rural deposits earn 5% per annum Simple Interest cleanly without hidden withdrawal penalties.',
            hi: 'सहकारी जमा पर बिना किसी छिपे शुल्क के 5% वार्षिक साधारण ब्याज मिलता है।',
            kn: 'ಸಹಕಾರಿ ಠೇವಣಿಗೆ ವಾರ್ಷಿಕ 5% ಸರಳ ಬಡ್ಡಿ ಸಿಗುತ್ತದೆ.',
          },
          evidenceLabel: {
            en: 'Clue: Cooperative deposit SI = (Principal × Rate × Time) ÷ 100.',
            hi: 'सुराग: साधारण ब्याज = (मूलधन × दर × समय) ÷ 100।',
            kn: 'ಸುಳಿವು: ಸರಳ ಬಡ್ಡಿ = (ಅಸಲು × ದರ × ಸಮಯ) ÷ 100.',
          },
        },
        {
          id: 'clue_bk_disc',
          locationId: 'math_market',
          locationName: 'Math Market Seed Stall',
          tileX: 36.2,
          tileY: 17.5,
          icon: '🏪',
          title: { en: 'Check Bulk Co-op Discount', hi: 'थोक सहकारी छूट देखें', kn: 'ಸಗಟು ಸಹಕಾರಿ ರಿಯಾಯಿತಿ ನೋಡಿ' },
          observationText: {
            en: 'Buying seeds together as a village cooperative gives a 15% bulk discount on input costs.',
            hi: 'सहकारी समूह के रूप में बीज खरीदने पर 15% थोक छूट मिलती है।',
            kn: 'ಸಹಕಾರಿಯಾಗಿ ಬೀಜ ಖರೀದಿಸಿದರೆ 15% ರಿಯಾಯಿತಿ ಸಿಗುತ್ತದೆ.',
          },
          evidenceLabel: {
            en: 'Clue: Co-op bulk purchasing lowers upfront seasonal expenses by 15%.',
            hi: 'सुराग: सामूहिक खरीद से खेती की शुरुआती लागत 15% कम होती है।',
            kn: 'ಸುಳಿವು: ಒಟ್ಟಾಗಿ ಖರೀದಿಸುವುದರಿಂದ ವೆಚ್ಚ 15% ಉಳಿಯುತ್ತದೆ.',
          },
        },
      ],
      targetLabKind: 'civic_center',
      targetLabId: 'cooperative_bank',
      targetLabLabel: { en: 'Village Cooperative Bank', hi: 'गाँव सहकारी बैंक', kn: 'ಗ್ರಾಮ ಸಹಕಾರಿ ಬ್ಯಾಂಕ್' },
      ncertCurriculumId: 'NCERT_ECO10_CH03_MONEY_CREDIT',
      questionVariants: [
        {
          id: 'q_bk_si_calc',
          difficulty: 'explorer',
          format: 'numeric',
          concept: 'cooperative_budget',
          prompt: {
            en: 'A family deposits ₹4,000 in the Cooperative Bank at 5% simple interest per year for 2 years. How much Interest (₹) will they earn?',
            hi: 'एक परिवार सहकारी बैंक में ₹4,000, 5% वार्षिक साधारण ब्याज पर 2 साल के लिए जमा करता है। उन्हें कितना ब्याज (₹) मिलेगा?',
            kn: 'ಒಂದು ಕುಟುಂಬ ₹4,000 ಅನ್ನು ವಾರ್ಷಿಕ 5% ಸರಳ ಬಡ್ಡಿಯಲ್ಲಿ 2 ವರ್ಷ ಇಟ್ಟರೆ ಎಷ್ಟು ಬಡ್ಡಿ (₹) ಸಿಗುತ್ತದೆ?',
          },
          numericAnswer: 400,
          tolerance: 2,
          unit: '₹',
          hint: {
            en: 'Use SI = (4000 × 5 × 2) ÷ 100.',
            hi: '(4000 × 5 × 2) ÷ 100 की गणना करें।',
            kn: '(4000 × 5 × 2) ÷ 100 ಲೆಕ್ಕ ಹಾಕಿ.',
          },
          explanation: {
            en: 'SI = (4000 × 5 × 2) / 100 = ₹400! Total amount becomes ₹4,400.',
            hi: '(4000 × 5 × 2) ÷ 100 = ₹400 ब्याज! कुल राशि ₹4,400 होगी।',
            kn: '(4000 × 5 × 2) ÷ 100 = ₹400 ಬಡ್ಡಿ! ಒಟ್ಟು ಮೊತ್ತ ₹4,400.',
          },
        },
      ],
      decisions: [
        {
          id: 'dec_bk_save',
          label: {
            en: 'Start Cooperative Monthly Savings Deposit + Bulk Seed Buying',
            hi: 'सहकारी मासिक बचत खाता खोलें व सामूहिक बीज खरीद अपनाएँ',
            kn: 'ಸಹಕಾರಿ ಮಾಸಿಕ ಉಳಿತಾಯ ಮತ್ತು ಒಟ್ಟಾಗಿ ಬೀಜ ಖರೀದಿ ಪ್ರಾರಂಭಿಸಿ',
          },
          scientificReasoning: {
            en: 'Earns positive interest on reserves while avoiding predatory informal loan rates.',
            hi: 'बचत पर ब्याज मिलता है और महँगे कर्ज़ से सुरक्षा मिलती है।',
            kn: 'ಉಳಿತಾಯದ ಮೇಲೆ ಬಡ್ಡಿ ಸಿಗುತ್ತದೆ ಮತ್ತು ಸಾಲದ ಹೊರೆ ತಪ್ಪುತ್ತದೆ.',
          },
          outcomeType: 'resolved_optimal',
          outcomeFeedback: {
            en: 'Budget Balanced! Families built an emergency reserve fund cleanly.',
            hi: 'बजट संतुलित! परिवारों ने सुरक्षित आपातकालीन बचत कोष बना लिया।',
            kn: 'ಬಜೆಟ್ ಸಮತೋಲನ! ಕುಟುಂಬಗಳು ಸುರಕ್ಷಿತ ಉಳಿತಾಯ ನಿಧಿ ನಿರ್ಮಿಸಿವೆ.',
          },
          xpBonus: 35,
        },
      ],
      followupStoryIds: ['story_market_profit'],
      baseXp: 85,
    },
  ],
  story_pond_ecosystem: [
    {
      variantId: 'disappearing_trees_erosion',
      title: {
        en: 'The Disappearing Orchard Trees Challenge',
        hi: 'गायब होते पेड़ों और मिट्टी कटाव की चुनौती',
        kn: 'ಕಣ್ಮರೆಯಾಗುತ್ತಿರುವ ಮರಗಳು ಮತ್ತು ಮಣ್ಣಿನ ಸವೆತ ಸವಾಲು',
      },
      subtitle: {
        en: 'Check why monsoon runoff washes brown silt straight toward our pond!',
        hi: 'मानसूनी पानी तालाब में इतनी भूरी मिट्टी क्यों बहा कर ला रहा है?',
        kn: 'ಮಳೆನೀರು ಕೆಂಪು ಮಣ್ಣನ್ನು ಕೆರೆಗೆ ಏಕೆ ಕೊಚ್ಚಿ ತರುತ್ತಿದೆ?',
      },
      problemStatement: {
        en: 'Inspect cleared slope trees & Banyan/Guava root zones, then design a tree-planting plan!',
        hi: 'कटे पेड़ों वाली ढलान व बरगद/अमरूद की जड़ों का निरीक्षण करें।',
        kn: 'ಇಳಿಜಾರಿನ ಮರಗಳು ಮತ್ತು ಆಲದ/ಪೇರಲ ಮರಗಳ ಬೇರುಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.',
      },
      npcId: 'npc_nurse_kavita',
      npcName: { en: 'Nurse Kavita', hi: 'नर्स कविता', kn: 'ನರ್ಸ್ ಕವಿತಾ' },
      npcIntroDialogue: {
        en: 'Did you notice dusty winds and muddy runoff near the western path? Come inspect the Banyan roots & tree cover!',
        hi: 'पश्चिमी रास्ते पर धूल व मिट्टी का कटाव बढ़ गया है! आइए बरगद व पेड़ों के संरक्षण की जाँच करें।',
        kn: 'ಪಶ್ಚಿಮ ದಾರಿಯಲ್ಲಿ ಮಣ್ಣಿನ ಸವೆತ ಹೆಚ್ಚಾಗಿದೆ! ಆಲದ ಮರ ಮತ್ತು ಗಿಡಗಳನ್ನು ಪರಿಶೀಲಿಸೋಣ ಬನ್ನಿ.',
      },
      npcCompletionDialogue: {
        en: 'What a cool shade canopy! Tree roots lock soil tightly and cool summer afternoons naturally.',
        hi: 'कितनी सुखद छाया! पेड़ों की जड़ें मिट्टी थामे रखती हैं और गाँव को ठंडा रखती हैं।',
        kn: 'ಎಂತಹ ತಂಪಾದ ನೆರಳು! ಮರದ ಬೇರುಗಳು ಮಣ್ಣನ್ನು ಭದ್ರವಾಗಿ ಹಿಡಿದಿಟ್ಟಿವೆ.',
      },
      mitraIntro: {
        en: 'Explore Banyan/Neem trees and Biology House to understand soil erosion and transpiration cooling!',
        hi: 'बरगद व जीव विज्ञान कक्ष से मिट्टी कटाव और वाष्पोत्सर्जन समझें!',
        kn: 'ಆಲದ ಮರ ಮತ್ತು ಜೀವಶಾಸ್ತ್ರ ಮನೆಯಲ್ಲಿ ಮಣ್ಣಿನ ಸವೆತ ತಡೆಯನ್ನು ತಿಳಿಯಿರಿ!',
      },
      requiredLocations: ['tree', 'biology_house'],
      minCluesRequired: 2,
      cluePool: [
        {
          id: 'clue_dt_roots',
          locationId: 'tree',
          locationName: 'Western Banyan Shade',
          tileX: 25.0,
          tileY: 22.0,
          icon: '🌴',
          title: { en: 'Compare Forested vs Bare Soil', hi: 'पेड़ वाली बनाम खाली मिट्टी देखें', kn: 'ಮರವಿರುವ ಮತ್ತು ಬರಡು ಮಣ್ಣು ಹೋಲಿಸಿ' },
          observationText: {
            en: 'Dense fibrous & taproot networks bind topsoil firmly so rain soaks in cleanly without muddy runoff.',
            hi: 'पेड़ों की जड़ों का जाल मिट्टी को मजबूती से बाँधता है जिससे बारिश का पानी अंदर सोखा जाता है।',
            kn: 'ಮರದ ಬೇರುಗಳು ಮಣ್ಣನ್ನು ಗಟ್ಟಿಯಾಗಿ ಹಿಡಿದು ಮಳೆನೀರು ಇಂಗಲು ಸಹಾಯ ಮಾಡುತ್ತವೆ.',
          },
          evidenceLabel: {
            en: 'Clue: Deforestation accelerates topsoil erosion and muddies nearby ponds.',
            hi: 'सुराग: पेड़ कटने से उपजाऊ मिट्टी बह जाती है और तालाब गंदला होता है।',
            kn: 'ಸುಳಿವು: ಮರ ಕಡಿಯುವುದರಿಂದ ಮಣ್ಣು ಕೊಚ್ಚಿಹೋಗಿ ಕೆರೆ ಕಲುಷಿತವಾಗುತ್ತದೆ.',
          },
        },
        {
          id: 'clue_dt_carbon',
          locationId: 'biology_house',
          locationName: 'Canopy Cooling Board',
          tileX: 30.8,
          tileY: 8.8,
          icon: '🍃',
          title: { en: 'Inspect Leaf Transpiration', hi: 'पत्तियों में वाष्पोत्सर्जन देखें', kn: 'ಎಲೆಗಳ ಬಾಷ್ಪವಿಸರ್ಜನೆ ನೋಡಿ' },
          observationText: {
            en: 'Tree leaves absorb CO₂ during photosynthesis, release O₂, and cool air through water transpiration.',
            hi: 'पेड़ों की पत्तियाँ CO₂ सोखती हैं, ऑक्सीजन देती हैं और वाष्पोत्सर्जन से हवा ठंडी रखती हैं।',
            kn: 'ಮರಗಳು CO₂ ಹೀರಿ ಆಮ್ಲಜನಕ ನೀಡುತ್ತವೆ ಮತ್ತು ಗಾಳಿಯನ್ನು ತಂಪಾಗಿಸುತ್ತವೆ.',
          },
          evidenceLabel: {
            en: 'Clue: Planting native Neem, Mango, and Banyan trees lowers village heat.',
            hi: 'सुराग: नीम, आम और बरगद जैसे वृक्ष गाँव के तापमान को कम रखते हैं।',
            kn: 'ಸುಳಿವು: ದೇಶೀಯ ಮರಗಳನ್ನು ನೆಡುವುದರಿಂದ ಹಳ್ಳಿಯ ಉಷ್ಣತೆ ಕಡಿಮೆಯಾಗುತ್ತದೆ.',
          },
        },
      ],
      targetLabKind: 'learning_house',
      targetLabId: 'biology_house',
      targetLabLabel: { en: 'Biology Learning House', hi: 'जीव विज्ञान कक्ष', kn: 'ಜೀವಶಾಸ್ತ್ರ ಮನೆ' },
      ncertCurriculumId: 'NCERT_SCI6_CH02_DIVERSITY',
      questionVariants: [
        {
          id: 'q_dt_erosion',
          difficulty: 'explorer',
          format: 'fill_blank',
          concept: 'pollinators_erosion',
          prompt: {
            en: 'Washing away of fertile topsoil by wind or flowing rainwater when trees are cut down is called soil ________.',
            hi: 'पेड़ कटने पर हवा या बारिश के पानी से उपजाऊ ऊपरी मिट्टी के बह जाने को मृदा ________ कहते हैं।',
            kn: 'ಮರಗಳನ್ನು ಕಡಿದಾಗ ಗಾಳಿ ಅಥವಾ ಮಳೆನೀರಿನಿಂದ ಫಲವತ್ತಾದ ಮೇಲ್ಮಣ್ಣು ಕೊಚ್ಚಿಹೋಗುವುದನ್ನು ಮಣ್ಣಿನ ________ ಎನ್ನುತ್ತಾರೆ.',
          },
          blankAnswers: ['erosion', 'soil erosion', 'कटाव', 'सವೆತ', 'ಸವೆತ'],
          hint: {
            en: 'Starts with "e..." — roots bind soil to prevent it.',
            hi: 'जड़ें मिट्टी के कटाव (erosion) को रोकती हैं।',
            kn: 'ಮಣ್ಣಿನ ಸವೆತ (erosion).',
          },
          explanation: {
            en: 'Soil erosion! Deep taproots and leaf litter cushion raindrops and bind soil grains together (NCERT Science & Geography).',
            hi: 'मृदा अपरदन / कटाव! जड़ों का जाल मिट्टी के कणों को बाँधकर रखता है।',
            kn: 'ಮಣ್ಣಿನ ಸವೆತ! ಬೇರುಗಳು ಮಣ್ಣನ್ನು ಭದ್ರವಾಗಿ ಹಿಡಿದಿಟ್ಟು ಸವೆತ ತಡೆಯುತ್ತವೆ.',
          },
        },
      ],
      decisions: [
        {
          id: 'dec_dt_plant_belt',
          label: {
            en: 'Replant Neem & Guava Shelterbelt Along Farm Slope',
            hi: 'खेत की ढलान पर नीम व अमरूद के पेड़ लगाएँ',
            kn: 'ಹೊಲದ ಇಳಿಜಾರಿನಲ್ಲಿ ಬೇವು ಮತ್ತು ಪೇರಲ ಮರಗಳನ್ನು ನೆಡಿ',
          },
          scientificReasoning: {
            en: 'Anchors topsoil, increases infiltration, and restores shade.',
            hi: 'ऊपरी मिट्टी बचाता है, जल रिसाव बढ़ाता है और छाया देता है।',
            kn: 'ಮೇಲ್ಮಣ್ಣನ್ನು ರಕ್ಷಿಸಿ ತಂಪಾದ ನೆರಳು ನೀಡುತ್ತದೆ.',
          },
          outcomeType: 'resolved_optimal',
          outcomeFeedback: {
            en: 'Shelterbelt Planted! Pond runoff cleared up and shade returned.',
            hi: 'हरित पट्टी तैयार! तालाब का पानी साफ हो गया और छाया लौट आई।',
            kn: 'ಹಸಿರು ಪಟ್ಟಿ ಸಿದ್ಧವಾಗಿದೆ! ಕೆರೆ ನೀರು ಶುದ್ಧವಾಗಿದೆ.',
          },
          xpBonus: 35,
        },
      ],
      followupStoryIds: ['story_soil_chemistry_mystery'],
      baseXp: 85,
    },
  ],
  story_railway_delay: [
    {
      variantId: 'market_ticket_discount_delivery',
      title: {
        en: 'Conductor Salim’s Freight & Family Fare Challenge',
        hi: 'कंडक्टर सलीम की टिकट व माल ढुलाई चुनौती',
        kn: 'ಕಂಡಕ್ಟರ್ ಸಲೀಮ್ ಅವರ ಟಿಕೆಟ್ ಮತ್ತು ಸರಕು ಸವಾಲು',
      },
      subtitle: {
        en: 'Calculate group fares and compare train vs road truck cost for farmers!',
        hi: 'किसानों के लिए सामूहिक किराया व ट्रेन बनाम ट्रक खर्च की तुलना करें।',
        kn: 'ರೈತರಿಗಾಗಿ ರೈಲು ಮತ್ತು ಟ್ರಕ್ ಸಾಗಣೆ ವೆಚ್ಚವನ್ನು ಹೋಲಿಸಿ.',
      },
      problemStatement: {
        en: 'Visit Conductor Salim near the Railway Platform and compute group fares & freight efficiency in RailwayStationModal.',
        hi: 'रेलवे प्लेटफॉर्म पर कंडक्टर सलीम से मिलें और किराया व औसत चाल निकालें।',
        kn: 'ಕಂಡಕ್ಟರ್ ಸಲೀಮ್ ಅವರನ್ನು ಭೇಟಿಯಾಗಿ ಪ್ರಯಾಣ ದರ ಮತ್ತು ವೆಚ್ಚ ಲೆಕ್ಕ ಹಾಕಿ.',
      },
      npcId: 'npc_conductor_salim',
      npcName: { en: 'Conductor Salim', hi: 'कंडक्टर सलीम', kn: 'ಕಂಡಕ್ಟರ್ ಸಲೀಮ್' },
      npcIntroDialogue: {
        en: 'Tickets please! A farmer’s cooperative of 2 adults and 2 children wants to travel 100 km with a 10% group discount—help calculate their fare!',
        hi: 'टिकट कृपया! 2 वयस्क और 2 बच्चों को 10% छूट के साथ 100 किमी यात्रा करनी है — कुल किराया निकालें!',
        kn: 'ಟಿಕೆಟ್ ದಯವಿಟ್ಟು! 2 ವಯಸ್ಕರು ಮತ್ತು 2 ಮಕ್ಕಳು 10% ರಿಯಾಯಿತಿಯೊಂದಿಗೆ 100 ಕಿ.ಮೀ ಪ್ರಯಾಣಿಸಲು ಎಷ್ಟು ದರ?',
      },
      npcCompletionDialogue: {
        en: 'Ticket stamped cleanly! Rail freight beats diesel trucks cleanly on cost per tonne-km.',
        hi: 'बिल्कुल सही गणना! प्रति किलोमीटर रेल परिवहन किसानों के लिए सबसे किफ़ायती है।',
        kn: 'ನಿಖರ ಲೆಕ್ಕಾಚಾರ! ರೈಲು ಸಾಗಣೆ ರೈತರಿಗೆ ಅತ್ಯಂತ ಕಡಿಮೆ ವೆಚ್ಚದ್ದಾಗಿದೆ.',
      },
      mitraIntro: {
        en: 'Check fare rates on the Railway Platform & compare rail speed/cost at the Railway Station lab!',
        hi: 'प्लेटफॉर्म बोर्ड पर किराया दर देखें और रेलवे स्टेशन लैब में गणना करें!',
        kn: 'ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಬೋರ್ಡ್‌ನಲ್ಲಿ ದರ ಪರಿಶೀಲಿಸಿ ರೈಲ್ವೆ ಲ್ಯಾಬ್‌ನಲ್ಲಿ ಲೆಕ್ಕ ಹಾಕಿ!',
      },
      requiredLocations: ['railway_station'],
      minCluesRequired: 2,
      cluePool: [
        {
          id: 'clue_salim_rate',
          locationId: 'railway_station',
          locationName: 'Ticket Window Counter',
          tileX: 45.6,
          tileY: 47.4,
          icon: '🎟️',
          title: { en: 'Inspect Fare Tariff Chart', hi: 'किराया तालिका देखें', kn: 'ಪ್ರಯಾಣ ದರ ಪಟ್ಟಿ ನೋಡಿ' },
          observationText: {
            en: 'Standard fare = ₹1.50/km per adult, half price (₹0.75/km) per child, plus 10% cooperative discount.',
            hi: 'वयस्क किराया ₹1.50/किमी, बच्चे का आधा (₹0.75/किमी) और समूह पर 10% छूट।',
            kn: 'ವಯಸ್ಕರ ದರ ₹1.50/ಕಿ.ಮೀ, ಮಕ್ಕಳಿಗೆ ಅರ್ಧ (₹0.75/ಕಿ.ಮೀ) ಮತ್ತು 10% ರಿಯಾಯಿತಿ.',
          },
          evidenceLabel: {
            en: 'Clue: Over 100 km, 2 adults = ₹300, 2 children = ₹150 -> subtotal ₹450.',
            hi: 'सुराग: 100 किमी के लिए 2 वयस्क = ₹300, 2 बच्चे = ₹150 -> कुल ₹450।',
            kn: 'ಸುಳಿವು: 100 ಕಿ.ಮೀ ಗೆ 2 ವಯಸ್ಕರು = ₹300, 2 ಮಕ್ಕಳು = ₹150 -> ಒಟ್ಟು ₹450.',
          },
        },
        {
          id: 'clue_salim_rail_friction',
          locationId: 'railway_station',
          locationName: 'Steel Track Railhead',
          tileX: 52.0,
          tileY: 48.0,
          icon: '🛤️',
          title: { en: 'Check Rolling Friction Advantage', hi: 'लोहे की पटरी का घर्षण देखें', kn: 'ರೈಲು ಹಳಿಯ ಘರ್ಷಣೆ ನೋಡಿ' },
          observationText: {
            en: 'Smooth steel wheels on steel rails create far lower rolling friction than rubber tyres on rough dirt tracks.',
            hi: 'पटरियों पर लोहे के पहियों का घर्षण कच्ची सड़क पर रबर टायरों से बहुत कम होता है।',
            kn: 'ಹಳಿಯ ಮೇಲಿನ ಉಕ್ಕಿನ ಚಕ್ರಗಳು ಕಡಿಮೆ ಘರ್ಷಣೆಯಿಂದ ಹೆಚ್ಚು ದಕ್ಷತೆಯಿಂದ ಚಲಿಸುತ್ತವೆ.',
          },
          evidenceLabel: {
            en: 'Clue: Low rolling friction lets trains haul heavy grain sacks efficiently.',
            hi: 'सुराग: कम घर्षण के कारण ट्रेन कम ऊर्जा में भारी अनाज ढो सकती है।',
            kn: 'ಸುಳಿವು: ಕಡಿಮೆ ಘರ್ಷಣೆ ರೈಲುಗಳಿಗೆ ಭಾರವಾದ ಸರಕು ಸಾಗಿಸಲು ನೆರವಾಗುತ್ತದೆ.',
          },
        },
      ],
      targetLabKind: 'civic_center',
      targetLabId: 'railway_station',
      targetLabLabel: { en: 'Village Railway Station', hi: 'गाँव रेलवे स्टेशन', kn: 'ಗ್ರಾಮ ರೈಲ್ವೆ ನಿಲ್ದಾಣ' },
      ncertCurriculumId: 'NCERT_MATH7_CH10_QUANTITIES',
      questionVariants: [
        {
          id: 'q_salim_fare',
          difficulty: 'explorer',
          format: 'numeric',
          concept: 'transport_scheduling',
          prompt: {
            en: 'Ticket subtotal for 2 adults + 2 children over 100 km is ₹450. After a 10% group discount, what is the final total fare (₹)?',
            hi: '2 वयस्क व 2 बच्चों का कुल किराया ₹450 है। 10% छूट के बाद अंतिम किराया (₹) कितना होगा?',
            kn: '2 ವಯಸ್ಕರು ಮತ್ತು 2 ಮಕ್ಕಳ ಒಟ್ಟು ಟಿಕೆಟ್ ದರ ₹450. 10% ರಿಯಾಯಿತಿ ನಂತರ ಅಂತಿಮ ದರ (₹) ಎಷ್ಟು?',
          },
          numericAnswer: 405,
          tolerance: 2,
          unit: '₹',
          hint: {
            en: '10% of ₹450 is ₹45. Subtract ₹45 from ₹450.',
            hi: '₹450 का 10% = ₹45। 450 में से 45 घटाएँ।',
            kn: '₹450 ರ 10% = ₹45. 450 ರಲ್ಲಿ 45 ಕಳೆಯಿರಿ.',
          },
          explanation: {
            en: '₹450 − ₹45 = ₹405! Clean percentage math saves money for village families.',
            hi: '₹450 − ₹45 = ₹405! प्रतिशत की समझ परिवारों की बचत कराती है।',
            kn: '₹450 − ₹45 = ₹405! ಶೇಕಡಾವಾರು ಗಣಿತ ಉಳಿತಾಯಕ್ಕೆ ಸಹಾಯ ಮಾಡುತ್ತದೆ.',
          },
        },
      ],
      decisions: [
        {
          id: 'dec_salim_rail_coop',
          label: {
            en: 'Use Shared Rail Coach Cargo + Cooperative Group Ticket Booking',
            hi: 'साझा रेल माल डिब्बा और सामूहिक टिकट बुकिंग अपनाएँ',
            kn: 'ಹಂಚಿದ ರೈಲು ಸರಕು ಸಾಗಣೆ ಮತ್ತು ಗುಂಪು ಟಿಕೆಟ್ ಬುಕಿಂಗ್ ಬಳಸಿ',
          },
          scientificReasoning: {
            en: 'Takes advantage of low steel-wheel rolling friction and bulk 10% fare savings.',
            hi: 'कम घर्षण व 10% समूह छूट दोनों का लाभ उठाता है।',
            kn: 'ಕಡಿಮೆ ಘರ್ಷಣೆ ಮತ್ತು 10% ರಿಯಾಯಿತಿ ಲಾಭ ಪಡೆಯುತ್ತದೆ.',
          },
          outcomeType: 'resolved_optimal',
          outcomeFeedback: {
            en: 'Smart Logistics! Produce reached market at lowest cost and zero delay.',
            hi: 'किफ़ायती परिवहन! उपज सबसे कम खर्च में बाज़ार पहुँच गई।',
            kn: 'ಉತ್ತಮ ಸಾಗಣೆ! ಕಡಿಮೆ ವೆಚ್ಚದಲ್ಲಿ ಬೆಳೆ ಮಾರುಕಟ್ಟೆ ತಲುಪಿದೆ.',
          },
          xpBonus: 35,
        },
      ],
      followupStoryIds: ['story_market_profit'],
      baseXp: 85,
    },
  ],
};

export function getCombinedStoryCatalog() {
  return STORY_CATALOG.map((tmpl) => {
    const extras = FAMILY_EXTRA_VARIATIONS[tmpl.id] || [];
    return extras.length > 0
      ? { ...tmpl, variations: [...tmpl.variations, ...extras] }
      : tmpl;
  });
}
