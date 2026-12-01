import { StoryTemplate } from '../StoryState';

/**
 * Curated Story Family Library covering all 8 STEM domains:
 * 1. Water Mysteries (Drying Farm & Disappearing Well/Tank Pressure)
 * 2. Agricultural Mysteries
 * 3. Village Engineering
 * 4. Health & Hygiene (grade-safe)
 * 5. Energy & Electricity
 * 6. Market & Business
 * 7. Nature & Biodiversity
 * 8. Railway & Transportation
 */
export const STORY_CATALOG: StoryTemplate[] = [
  // =========================================================================
  // FAMILY 1: WATER MYSTERIES (Includes Section 9 Reference Adventure)
  // =========================================================================
  {
    id: 'story_drying_farm',
    family: 'water_mysteries',
    recommendedRoles: ['farmer', 'explorer', 'environmentalist'],
    minGrade: 6,
    concepts: ['irrigation_efficiency', 'water_volume', 'water_conservation'],
    variations: [
      {
        variantId: 'drying_farm_canal_drip',
        title: {
          en: 'The Mystery of the Drying Farm',
          hi: 'सूखते खेत का रहस्य',
          kn: 'ಒಣಗುತ್ತಿರುವ ಹೊಲದ ರಹಸ್ಯ',
        },
        subtitle: {
          en: 'Farmer Ramu needs your help — crops are thirsty even though water remains in the well.',
          hi: 'कुएँ में पानी होने के बाद भी फसलें सूख रही हैं — किसान रामू की मदद करें।',
          kn: 'ಬಾವಿಯಲ್ಲಿ ನೀರಿದ್ದರೂ ಬೆಳೆಗಳು ಒಣಗುತ್ತಿವೆ — ರೈತ ರಾಮುಗೆ ಸಹಾಯ ಮಾಡಿ.',
        },
        problemStatement: {
          en: 'Farmer Ramu noticed cracks along his flood-irrigation bunds while the village well still holds groundwater. Inspect both sites and run Farm Lab experiments to solve the water loss.',
          hi: 'किसान रामू ने देखा कि कुएँ में पानी होने पर भी खेत तक पर्याप्त नमी नहीं पहुँच रही। खेत और कुएँ की जाँच करें।',
          kn: 'ಬಾವಿಯಲ್ಲಿ ನೀರಿದ್ದರೂ ಹೊಲಕ್ಕೆ ನೀರು ತಲುಪುತ್ತಿಲ್ಲ. ಜಮೀನು ಮತ್ತು ಬಾವಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
        },
        npcId: 'npc_farmer_ramu',
        npcName: { en: 'Farmer Ramu', hi: 'किसान रामू', kn: 'ರೈತ ರಾಮು' },
        npcIntroDialogue: {
          en: 'My crops are drying, but I do not understand why. We still have water in the village well! Can you investigate the well, my farm, or talk to Officer Dev?',
          hi: 'मेरी फसलें सूख रही हैं, पर कुएँ में अब भी पानी है! क्या आप कुएँ और खेत की जाँच करने में मेरी मदद करेंगे?',
          kn: 'ನನ್ನ ಬೆಳೆಗಳು ಒಣಗುತ್ತಿವೆ, ಆದರೆ ಬಾವಿಯಲ್ಲಿ ಇನ್ನೂ ನೀರಿದೆ! ದಯವಿಟ್ಟು ಬಾವಿ ಮತ್ತು ಹೊಲವನ್ನು ಪರಿಶೀಲಿಸಿ ಸಹಾಯ ಮಾಡಿ!',
        },
        npcCompletionDialogue: {
          en: 'Thank you for helping my farm! With drip laterals and sealed channels, every drop reaches my crop roots cleanly.',
          hi: 'मेरे खेत की मदद करने के लिए धन्यवाद! अब हर बूँद सीधे पौधों की जड़ों तक पहुँच रही है।',
          kn: 'ನನ್ನ ಹೊಲಕ್ಕೆ ಸಹಾಯ ಮಾಡಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದಗಳು! ಈಗ ಪ್ರತಿ ಹನಿ ನೀರು ಬೇರುಗಳಿಗೆ ತಲುಪುತ್ತಿದೆ.',
        },
        mitraIntro: {
          en: 'Farmer Ramu says his crops are drying even though the well still contains water. Walk to inspect at least 2 locations (Well, Farm, or Water Tank), gather evidence, then open the Farm Lab!',
          hi: 'किसान रामू की फसलें सूख रही हैं। कम से कम 2 स्थानों (कुआँ, खेत, टंकी) से सुराग इकट्ठा करें और खेत लैब में प्रयोग करें!',
          kn: 'ರೈತ ರಾಮು ಅವರ ಬೆಳೆಗಳು ಒಣಗುತ್ತಿವೆ. ಬಾವಿ ಅಥವಾ ಹೊಲದಿಂದ ಸುಳಿವುಗಳನ್ನು ಸಂಗ್ರಹಿಸಿ ಕೃಷಿ ಲ್ಯಾಬ್‌ನಲ್ಲಿ ಪರೀಕ್ಷಿಸಿ!',
        },
        requiredLocations: ['well', 'farm', 'tank'],
        minCluesRequired: 2,
        cluePool: [
          {
            id: 'clue_df_well_level',
            locationId: 'well',
            locationName: 'Community Well',
            tileX: 23.5,
            tileY: 16.5,
            icon: '🪣',
            title: { en: 'Inspect Village Well Level', hi: 'गाँव के कुएँ का जल स्तर देखें', kn: 'ಬಾವಿಯ ನೀರಿನ ಮಟ್ಟ ಪರಿಶೀಲಿಸಿ' },
            observationText: {
              en: 'Water stands cleanly in the well shaft, and the pulley rope draws cool water without blockage.',
              hi: 'कुएँ में पर्याप्त पानी मौजूद है और घिरनी से आसानी से पानी निकल रहा है।',
              kn: 'ಬಾವಿಯಲ್ಲಿ ನೀರಿನ ಮಟ್ಟ ಚೆನ್ನಾಗಿದೆ ಮತ್ತು ಕಪ್ಪಿ ಸರಿಯಾಗಿ ಕೆಲಸ ಮಾಡುತ್ತಿದೆ.',
            },
            evidenceLabel: {
              en: 'Clue: Groundwater source is healthy — water is being lost AFTER pumping.',
              hi: 'सुराग: कुएँ में पानी ठीक है — पानी रास्ते या सिंचाई में बर्बाद हो रहा है।',
              kn: 'ಸುಳಿವು: ಬಾವಿಯಲ್ಲಿ ನೀರು ಚೆನ್ನಾಗಿದೆ — ನೀರು ಸಾಗಣೆ/ನೀರಾವರಿಯಲ್ಲಿ ವ್ಯರ್ಥವಾಗುತ್ತಿದೆ.',
            },
          },
          {
            id: 'clue_df_farm_bund',
            locationId: 'farm',
            locationName: 'Agricultural Farm Channels',
            tileX: 37.0,
            tileY: 7.4,
            icon: '🌾',
            title: { en: 'Examine Farm Irrigation Bunds', hi: 'खेत की सिंचाई नालियाँ जाँचें', kn: 'ಹೊಲದ ನೀರಾವರಿ ಕಾಲುವೆ ಪರಿಶೀಲಿಸಿ' },
            observationText: {
              en: 'Open earthen flood furrows are cracked and baking in the sun; ~55% of water evaporates or seeps away before reaching distant rows.',
              hi: 'खुली मिट्टी की नालियों में दरारें हैं; लगभग 55% पानी वाष्पीकरण और रिसाव से नष्ट हो रहा है।',
              kn: 'ತೆರೆದ ಮಣ್ಣಿನ ಕಾಲುವೆಗಳಲ್ಲಿ ಬಿರುಕುಗಳಿದ್ದು ಶೇ.55 ರಷ್ಟು ನೀರು ಬಾಷ್ಪೀಕರಣ ಮತ್ತು ಸೋರಿಕೆಯಿಂದ ವ್ಯರ್ಥವಾಗುತ್ತಿದೆ.',
            },
            evidenceLabel: {
              en: 'Clue: Flood irrigation + leaking bunds waste >50% water before roots drink.',
              hi: 'सुराग: खुली बहाव सिंचाई से 50% से अधिक पानी जड़ों तक पहुँचने से पहले ही बह जाता है।',
              kn: 'ಸುಳಿವು: ಕಾಲುವೆ ನೀರಾವರಿ ಮತ್ತು ಸೋರಿಕೆಯಿಂದ ಅರ್ಧಕ್ಕಿಂತ ಹೆಚ್ಚು ನೀರು ವ್ಯರ್ಥವಾಗುತ್ತಿದೆ.',
            },
          },
          {
            id: 'clue_df_tank_valve',
            locationId: 'tank',
            locationName: 'Overhead Tank Outlet',
            tileX: 7.8,
            tileY: 29.8,
            icon: '💧',
            title: { en: 'Check Water Tank Gravity Valve', hi: 'पानी टंकी का वाल्व जाँचें', kn: 'ನೀರಿನ ಟ್ಯಾಂಕ್ ವಾಲ್ವ್ ಪರಿಶೀಲಿಸಿ' },
            observationText: {
              en: 'Tank pressure is steady (P = ρgh), confirming enough hydraulic head to feed drip pipes across Ramu’s plot.',
              hi: 'टंकी का जल दाब (P = ρgh) बिल्कुल सही है — ड्रिप पाइप आसानी से चल सकते हैं।',
              kn: 'ಟ್ಯಾಂಕ್ ಒತ್ತಡ (P = ρgh) ಸರಿಯಾಗಿದ್ದು, ಹನಿ ನೀರಾವರಿ ಪೈಪ್‌ಗಳಿಗೆ ಸಾಕಾಗುತ್ತದೆ.',
            },
            evidenceLabel: {
              en: 'Clue: Tank head pressure supports gravity-fed Drip Irrigation.',
              hi: 'सुराग: टंकी का गुरुत्वाकर्षण दाब ड्रिप सिंचाई के लिए पर्याप्त है।',
              kn: 'ಸುಳಿವು: ಟ್ಯಾಂಕ್ ಎತ್ತರದ ಒತ್ತಡವು ಹನಿ ನೀರಾವರಿಗೆ ಸಾಕಾಗುತ್ತದೆ.',
            },
          },
        ],
        targetLabKind: 'core_lab',
        targetLabId: 'farm',
        targetLabLabel: { en: 'Agricultural Farm Lab', hi: 'कृषि फार्म लैब', kn: 'ಕೃಷಿ ಫಾರ್ಮ್ ಲ್ಯಾಬ್' },
        ncertCurriculumId: 'NCERT_SCI9_CH12_FOOD_RESOURCES',
        questionVariants: [
          {
            id: 'q_df_exp',
            difficulty: 'explorer',
            format: 'mcq',
            concept: 'irrigation_efficiency',
            prompt: {
              en: 'You observed flood furrows losing water to sun & leaks. Why does Drip Irrigation solve Farmer Ramu’s problem?',
              hi: 'आपने देखा कि खुली नालियों में पानी सूख व रिस रहा था। ड्रिप सिंचाई इस समस्या को कैसे हल करती है?',
              kn: 'ಹೊಲದಲ್ಲಿ ನೀರು ಬಿಸಿಲು ಮತ್ತು ಸೋರಿಕೆಯಿಂದ ವ್ಯರ್ಥವಾಗುತ್ತಿತ್ತು. ಹನಿ ನೀರಾವರಿ ಇದನ್ನು ಹೇಗೆ ಪರಿಹರಿಸುತ್ತದೆ?',
            },
            options: {
              en: [
                'It delivers droplets slowly right beside each plant root (~90% efficiency), eliminating surface runoff.',
                'It boils groundwater into steam above the crops.',
                'It stops plants from needing water at all.',
                'It doubles evaporation losses intentionally.',
              ],
              hi: [
                'यह बूँद-बूँद करके सीधे पौधों की जड़ों तक पानी पहुँचाती है (~90% दक्षता)।',
                'यह पानी को भाप बनाकर उड़ा देती है।',
                'इससे पौधों को पानी की ज़रूरत समाप्त हो जाती है।',
                'यह जानबूझकर वाष्पीकरण बढ़ाती है।',
              ],
              kn: [
                'ಇದು ನೇರವಾಗಿ ಸಸ್ಯಗಳ ಬೇರುಗಳಿಗೆ ಹನಿ ಹನಿಯಾಗಿ ನೀರನ್ನು (~90% ದಕ್ಷತೆ) ನೀಡುತ್ತದೆ.',
                'ಇದು ನೀರನ್ನು ಆವಿಯಾಗಿಸುತ್ತದೆ.',
                'ಸಸ್ಯಗಳಿಗೆ ನೀರೇ ಬೇಕಾಗದಂತೆ ಮಾಡುತ್ತದೆ.',
                'ಇದು ನೀರಿನ ವ್ಯರ್ಥವನ್ನು ದ್ವಿಗುಣಗೊಳಿಸುತ್ತದೆ.',
              ],
            },
            correctIndex: 0,
            hint: {
              en: 'Compare surface runoff (flood) vs direct root delivery (drip).',
              hi: 'सतही बहाव की तुलना सीधे जड़ों तक बूँद-बूँद सिंचाई से करें।',
              kn: 'ಬೇರುಗಳಿಗೆ ನೇರ ಹನಿ ನೀರಾವರಿಯನ್ನು ಹೋಲಿಸಿ.',
            },
            explanation: {
              en: 'Drip irrigation slashes seepage and evaporation losses, delivering up to 90% of water directly to roots.',
              hi: 'ड्रिप सिंचाई रिसाव और वाष्पीकरण को रोककर लगभग 90% जल सीधे जड़ों तक पहुँचाती है।',
              kn: 'ಹನಿ ನೀರಾವರಿಯು ಸೋರಿಕೆ ತಡೆದು 90% ನೀರನ್ನು ನೇರವಾಗಿ ಬೇರುಗಳಿಗೆ ತಲುಪಿಸುತ್ತದೆ.',
            },
          },
          {
            id: 'q_df_build',
            difficulty: 'builder',
            format: 'numeric',
            concept: 'drip_savings_math',
            prompt: {
              en: 'Ramu’s 1-acre field uses 2,800 kL under Flood irrigation (45% efficiency). Switching to Drip (90% efficiency) halves water demand. How many kL are needed with Drip?',
              hi: '1 एकड़ खेत में बहाव सिंचाई (45%) से 2,800 kL पानी लगता है। ड्रिप (90% दक्षता) से पानी की ज़रूरत आधी रह जाती है। ड्रिप से कितने kL पानी लगेगा?',
              kn: '1 ಎಕರೆ ಜಮೀನಿಗೆ ಕಾಲುವೆ ನೀರಾವರಿಯಲ್ಲಿ (45%) 2,800 kL ನೀರು ಬೇಕಾಗುತ್ತದೆ. ಹನಿ ನೀರಾವರಿಗೆ (90%) ಬದಲಾಯಿಸಿದರೆ ಎಷ್ಟು kL ನೀರು ಬೇಕು?',
            },
            numericAnswer: 1400,
            tolerance: 10,
            unit: 'kL',
            hint: {
              en: 'Efficiency doubled from 45% to 90%, so divide 2,800 kL by 2.',
              hi: 'दक्षता दोगुनी हुई है, इसलिए 2,800 को 2 से भाग दें।',
              kn: 'ದಕ್ಷತೆ ದ್ವಿಗುಣಗೊಂಡಿರುವುದರಿಂದ 2,800 ಅನ್ನು 2 ರಿಂದ ಭಾಗಿಸಿ.',
            },
            explanation: {
              en: '2,800 ÷ 2 = 1,400 kL! Drip saves 1,400 kL (1.4 million litres) in a single crop season.',
              hi: '2,800 ÷ 2 = 1,400 kL! एक मौसम में 1,400 kL पानी बचता है।',
              kn: '2,800 ÷ 2 = 1,400 kL! ಒಂದೇ ಋತುವಿನಲ್ಲಿ 1,400 kL ನೀರು ಉಳಿಯುತ್ತದೆ.',
            },
          },
          {
            id: 'q_df_strat',
            difficulty: 'strategist',
            format: 'mcq',
            concept: 'crop_plus_drip_strategy',
            prompt: {
              en: 'If groundwater recharge drops further in late summer, which dual strategy secures both water balance AND yield?',
              hi: 'गर्मियों में भूजल और घटने पर कौन-सी दोहरी रणनीति जल और फसल दोनों को सुरक्षित रखेगी?',
              kn: 'ಬೇಸಿಗೆಯಲ್ಲಿ ಅಂತರ್ಜಲ ಇನ್ನಷ್ಟು ಕುಸಿದರೆ, ನೀರು ಮತ್ತು ಇಳುವರಿ ಎರಡನ್ನೂ ರಕ್ಷಿಸುವ ತಂತ್ರ ಯಾವುದು?',
            },
            options: {
              en: [
                'Repair leaks + install drip laterals + allocate water-efficient millets (Ragi/Pulses).',
                'Expand flood-irrigated paddy acreage by 50%.',
                'Remove bund trees so soil warms up.',
                'Pump continuously at noon regardless of evaporation.',
              ],
              hi: [
                'रिसाव बंद करें + ड्रिप सिंचाई लगाएँ + रागी/दाल जैसी कम पानी वाली फसल उगाएँ।',
                'धान का क्षेत्रफल 50% और बढ़ा दें।',
                'खेत के किनारे के पेड़ काट दें।',
                'दोपहर में बिना रुके खुला पानी चलाते रहें।',
              ],
              kn: [
                'ಸೋರಿಕೆ ತಡೆ + ಹನಿ ನೀರಾವರಿ + ಕಡಿಮೆ ನೀರಿನ ರಾಗಿ/ಬೇಳೆ ಬೆಳೆ ಸಂಯೋಜನೆ.',
                'ಭತ್ತದ ವಿಸ್ತೀರ್ಣವನ್ನು 50% ಹೆಚ್ಚಿಸುವುದು.',
                'ಮರಗಳನ್ನು ಕಡಿಯುವುದು.',
                'ಮಧ್ಯಾಹ್ನದ ಬಿಸಿಲಿನಲ್ಲಿ ನೀರು ಹರಿಸುವುದು.',
              ],
            },
            correctIndex: 0,
            hint: {
              en: 'Combine supply efficiency (drip) with lower crop water depth (millets).',
              hi: 'ड्रिप दक्षता को कम जल वाली फसल (रागी/दाल) से जोड़ें।',
              kn: 'ಹನಿ ನೀರಾವರಿ ಜೊತೆ ಕಡಿಮೆ ನೀರಿನ ಬೆಳೆಗಳನ್ನು ಸೇರಿಸಿ.',
            },
            explanation: {
              en: 'Drip (90% eff.) + drought-tolerant millets minimizes total crop ET demand while protecting aquifer levels.',
              hi: 'ड्रिप सिंचाई और सूखा-सहिष्णु बाजरा/रागी भूजल स्तर को सुरक्षित रखते हैं।',
              kn: 'ಹನಿ ನೀರಾವರಿ ಮತ್ತು ರಾಗಿ ಬೆಳೆ ಅಂತರ್ಜಲವನ್ನು ಕಾಪಾಡುತ್ತವೆ.',
            },
          },
        ],
        decisions: [
          {
            id: 'dec_df_drip_repair',
            label: {
              en: 'Seal Leaking Bunds & Install Drip Irrigation',
              hi: 'नालियों का रिसाव रोकें व ड्रिप सिंचाई लगाएँ',
              kn: 'ಸೋರಿಕೆ ತಡೆದು ಹನಿ ನೀರಾವರಿ ಅಳವಡಿಸಿ',
            },
            scientificReasoning: {
              en: 'Delivers water straight to root zones at ~90% efficiency and stops seepage loss.',
              hi: 'सीधे जड़ों को ~90% दक्षता से पानी देता है।',
              kn: '~90% ದಕ್ಷತೆಯೊಂದಿಗೆ ನೇರವಾಗಿ ಬೇರುಗಳಿಗೆ ನೀರು ತಲುಪಿಸುತ್ತದೆ.',
            },
            outcomeType: 'resolved_optimal',
            outcomeFeedback: {
              en: 'Optimal Solution! Farm soil moisture recovered rapidly while well water draw dropped by 50%.',
              hi: 'सर्वोत्तम समाधान! मिट्टी की नमी लौट आई और कुएँ से 50% कम पानी खर्च हुआ।',
              kn: 'ಉತ್ತಮ ಪರಿಹಾರ! ಬೆಳೆಗಳಿಗೆ ನೀರು ತಲುಪಿ ಬಾವಿಯ ನೀರಿನ ಬಳಕೆ 50% ಉಳಿತಾಯವಾಯಿತು.',
            },
            simulationActionHint: 'drip',
            xpBonus: 40,
          },
          {
            id: 'dec_df_ragi_shift',
            label: {
              en: 'Switch High-Water Crop to Ragi & Mulch Soil',
              hi: 'कम पानी वाली रागी फसल चुनें व मल्चिंग करें',
              kn: 'ರಾಗಿ ಬೆಳೆಗೆ ಬದಲಿಸಿ ಮತ್ತು ಮಲ್ಚಿಂಗ್ ಮಾಡಿ',
            },
            scientificReasoning: {
              en: 'Reduces seasonal crop depth (~950 mm -> 350 mm) and shields topsoil from evaporation.',
              hi: 'मौसमी जल आवश्यकता को घटाता है और वाष्पीकरण रोकता है।',
              kn: 'ನೀರಿನ ಅಗತ್ಯವನ್ನು ಕಡಿಮೆ ಮಾಡಿ ಆವಿಯಾಗುವುದನ್ನು ತಡೆಯುತ್ತದೆ.',
            },
            outcomeType: 'resolved_optimal',
            outcomeFeedback: {
              en: 'Smart Resilience! Crops thrive on lower water availability and moisture holds steady.',
              hi: 'बेहतरीन निर्णय! कम पानी में भी फसल स्वस्थ बढ़ रही है।',
              kn: 'ಜಾಣ ನಿರ್ಧಾರ! ಕಡಿಮೆ ನೀರಿನಲ್ಲಿಯೂ ಬೆಳೆಗಳು ಸಮೃದ್ಧವಾಗಿ ಬೆಳೆಯುತ್ತಿವೆ.',
            },
            simulationActionHint: 'ragi',
            xpBonus: 35,
          },
          {
            id: 'dec_df_pond_only',
            label: {
              en: 'Pump Extra Tank Water Without Fixing Channels',
              hi: 'बिना रिसाव ठीक किए टंकी से और पानी पंप करें',
              kn: 'ಸೋರಿಕೆ ಸರಿಪಡಿಸದೆ ಹೆಚ್ಚುವರಿ ನೀರು ಪಂಪ್ ಮಾಡಿ',
            },
            scientificReasoning: {
              en: 'Temporary relief only — leaking bunds will continue wasting half the pumped water.',
              hi: 'केवल अस्थायी राहत — टूटी नालियाँ फिर से पानी बर्बाद करेंगी।',
              kn: 'ತಾತ್ಕಾಲಿಕ ಪರಿಹಾರ ಮಾತ್ರ — ಸೋರಿಕೆಯಿಂದ ನೀರು ಮತ್ತೆ ವ್ಯರ್ಥವಾಗುತ್ತದೆ.',
            },
            outcomeType: 'partial_improvement',
            outcomeFeedback: {
              en: 'Partial relief: crops perked up temporarily, but Engineer Vikram warns water reserves will drop again until leaks or drip are addressed.',
              hi: 'आंशिक सुधार: फसल को थोड़ी राहत मिली, पर रिसाव ठीक करने के लिए अगला कदम आवश्यक है।',
              kn: 'ತಾತ್ಕಾಲಿಕ ಸುಧಾರಣೆ: ಸೋರಿಕೆ ಸರಿಪಡಿಸದಿದ್ದರೆ ನೀರು ಮತ್ತೆ ಕಡಿಮೆಯಾಗುತ್ತದೆ.',
            },
            xpBonus: 15,
          },
        ],
        followupStoryIds: ['story_soil_chemistry_mystery', 'story_pond_ecosystem'],
        baseXp: 90,
      },
      {
        variantId: 'disappearing_well_storage',
        title: {
          en: 'The Disappearing Well Reserve',
          hi: 'कुएँ के घटते जल भंडार की पहेली',
          kn: 'ಬತ್ತುತ್ತಿರುವ ಬಾವಿಯ ನೀರಿನ ರಹಸ್ಯ',
        },
        subtitle: {
          en: 'Officer Dev asks why the village well empties rapidly before summer ends.',
          hi: 'गर्मी समाप्त होने से पहले ही कुआँ तेज़ी से खाली क्यों हो रहा है?',
          kn: 'ಬೇಸಿಗೆ ಮುಗಿಯುವ ಮುನ್ನವೇ ಬಾವಿ ಏಕೆ ಖಾಲಿಯಾಗುತ್ತಿದೆ?',
        },
        problemStatement: {
          en: 'Inspect groundwater recharge near the Pond and Rainwater paths, then calculate tank volume in Well/Tank Labs to capture runoff.',
          hi: 'तालाब और वर्षा जल मार्गों की जाँच करें और टंकी प्रयोगशाला में जल संग्रहण आयतन समझें।',
          kn: 'ಕೆರೆ ಮತ್ತು ಮಳೆನೀರು ಮಾರ್ಗಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಟ್ಯಾಂಕ್/ಬಾವಿ ಲ್ಯಾಬ್‌ನಲ್ಲಿ ಸಂಗ್ರಹಣೆ ಲೆಕ್ಕ ಹಾಕಿ.',
        },
        npcId: 'npc_forest_officer_dev',
        npcName: { en: 'Officer Dev', hi: 'वन अधिकारी देव', kn: 'ಅರಣ್ಯಾಧಿಕಾರಿ ದೇವ್' },
        npcIntroDialogue: {
          en: 'Our community well drops faster every May because rainwater runs away down hard roads instead of soaking into the ground! Will you investigate?',
          hi: 'बारिश का पानी ज़मीन में समाने के बजाय सड़कों से बह जाता है, इसलिए कुआँ सूख रहा है! क्या आप जाँच करेंगे?',
          kn: 'ಮಳೆನೀರು ಭೂಮಿಯಲ್ಲಿ ಇಂಗದೆ ಹರಿದುಹೋಗುತ್ತಿರುವುದರಿಂದ ಬಾವಿ ಬತ್ತುತ್ತಿದೆ! ಪರಿಶೀಲಿಸುವಿರಾ?',
        },
        npcCompletionDialogue: {
          en: 'Wonderful! Rooftop harvesting and recharge pits turn heavy showers straight into summer well water.',
          hi: 'शानदार! वर्षा जल संचयन से गर्मियों के लिए कुएँ का जल स्तर सुरक्षित हो गया।',
          kn: 'ಅದ್ಭುತ! ಮಳೆನೀರು ಕೊಯ್ಲು ಬಾವಿಯ ಅಂತರ್ಜಲವನ್ನು ಹೆಚ್ಚಿಸಿದೆ.',
        },
        mitraIntro: {
          en: 'Walk to the Pond Bank and Overhead Tank to gather runoff clues, then test hydrostatic pressure in Well/Tank Lab!',
          hi: 'तालाब किनारे और पानी टंकी पर सुराग खोजें, फिर लैब में प्रयोग करें!',
          kn: 'ಕೆರೆ ದಡ ಮತ್ತು ನೀರಿನ ಟ್ಯಾಂಕ್ ಬಳಿ ಸುಳಿವುಗಳನ್ನು ಹುಡುಕಿ!',
        },
        requiredLocations: ['pond', 'well'],
        minCluesRequired: 2,
        cluePool: [
          {
            id: 'clue_dw_runoff',
            locationId: 'pond',
            locationName: 'Eastern Village Pond',
            tileX: 46.5,
            tileY: 16.0,
            icon: '🌊',
            title: { en: 'Observe Pond Inflow Channel', hi: 'तालाब का जल प्रवाह देखें', kn: 'ಕೆರೆಯ ಒಳಹರಿವು ನೋಡಿ' },
            observationText: {
              en: 'Silt blocks the inlet ditch, causing clean storm water to bypass recharge basins.',
              hi: 'गाद जमने से बारिश का पानी तालाब और कुएँ तक नहीं पहुँच पा रहा।',
              kn: 'ಹೂಳು ತುಂಬಿದ್ದರಿಂದ ಮಳೆನೀರು ಕೆರೆಗೆ ಸರಿಯಾಗಿ ಹರಿಯುತ್ತಿಲ್ಲ.',
            },
            evidenceLabel: {
              en: 'Clue: Uncaptured surface runoff prevents natural groundwater recharge.',
              hi: 'सुराग: वर्षा जल संचयन न होने से भूजल रिचार्ज रुक गया है।',
              kn: 'ಸುಳಿವು: ಮಳೆನೀರು ಸಂಗ್ರಹಿಸದಿರುವುದು ಅಂತರ್ಜಲ ಕುಸಿತಕ್ಕೆ ಕಾರಣವಾಗಿದೆ.',
            },
          },
          {
            id: 'clue_dw_roof',
            locationId: 'house',
            locationName: 'Village House Roof Drain',
            tileX: 8.5,
            tileY: 9.0,
            icon: '🏠',
            title: { en: 'Inspect Rooftop Gutter', hi: 'छत की नाली जाँचें', kn: 'ಮೇಲ್ಛಾವಣಿ ಪೈಪ್ ಪರಿಶೀಲಿಸಿ' },
            observationText: {
              en: 'Rainwater from the 100 m² house roof currently spills onto the dirt lane instead of a recharge tank.',
              hi: '100 m² छत का बारिश का पानी रिचार्ज टंकी के बजाय सड़क पर बह रहा है।',
              kn: '100 m² ಮೇಲ್ಛಾವಣಿಯ ಮಳೆನೀರು ಟ್ಯಾಂಕ್ ಬದಲಿಗೆ ರಸ್ತೆಗೆ ಹರಿಯುತ್ತಿದೆ.',
            },
            evidenceLabel: {
              en: 'Clue: Every 1 mm rain on 1 m² roof yields 1 litre harvestable water.',
              hi: 'सुराग: 1 m² छत पर 1 मिमी बारिश से 1 लीटर स्वच्छ जल मिलता है।',
              kn: 'ಸುಳಿವು: 1 m² ಛಾವಣಿಯಲ್ಲಿ 1 ಮಿಮೀ ಮಳೆಗೆ 1 ಲೀಟರ್ ನೀರು ಸಂಗ್ರಹಿಸಬಹುದು.',
            },
          },
        ],
        targetLabKind: 'core_lab',
        targetLabId: 'well',
        targetLabLabel: { en: 'Community Well Lab', hi: 'सामुदायिक कुआँ लैब', kn: 'ಸಮುದಾಯ ಬಾವಿ ಲ್ಯಾಬ್' },
        ncertCurriculumId: 'NCERT_GEO10_CH03_WATER',
        questionVariants: [
          {
            id: 'q_dw_vol',
            difficulty: 'explorer',
            format: 'numeric',
            concept: 'rainwater_harvest_volume',
            prompt: {
              en: 'Using 1 mm of rain on 1 m² = 1 Litre, how many litres of rainwater fall on a 100 m² village roof during a 20 mm shower?',
              hi: '1 m² पर 1 मिमी बारिश = 1 लीटर। 100 m² छत पर 20 मिमी बारिश में कितने लीटर पानी एकत्र होगा?',
              kn: '1 m² ಮೇಲೆ 1 ಮಿಮೀ ಮಳೆ = 1 ಲೀಟರ್. 100 m² ಛಾವಣಿಯ ಮೇಲೆ 20 ಮಿಮೀ ಮಳೆಗೆ ಎಷ್ಟು ಲೀಟರ್ ನೀರು ಸಿಗುತ್ತದೆ?',
            },
            numericAnswer: 2000,
            tolerance: 10,
            unit: 'L',
            hint: {
              en: 'Multiply roof area (100 m²) × rainfall depth (20 mm).',
              hi: 'छत का क्षेत्रफल (100) × वर्षा की गहराई (20) गुणा करें।',
              kn: '100 × 20 ಗುಣಿಸಿ.',
            },
            explanation: {
              en: '100 m² × 20 mm = 2,000 Litres! Rooftop harvesting turns village homes into mini water reservoirs.',
              hi: '100 × 20 = 2,000 लीटर स्वच्छ जल सीधे छत से मिल सकता है!',
              kn: '100 × 20 = 2,000 ಲೀಟರ್ ಶುದ್ಧ ನೀರನ್ನು ಸಂಗ್ರಹಿಸಬಹುದು!',
            },
          },
        ],
        decisions: [
          {
            id: 'dec_dw_rwh',
            label: {
              en: 'Build Rooftop Rainwater Harvesting & Desilt Pond Recharge Pit',
              hi: 'छत वर्षा जल संचयन व कुआँ रिचार्ज गड्ढा बनाएँ',
              kn: 'ಮೇಲ್ಛಾವಣಿ ಮಳೆನೀರು ಕೊಯ್ಲು ಮತ್ತು ರೀಚಾರ್ಜ್ ಗುಂಡಿ ನಿರ್ಮಿಸಿ',
            },
            scientificReasoning: {
              en: 'Filters clean roof runoff straight into the aquifer around the community well.',
              hi: 'छत का पानी छानकर सीधे कुएँ के भूजल को रिचार्ज करता है।',
              kn: 'ಶುದ್ಧ ಮಳೆನೀರನ್ನು ಫಿಲ್ಟರ್ ಮಾಡಿ ಅಂತರ್ಜಲಕ್ಕೆ ಸೇರಿಸುತ್ತದೆ.',
            },
            outcomeType: 'resolved_optimal',
            outcomeFeedback: {
              en: 'Groundwater Restored! Well reserve capacity rises steadily every rainy week.',
              hi: 'भूजल पुनः सुरक्षित! हर बारिश के साथ कुएँ का स्तर ऊपर आता है।',
              kn: 'ಅಂತರ್ಜಲ ಮರುಪೂರಣ ಯಶಸ್ವಿ! ಬಾವಿಯ ನೀರಿನ ಮಟ್ಟ ಹೆಚ್ಚಿದೆ.',
            },
            simulationActionHint: 'rainwater',
            xpBonus: 40,
          },
        ],
        followupStoryIds: ['story_drying_farm'],
        baseXp: 85,
      },
    ],
  },

  // =========================================================================
  // FAMILY 2: AGRICULTURAL MYSTERIES
  // =========================================================================
  {
    id: 'story_soil_chemistry_mystery',
    family: 'agricultural_mysteries',
    recommendedRoles: ['farmer', 'scientist'],
    minGrade: 6,
    concepts: ['soil_ph_neutralization', 'nitrogen_fixation'],
    variations: [
      {
        variantId: 'unhealthy_acidic_soil',
        title: {
          en: 'The Unhealthy Soil Mystery',
          hi: 'अस्वस्थ मिट्टी का रहस्य',
          kn: 'ಅನಾರೋಗ್ಯಕರ ಮಣ್ಣಿನ ರಹಸ್ಯ',
        },
        subtitle: {
          en: 'Scientist Asha found yellowed seedlings despite plenty of water!',
          hi: 'पर्याप्त पानी होने के बाद भी पौधे पीले क्यों पड़ रहे हैं?',
          kn: 'ಸಾಕಷ್ಟು ನೀರಿದ್ದರೂ ಸಸಿಗಳು ಏಕೆ ಹಳದಿಯಾಗುತ್ತಿವೆ?',
        },
        problemStatement: {
          en: 'Check soil pH at the Southern Farm Bed and Soil Chemistry Lab to diagnose acidity and restore balanced nutrients.',
          hi: 'खेत की मिट्टी का नमूना लें और मृदा रसायन लैब में pH परीक्षण करें।',
          kn: 'ಮಣ್ಣಿನ ಮಾದರಿ ಸಂಗ್ರಹಿಸಿ ಮಣ್ಣಿನ ರಸಾಯನಶಾಸ್ತ್ರ ಲ್ಯಾಬ್‌ನಲ್ಲಿ pH ಪರೀಕ್ಷಿಸಿ.',
        },
        npcId: 'npc_scientist_asha',
        npcName: { en: 'Scientist Asha', hi: 'वैज्ञानिक आशा', kn: 'ವಿಜ್ಞಾನಿ ಆಶಾ' },
        npcIntroDialogue: {
          en: 'Something strange is hurting crop roots near the southern soil bed! Can you gather soil samples and run our turmeric/pH test?',
          hi: 'दक्षिणी खेत की मिट्टी में कुछ गड़बड़ है! क्या आप मिट्टी का नमूना लेकर pH जाँचने में मदद करेंगे?',
          kn: 'ದಕ್ಷಿಣದ ಹೊಲದ ಮಣ್ಣಿನಲ್ಲಿ ಏನೋ ಸಮಸ್ಯೆ ಇದೆ! ಮಣ್ಣಿನ pH ಪರೀಕ್ಷಿಸಲು ಸಹಾಯ ಮಾಡುವಿರಾ?',
        },
        npcCompletionDialogue: {
          en: 'Brilliant chemistry work! Neutralising acidic soil with slaked lime and adding compost brought earthworms and nutrients back.',
          hi: 'शानदार रसायन विज्ञान! चूने और जैविक खाद से मिट्टी का संतुलन वापस आ गया।',
          kn: 'ಅದ್ಭುತ ರಸಾಯನಶಾಸ್ತ್ರ! ಸುಣ್ಣ ಮತ್ತು ಸಾವಯವ ಗೊಬ್ಬರ ಮಣ್ಣಿನ ಫಲವತ್ತತೆಯನ್ನು ಮರಳಿಸಿದೆ.',
        },
        mitraIntro: {
          en: 'Inspect the Soil Lab plot and Farm soil sample, then test natural pH neutralization!',
          hi: 'मिट्टी का नमूना जाँचें और मृदा रसायन लैब में pH संतुलन देखें!',
          kn: 'ಮಣ್ಣಿನ ಮಾದರಿಯನ್ನು ಪರೀಕ್ಷಿಸಿ ಮತ್ತು ಮಣ್ಣಿನ ಲ್ಯಾಬ್‌ನಲ್ಲಿ ತಟಸ್ಥೀಕರಣ ಪ್ರಯೋಗ ಮಾಡಿ!',
        },
        requiredLocations: ['soil', 'farm'],
        minCluesRequired: 2,
        cluePool: [
          {
            id: 'clue_soil_turmeric',
            locationId: 'soil',
            locationName: 'Soil Lab Test Strip',
            tileX: 35.8,
            tileY: 28.8,
            icon: '🧪',
            title: { en: 'Test Soil Sample pH', hi: 'मिट्टी का pH परीक्षण करें', kn: 'ಮಣ್ಣಿನ pH ಪರೀಕ್ಷಿಸಿ' },
            observationText: {
              en: 'Red litmus stays red and pH paper reads 4.9 (strongly acidic) — blocking phosphorus absorption.',
              hi: 'मिट्टी का pH मान 4.9 (अत्यधिक अम्लीय) है, जिससे जड़ें पोषक तत्व नहीं सोख पा रहीं।',
              kn: 'ಮಣ್ಣಿನ pH 4.9 (ಹೆಚ್ಚು ಆಮ್ಲೀಯ) ಆಗಿದ್ದು, ಸಸ್ಯಗಳು ಪೋಷಕಾಂಶಗಳನ್ನು ಹೀರಿಕೊಳ್ಳಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ.',
            },
            evidenceLabel: {
              en: 'Clue: Soil pH 4.9 is too acidic for healthy nutrient uptake.',
              hi: 'सुराग: मिट्टी का pH 4.9 है जो फसलों के लिए अत्यधिक अम्लीय है।',
              kn: 'ಸುಳಿವು: ಮಣ್ಣು pH 4.9 ರಷ್ಟು ಆಮ್ಲೀಯವಾಗಿದ್ದು ಬೆಳೆಗಳಿಗೆ ಹಾನಿಕಾರಕವಾಗಿದೆ.',
            },
          },
          {
            id: 'clue_soil_roots',
            locationId: 'farm',
            locationName: 'Yellowed Crop Plot',
            tileX: 39.2,
            tileY: 7.8,
            icon: '🌱',
            title: { en: 'Inspect Root Nodules', hi: 'पौधों की जड़ों की जाँच करें', kn: 'ಬೇರುಗಳ ಗಂಟುಗಳನ್ನು ಪರಿಶೀಲಿಸಿ' },
            observationText: {
              en: 'Continuous single-crop grain depleted nitrogen; very few organic compost earthworms remain.',
              hi: 'लगातार एक ही फसल उगाने से मिट्टी में नाइट्रोजन और ह्यूमस की भारी कमी हो गई है।',
              kn: 'ಒಂದೇ ಬೆಳೆಯನ್ನು ನಿರಂತರವಾಗಿ ಬೆಳೆದಿದ್ದರಿಂದ ಮಣ್ಣಿನಲ್ಲಿ ಸಾರಜನಕ ಕೊರತೆಯಾಗಿದೆ.',
            },
            evidenceLabel: {
              en: 'Clue: Acidic pH + nitrogen depletion require base neutralisation & legume rotation.',
              hi: 'सुराग: अम्लता सुधारने और नाइट्रोजन बढ़ाने के लिए क्षारीय चूना व दाल फसलें आवश्यक हैं।',
              kn: 'ಸುಳಿವು: ಸುಣ್ಣ ಮತ್ತು ದ್ವಿದಳ ಧಾನ್ಯಗಳ ಬೆಳೆ ಪರಿವರ್ತನೆ ಅಗತ್ಯವಿದೆ.',
            },
          },
        ],
        targetLabKind: 'core_lab',
        targetLabId: 'soil',
        targetLabLabel: { en: 'Soil Chemistry Lab', hi: 'मृदा रसायन लैब', kn: 'ಮಣ್ಣಿನ ರಸಾಯನಶಾಸ್ತ್ರ ಲ್ಯಾಬ್' },
        ncertCurriculumId: 'NCERT_SCI7_CH02_ACIDS_BASES',
        questionVariants: [
          {
            id: 'q_soil_neut',
            difficulty: 'explorer',
            format: 'fill_blank',
            concept: 'soil_ph_neutralization',
            prompt: {
              en: 'When acidic soil reacts with basic agricultural lime (CaCO₃ / Ca(OH)₂) to bring pH near 7, this reaction is called ________.',
              hi: 'जब अम्लीय मिट्टी क्षारीय चूने से क्रिया करके pH को 7 के पास लाती है, तो इस अभिक्रिया को ________ कहते हैं।',
              kn: 'ಆಮ್ಲೀಯ ಮಣ್ಣು ಕ್ಷಾರೀಯ ಸುಣ್ಣದೊಂದಿಗೆ ವರ್ತಿಸಿ pH ಅನ್ನು 7ಕ್ಕೆ ತರುವ ಪ್ರಕ್ರಿಯೆಯನ್ನು ________ ಎನ್ನುತ್ತಾರೆ.',
            },
            blankAnswers: ['neutralisation', 'neutralization', 'उदासीनीकरण', 'ತಟಸ್ಥೀಕರಣ'],
            hint: {
              en: 'Starts with "neutral..." — acid + base -> salt + water.',
              hi: 'अम्ल + क्षार मिलकर उदासीन हो जाते हैं।',
              kn: 'ಆಮ್ಲ + ಪ್ರತ್ಯಾಮ್ಲ ಸೇರಿ ತಟಸ್ಥವಾಗುವುದು.',
            },
            explanation: {
              en: 'Neutralisation! Adding controlled agricultural lime raises acidic soil back to fertile pH ~6.5–7.0 (NCERT Class 7 & 10).',
              hi: 'उदासीनीकरण अभिक्रिया से अम्लीय मिट्टी पुनः उपजाऊ pH 6.5–7.0 पर लौट आती है।',
              kn: 'ತಟಸ್ಥೀಕರಣ ಕ್ರಿಯೆಯಿಂದ ಮಣ್ಣಿನ pH 6.5-7.0 ರ ಫಲವತ್ತಾದ ಮಟ್ಟಕ್ಕೆ ಮರಳುತ್ತದೆ.',
            },
          },
        ],
        decisions: [
          {
            id: 'dec_soil_lime_pulses',
            label: {
              en: 'Neutralise with Agricultural Lime + Rotate Nitrogen-Fixing Pulses',
              hi: 'चूने से pH सुधारें व नाइट्रोजन वाली दालें उगाएँ',
              kn: 'ಸುಣ್ಣದಿಂದ ತಟಸ್ಥಗೊಳಿಸಿ ದ್ವಿದಳ ಧಾನ್ಯ ಬೆಳೆಸಿ',
            },
            scientificReasoning: {
              en: 'Lime neutralises H⁺ acidity while Rhizobium bacteria in pulse root nodules naturally replenish nitrogen.',
              hi: 'चूना अम्लता घटाता है और दलहन की जड़ों के राइज़ोबियम जीवाणु प्राकृतिक नाइट्रोजन स्थिर करते हैं।',
              kn: 'ಸುಣ್ಣ ಆಮ್ಲೀಯತೆಯನ್ನು ತಟಸ್ಥಗೊಳಿಸುತ್ತದೆ ಮತ್ತು ರೈಜೋಬಿಯಂ ಬ್ಯಾಕ್ಟೀರಿಯಾ ಸಾರಜನಕ ಒದಗಿಸುತ್ತದೆ.',
            },
            outcomeType: 'resolved_optimal',
            outcomeFeedback: {
              en: 'Soil Restored! pH stabilised at 6.8 and beneficial microbes flourish again.',
              hi: 'मिट्टी पुनर्जीवित! pH 6.8 पर स्थिर हुआ और फसल फिर से हरी-भरी हो गई।',
              kn: 'ಮಣ್ಣಿನ ಫಲವತ್ತತೆ ಮರಳಿದೆ! pH 6.8 ಕ್ಕೆ ಸ್ಥಿರವಾಗಿದೆ.',
            },
            simulationActionHint: 'diversify',
            xpBonus: 40,
          },
        ],
        followupStoryIds: ['story_pond_ecosystem'],
        baseXp: 90,
      },
    ],
  },

  // =========================================================================
  // FAMILY 3: VILLAGE ENGINEERING
  // =========================================================================
  {
    id: 'story_engineering_pressure',
    family: 'village_engineering',
    recommendedRoles: ['engineer', 'explorer'],
    minGrade: 6,
    concepts: ['hydrostatic_pressure', 'triangular_trusses', 'drainage_slope'],
    variations: [
      {
        variantId: 'flooded_road_tank_head',
        title: {
          en: 'The Flooded Lane & Water Tower Dilemma',
          hi: 'जलमग्न सड़क और जल टंकी इंजीनियरिंग',
          kn: 'ಜಲಾವೃತ ರಸ್ತೆ ಮತ್ತು ನೀರಿನ ಟ್ಯಾಂಕ್ ಸಮಸ್ಯೆ',
        },
        subtitle: {
          en: 'Water stagnates on the southern lane while hilltop taps barely trickle!',
          hi: 'दक्षिणी सड़क पर पानी भरा है पर ऊँचाई वाले नलों में दबाव कम क्यों है?',
          kn: 'ತಗ್ಗಿನ ರಸ್ತೆಯಲ್ಲಿ ನೀರು ನಿಂತಿದೆ, ಆದರೆ ಎತ್ತರದ ನಲ್ಲಿಗಳಲ್ಲಿ ಒತ್ತಡ ಕಡಿಮೆ ಏಕೆ?',
        },
        problemStatement: {
          en: 'Inspect the Overhead Water Tank height and Engineering Workshop bridge trusses, then test fluid pressure in TankDemo.',
          hi: 'ओवरहेड टंकी की ऊँचाई और इंजीनियरिंग कार्यशाला की जाँच करें।',
          kn: 'ಓವರ್‌ಹೆಡ್ ಟ್ಯಾಂಕ್ ಎತ್ತರ ಮತ್ತು ಎಂಜಿನಿಯರಿಂಗ್ ಕಾರ್ಯಾಗಾರವನ್ನು ಪರಿಶೀಲಿಸಿ.',
        },
        npcId: 'npc_engineer_vikram',
        npcName: { en: 'Engineer Vikram', hi: 'इंजीनियर विक्रम', kn: 'ಎಂಜಿನಿಯರ್ ವಿಕ್ರಮ್' },
        npcIntroDialogue: {
          en: 'Look at that waterlogged lane down south, and notice weak tap flow near the ridge! Let’s inspect the Overhead Tank & Workshop together.',
          hi: 'निचली सड़क पर पानी भरा है और ऊपरी हिस्से में नल की धार कमज़ोर है! आइए टंकी व कार्यशाला देखें।',
          kn: 'ದಕ್ಷಿಣದ ರಸ್ತೆಯಲ್ಲಿ ನೀರು ನಿಂತಿದೆ ಮತ್ತು ಎತ್ತರದಲ್ಲಿ ನಲ್ಲಿ ಹರಿವು ಕಡಿಮೆಯಾಗಿದೆ! ಟ್ಯಾಂಕ್ ಪರಿಶೀಲಿಸೋಣ ಬನ್ನಿ.',
        },
        npcCompletionDialogue: {
          en: 'Solid engineering! Higher tank head doubled pressure at taps, and sloped drainage kept the road bone-dry.',
          hi: 'बेहतरीन इंजीनियरिंग! ऊँची टंकी ने जल दाब बढ़ाया और ढलान वाली नाली ने सड़क को सूखा रखा।',
          kn: 'ಅದ್ಭುತ ಎಂಜಿನಿಯರಿಂಗ್! ಎತ್ತರದ ಟ್ಯಾಂಕ್ ಒತ್ತಡ ಹೆಚ್ಚಿಸಿತು ಮತ್ತು ಕಾಲುವೆ ರಸ್ತೆಯನ್ನು ಒಣಗಿಸಿತು.',
        },
        mitraIntro: {
          en: 'Gather structural & elevation clues from the Tank and Engineering Workshop, then run Hydrostatic Pressure simulations!',
          hi: 'पानी टंकी और इंजीनियरिंग कार्यशाला की जाँच करके दाब सूत्र (P = ρgh) समझें!',
          kn: 'ಟ್ಯಾಂಕ್ ಮತ್ತು ಎಂಜಿನಿಯರಿಂಗ್ ಕಾರ್ಯಾಗಾರದಲ್ಲಿ ಒತ್ತಡ (P = ρgh) ಪರೀಕ್ಷಿಸಿ!',
        },
        requiredLocations: ['tank', 'engineering_workshop'],
        minCluesRequired: 2,
        cluePool: [
          {
            id: 'clue_eng_tank',
            locationId: 'tank',
            locationName: 'Overhead Tank Stilt Base',
            tileX: 7.2,
            tileY: 29.2,
            icon: '🗼',
            title: { en: 'Measure Tower Elevation (h)', hi: 'टंकी की ऊँचाई (h) मापें', kn: 'ಟ್ಯಾಂಕ್ ಎತ್ತರ (h) ಅಳೆಯಿರಿ' },
            observationText: {
              en: 'Old tank stands only 4 m above ground — insufficient hydrostatic pressure P = ρgh for distant homes.',
              hi: 'पुरानी टंकी केवल 4 मीटर ऊँची है, जिससे दूर के घरों तक पर्याप्त दाब नहीं पहुँचता।',
              kn: 'ಹಳೆಯ ಟ್ಯಾಂಕ್ ಕೇವಲ 4 ಮೀ ಎತ್ತರವಿದೆ — ದೂರದ ಮನೆಗಳಿಗೆ ಒತ್ತಡ ಸಾಲುತ್ತಿಲ್ಲ.',
            },
            evidenceLabel: {
              en: 'Clue: Increasing vertical head (h) boosts gravity tap pressure proportionally.',
              hi: 'सुराग: ऊँचाई (h) बढ़ाने पर नलों में जल दाब सीधे बढ़ता है।',
              kn: 'ಸುಳಿವು: ಎತ್ತರ (h) ಹೆಚ್ಚಿಸಿದರೆ ಗುರುತ್ವಾಕರ್ಷಣೆಯ ನೀರಿನ ಒತ್ತಡ ಹೆಚ್ಚಾಗುತ್ತದೆ.',
            },
          },
          {
            id: 'clue_eng_bridge',
            locationId: 'engineering_workshop',
            locationName: 'Engineering Workshop',
            tileX: 8.2,
            tileY: 18.8,
            icon: '🛠️',
            title: { en: 'Examine Truss & Drainage Slope', hi: 'त्रिकोणीय ट्रस व ढलान देखें', kn: 'ತ್ರಿಕೋನ ರಚನೆ ಮತ್ತು ಇಳಿಜಾರು ನೋಡಿ' },
            observationText: {
              en: 'Flat unpaved ditches trap monsoon runoff; diagonal triangular timber braces lock footbridges rigid.',
              hi: 'बिना ढलान की समतल नालियों में पानी भरता है; त्रिकोणीय ढाँचा पुल को सबसे अधिक मज़बूती देता है।',
              kn: 'ಇಳಿಜಾರಿಲ್ಲದ ಚರಂಡಿಗಳಲ್ಲಿ ನೀರು ನಿಲ್ಲುತ್ತದೆ; ತ್ರಿಕೋನ ಬ್ರೇಸ್ ಸೇತುವೆಗೆ ಬಲ ನೀಡುತ್ತದೆ.',
            },
            evidenceLabel: {
              en: 'Clue: Gravity drains sloped channels cleanly; triangles resist shear deformation.',
              hi: 'सुराग: ढलान वाली नालियाँ गुरुत्वाकर्षण से पानी निकालती हैं और त्रिभुज सबसे मज़बूत आकार हैं।',
              kn: 'ಸುಳಿವು: ಇಳಿಜಾರಿನ ಚರಂಡಿ ನೀರನ್ನು ಹರಿಸುತ್ತದೆ; ತ್ರಿಕೋನವು ಅತ್ಯಂತ ಗಟ್ಟಿ ಆಕಾರವಾಗಿದೆ.',
            },
          },
        ],
        targetLabKind: 'core_lab',
        targetLabId: 'tank',
        targetLabLabel: { en: 'Overhead Water Tank Lab', hi: 'ओवरहेड पानी टंकी लैब', kn: 'ನೀರಿನ ಟ್ಯಾಂಕ್ ಲ್ಯಾಬ್' },
        ncertCurriculumId: 'NCERT_SCI8_CH06_PRESSURE_WINDS',
        questionVariants: [
          {
            id: 'q_eng_p',
            difficulty: 'explorer',
            format: 'mcq',
            concept: 'hydrostatic_pressure',
            prompt: {
              en: 'Using P = ρgh, if engineers raise a water tank tower from 5 m to 10 m height, what happens to tap pressure below?',
              hi: 'P = ρgh सूत्र के अनुसार, टंकी की ऊँचाई 5 मीटर से 10 मीटर करने पर नीचे नल के दाब पर क्या प्रभाव पड़ेगा?',
              kn: 'P = ρgh ಪ್ರಕಾರ, ಟ್ಯಾಂಕ್ ಎತ್ತರವನ್ನು 5ಮೀ ನಿಂದ 10ಮೀ ಗೆ ದ್ವಿಗುಣಗೊಳಿಸಿದರೆ ಕೆಳಗಿನ ನಲ್ಲಿ ಒತ್ತಡ ಏನಾಗುತ್ತದೆ?',
            },
            options: {
              en: [
                'Pressure doubles cleanly without needing electric pumps.',
                'Pressure drops to zero.',
                'Water freezes inside the pipe.',
                'Pressure changes only if the pipe is painted red.',
              ],
              hi: [
                'बिना बिजली पंप के जल दाब दोगुना हो जाता है।',
                'दाब शून्य हो जाता है।',
                'पानी पाइप में जम जाता है।',
                'रंग बदलने से ही दाब बदलता है।',
              ],
              kn: [
                'ವಿದ್ಯುತ್ ಪಂಪ್ ಇಲ್ಲದೆಯೇ ನೀರಿನ ಒತ್ತಡ ದ್ವಿಗುಣಗೊಳ್ಳುತ್ತದೆ.',
                'ಒತ್ತಡ ಶೂನ್ಯವಾಗುತ್ತದೆ.',
                'ನೀರು ಹೆಪ್ಪುಗಟ್ಟುತ್ತದೆ.',
                'ಯಾವುದೇ ಬದಲಾವಣೆ ಆಗುವುದಿಲ್ಲ.',
              ],
            },
            correctIndex: 0,
            hint: {
              en: 'Pressure P is directly proportional to vertical height h.',
              hi: 'दाब P ऊँचाई h के सीधे समानुपाती होता है।',
              kn: 'ಒತ್ತಡ P ನೇರವಾಗಿ ಎತ್ತರ h ಗೆ ಅನುಪಾತದಲ್ಲಿದೆ.',
            },
            explanation: {
              en: 'Hydrostatic pressure increases linearly with height h (P ∝ h), which is why villages elevate storage tanks!',
              hi: 'ऊँचाई दोगुनी करने पर जल दाब दोगुना हो जाता है (P ∝ h)।',
              kn: 'ಎತ್ತರ ಹೆಚ್ಚಾದಂತೆ ಒತ್ತಡವೂ ಹೆಚ್ಚಾಗುತ್ತದೆ (P ∝ h).',
            },
          },
        ],
        decisions: [
          {
            id: 'dec_eng_drain_head',
            label: {
              en: 'Elevate Tank Storage + Cut Sloped Drainage Channel to Pond',
              hi: 'टंकी ऊँची करें व तालाब की ओर ढलान वाली नाली बनाएँ',
              kn: 'ಟ್ಯಾಂಕ್ ಎತ್ತರಿಸಿ ಕೆರೆಗೆ ಇಳಿಜಾರಿನ ಕಾಲುವೆ ನಿರ್ಮಿಸಿ',
            },
            scientificReasoning: {
              en: 'Uses gravity potential energy both to feed higher taps and evacuate stagnant storm water.',
              hi: 'दोनों समस्याओं के लिए गुरुत्वाकर्षण स्थितिज ऊर्जा का उपयोग करता है।',
              kn: 'ಗುರುತ್ವಾಕರ್ಷಣೆಯ ಶಕ್ತಿಯಿಂದ ನಲ್ಲಿ ಒತ್ತಡ ಮತ್ತು ಒಳಚರಂಡಿ ಎರಡನ್ನೂ ಸುಧಾರಿಸುತ್ತದೆ.',
            },
            outcomeType: 'resolved_optimal',
            outcomeFeedback: {
              en: 'Engineering Victory! Strong tap flow restored and flooded lanes drained safely.',
              hi: 'इंजीनियरिंग सफलता! नल का दबाव बढ़ा और सड़क का पानी निकल गया।',
              kn: 'ಎಂಜಿನಿಯರಿಂಗ್ ಯಶಸ್ಸು! ನಲ್ಲಿ ಒತ್ತಡ ಹೆಚ್ಚಿ ರಸ್ತೆ ಸುರಕ್ಷಿತವಾಗಿದೆ.',
            },
            simulationActionHint: 'drainage',
            xpBonus: 40,
          },
        ],
        followupStoryIds: ['story_power_shortage'],
        baseXp: 90,
      },
    ],
  },

  // =========================================================================
  // FAMILY 4: HEALTH & HYGIENE (Grade-Safe NCERT Biology)
  // =========================================================================
  {
    id: 'story_health_water_hygiene',
    family: 'health_hygiene',
    recommendedRoles: ['scientist', 'explorer'],
    minGrade: 6,
    concepts: ['waterborne_hygiene', 'filtration_boiling'],
    variations: [
      {
        variantId: 'water_contamination_mystery',
        title: {
          en: 'The Village Water Hygiene Mystery',
          hi: 'पेयजल स्वच्छता का रहस्य',
          kn: 'ಗ್ರಾಮದ ಕುಡಿಯುವ ನೀರಿನ ಶುದ್ಧತೆ ರಹಸ್ಯ',
        },
        subtitle: {
          en: 'Dr. Meera noticed stomach illness in one lane — help trace safe water practices.',
          hi: 'डॉ. मीरा ने एक मोहल्ले में पेट खराब होने के मामले देखे — कारण खोजें।',
          kn: 'ಡಾ. ಮೀರಾ ಅವರು ಒಂದು ಓಣಿಯಲ್ಲಿ ಅನಾರೋಗ್ಯ ಗಮನಿಸಿದ್ದಾರೆ — ಕಾರಣ ಪತ್ತೆಹಚ್ಚಿ.',
        },
        problemStatement: {
          en: 'Inspect water storage near the Hospital & Community Well, then test health science & separation steps in Village Hospital.',
          hi: 'अस्पताल और कुएँ के पास पानी के बर्तन जाँचें, फिर अस्पताल लैब में स्वच्छता परीक्षण करें।',
          kn: 'ಆಸ್ಪತ್ರೆ ಮತ್ತು ಬಾವಿಯ ಬಳಿ ನೀರಿನ ಶೇಖರಣೆ ಪರಿಶೀಲಿಸಿ ಆರೋಗ್ಯ ಲ್ಯಾಬ್‌ನಲ್ಲಿ ಪರೀಕ್ಷಿಸಿ.',
        },
        npcId: 'npc_dr_meera',
        npcName: { en: 'Dr. Meera', hi: 'डॉ. मीरा', kn: 'ಡಾ. ಮೀರಾ' },
        npcIntroDialogue: {
          en: 'Several children drank unfiltered open-pond water! Inspect the Pond edge & Hospital clinic, then review safe purification & germ prevention.',
          hi: 'कुछ लोगों ने बिना छना तालाब का पानी पी लिया! अस्पताल व तालाब की जाँच कर स्वच्छ पेयजल उपाय बताएँ।',
          kn: 'ಕೆಲವರು ಫಿಲ್ಟರ್ ಮಾಡದ ಕೆರೆಯ ನೀರನ್ನು ಕುಡಿದಿದ್ದಾರೆ! ಆಸ್ಪತ್ರೆ ಮತ್ತು ಕೆರೆಯನ್ನು ಪರಿಶೀಲಿಸಿ ಶುದ್ಧೀಕರಣ ಕಲಿಯಿರಿ.',
        },
        npcCompletionDialogue: {
          en: 'Healthy work! Boiling, sand filtration, covered pots, and soap handwashing cut waterborne germs dramatically.',
          hi: 'स्वस्थ प्रयास! उबालने, छानने और ढके मटकों से जलजनित रोग रुक गए।',
          kn: 'ಆರೋಗ್ಯಕರ ಕೆಲಸ! ಕುದಿಸುವುದು ಮತ್ತು ಶೋಧಿಸುವುದರಿಂದ ರೋಗಗಳು ತಡೆಗಟ್ಟಲ್ಪಟ್ಟಿವೆ.',
        },
        mitraIntro: {
          en: 'Visit Dr. Meera’s Hospital & Pond clues — remember all health content follows your exact NCERT class level safely!',
          hi: 'डॉ. मीरा के अस्पताल और तालाब पर सुराग जाँचें और सुरक्षित पेयजल उपाय अपनाएँ!',
          kn: 'ಆಸ್ಪತ್ರೆ ಮತ್ತು ಕೆರೆಯ ಬಳಿ ಸುಳಿವು ಸಂಗ್ರಹಿಸಿ ಶುದ್ಧ ನೀರಿನ ವಿಜ್ಞಾನ ತಿಳಿಯಿರಿ!',
        },
        requiredLocations: ['village_hospital', 'pond'],
        minCluesRequired: 2,
        cluePool: [
          {
            id: 'clue_hlth_pond',
            locationId: 'pond',
            locationName: 'Surface Pond Step',
            tileX: 44.5,
            tileY: 16.5,
            icon: '🧫',
            title: { en: 'Check Uncovered Surface Water', hi: 'खुले तालाब के पानी की जाँच', kn: 'ತೆರೆದ ಕೆರೆಯ ನೀರು ಪರಿಶೀಲಿಸಿ' },
            observationText: {
              en: 'Visual inspection shows suspended clay particles and microscopic bacteria thriving near surface runoff.',
              hi: 'खुले पानी में मिट्टी के कण और सूक्ष्म जीवाणु मौजूद हो सकते हैं जिन्हें नंगी आँखों से नहीं देखा जा सकता।',
              kn: 'ತೆರೆದ ನೀರಿನಲ್ಲಿ ಮಣ್ಣಿನ ಕಣಗಳು ಮತ್ತು ಕಣ್ಣಿಗೆ ಕಾಣದ ಸೂಕ್ಷ್ಮಾಣುಜೀವಿಗಳು ಇರುತ್ತವೆ.',
            },
            evidenceLabel: {
              en: 'Clue: Clear-looking water can still contain invisible pathogens.',
              hi: 'सुराग: साफ दिखने वाले पानी में भी अदृश्य सूक्ष्मजीव हो सकते हैं।',
              kn: 'ಸುಳಿವು: ನೋಡಲು ಸ್ಪಷ್ಟವಾಗಿರುವ ನೀರಿನಲ್ಲಿಯೂ ಸೂಕ್ಷ್ಮಾಣುಜೀವಿಗಳಿರಬಹುದು.',
            },
          },
          {
            id: 'clue_hlth_clinic',
            locationId: 'village_hospital',
            locationName: 'Village Hospital Lab',
            tileX: 8.5,
            tileY: 46.5,
            icon: '🏥',
            title: { en: 'Review Hospital Hygiene Board', hi: 'अस्पताल स्वच्छता बोर्ड देखें', kn: 'ಆಸ್ಪತ್ರೆಯ ಸ್ವಚ್ಛತಾ ಫಲಕ ನೋಡಿ' },
            observationText: {
              en: 'Boiling at 100°C after cloth/sand filtration destroys harmful bacteria and protects community health.',
              hi: 'छानने के बाद 100°C पर पानी उबालने से हानिकारक जीवाणु नष्ट हो जाते हैं।',
              kn: 'ಶೋಧಿಸಿದ ನಂತರ 100°C ನಲ್ಲಿ ನೀರನ್ನು ಕುದಿಸುವುದರಿಂದ ಹಾನಿಕಾರಕ ಬ್ಯಾಕ್ಟೀರಿಯಾ ನಾಶವಾಗುತ್ತದೆ.',
            },
            evidenceLabel: {
              en: 'Clue: Filtration removes solid sediment; boiling sterilises microbes.',
              hi: 'सुराग: छानना ठोस कण हटाता है; उबालना जीवाणुओं को समाप्त करता है।',
              kn: 'ಸುಳಿವು: ಶೋಧಿಸುವಿಕೆ ಕಸವನ್ನು ತೆಗೆಯುತ್ತದೆ; ಕುದಿಸುವಿಕೆ ರೋಗಾಣುಗಳನ್ನು ಕೊಲ್ಲುತ್ತದೆ.',
            },
          },
        ],
        targetLabKind: 'civic_center',
        targetLabId: 'village_hospital',
        targetLabLabel: { en: 'Village Hospital', hi: 'गाँव अस्पताल', kn: 'ಗ್ರಾಮ ಆಸ್ಪತ್ರೆ' },
        ncertCurriculumId: 'NCERT_SCI8_CH03_HEALTH',
        questionVariants: [
          {
            id: 'q_hlth_boil',
            difficulty: 'explorer',
            format: 'mcq',
            concept: 'waterborne_hygiene',
            prompt: {
              en: 'Why should muddy village pond water be BOTH filtered through clean sand/cloth AND boiled before drinking?',
              hi: 'तालाब के पानी को पीने से पहले छानना और उबालना दोनों क्यों ज़रूरी हैं?',
              kn: 'ಕೆರೆಯ ನೀರನ್ನು ಕುಡಿಯುವ ಮೊದಲು ಶೋಧಿಸುವುದು ಮತ್ತು ಕುದಿಸುವುದು ಎರಡೂ ಏಕೆ ಅಗತ್ಯ?',
            },
            options: {
              en: [
                'Filtration separates suspended dirt particles, while boiling kills microscopic germs.',
                'Filtering alone turns salt into sugar.',
                'Boiling adds more mud into water.',
                'Covered pots make water unsafe.',
              ],
              hi: [
                'छानने से मिट्टी के कण अलग होते हैं और उबालने से सूक्ष्म रोगाणु मरते हैं।',
                'छानने से नमक चीनी बन जाता है।',
                'उबालने से पानी में मिट्टी बढ़ जाती है।',
                'बर्तन ढकने से पानी खराब होता है।',
              ],
              kn: [
                'ಶೋಧಿಸುವುದರಿಂದ ಕಸ ಬೇರ್ಪಡುತ್ತದೆ ಮತ್ತು ಕುದಿಸುವುದರಿಂದ ಸೂಕ್ಷ್ಮಾಣುಗಳು ನಾಶವಾಗುತ್ತವೆ.',
                'ಶೋಧಿಸುವುದು ಉಪ್ಪನ್ನು ಸಕ್ಕರೆಯನ್ನಾಗಿಸುತ್ತದೆ.',
                'ಕುದಿಸುವುದರಿಂದ ಮಣ್ಣು ಹೆಚ್ಚುತ್ತದೆ.',
                'ಮುಚ್ಚಿದ ಪಾತ್ರೆಗಳು ಅಸುರಕ್ಷಿತ.',
              ],
            },
            correctIndex: 0,
            hint: {
              en: 'Think about physical separation vs biological sterilisation.',
              hi: 'भौतिक पृथक्करण और रोगाणु नाश में अंतर सोचें।',
              kn: 'ಕಸ ಬೇರ್ಪಡಿಕೆ ಮತ್ತು ರೋಗಾಣು ನಾಶವನ್ನು ಯೋಚಿಸಿ.',
            },
            explanation: {
              en: 'Separation (filtration) removes insoluble solids, and heat (100°C boiling) inactivates microorganisms (NCERT Class 6 Ch. 9 & Class 8 Ch. 2–3).',
              hi: 'छानने से अघुलनशील कण निकलते हैं और उबालने से सूक्ष्मजीव निष्क्रिय हो जाते हैं।',
              kn: 'ಶೋಧಿಸುವುದರಿಂದ ಘನ ಕಣಗಳು ಮತ್ತು ಕುದಿಸುವುದರಿಂದ ಸೂಕ್ಷ್ಮಾಣುಗಳು ನಿವಾರಣೆಯಾಗುತ್ತವೆ.',
            },
          },
        ],
        decisions: [
          {
            id: 'dec_hlth_purify',
            label: {
              en: 'Set Up Sand Filter + Boil Drinking Water + Handwashing Station',
              hi: 'सैंड फ़िल्टर, उबला पानी व हाथ धोने की व्यवस्था लगाएँ',
              kn: 'ಮರಳು ಫಿಲ್ಟರ್, ಕುದಿಸಿದ ನೀರು ಮತ್ತು ಕೈ ತೊಳೆಯುವ ಕೇಂದ್ರ ಸ್ಥಾಪಿಸಿ',
            },
            scientificReasoning: {
              en: 'Blocks both physical turbidity and microbial faecal-oral pathogen transmission.',
              hi: 'मिट्टी व सूक्ष्म रोगाणुओं दोनों के संक्रमण की श्रृंखला तोड़ता है।',
              kn: 'ಮಣ್ಣಿನ ಕಣ ಮತ್ತು ಸೂಕ್ಷ್ಮಾಣು ಹರಡುವಿಕೆಯನ್ನು ಸಂಪೂರ್ಣ ತಡೆಯುತ್ತದೆ.',
            },
            outcomeType: 'resolved_optimal',
            outcomeFeedback: {
              en: 'Village Protected! Clean drinking water and handwashing restored family health.',
              hi: 'गाँव सुरक्षित! स्वच्छ पेयजल व स्वच्छता से बीमारियाँ समाप्त हुईं।',
              kn: 'ಗ್ರಾಮ ಸುರಕ್ಷಿತವಾಗಿದೆ! ಶುದ್ಧ ನೀರು ಆರೋಗ್ಯವನ್ನು ಕಾಪಾಡಿದೆ.',
            },
            xpBonus: 40,
          },
        ],
        followupStoryIds: ['story_soil_chemistry_mystery'],
        baseXp: 90,
      },
    ],
  },

  // =========================================================================
  // FAMILY 5: ENERGY & ELECTRICITY
  // =========================================================================
  {
    id: 'story_power_shortage',
    family: 'energy_electricity',
    recommendedRoles: ['engineer', 'scientist'],
    minGrade: 6,
    concepts: ['solar_photovoltaic_power', 'watts_kwh_efficiency'],
    variations: [
      {
        variantId: 'solar_pump_dust_mystery',
        title: {
          en: 'The Solar Panel Mystery & Failed Pump',
          hi: 'सौर पैनल व बंद पंप का रहस्य',
          kn: 'ಸೌರ ಫಲಕ ಮತ್ತು ನಿಂತ ಪಂಪ್ ರಹಸ್ಯ',
        },
        subtitle: {
          en: 'Why did our 500W Solar Pump stop running right before noon?',
          hi: 'तेज़ धूप में भी 500W सोलर पंप पर्याप्त बिजली क्यों नहीं दे रहा?',
          kn: 'ಬಿಸಿಲಿದ್ದರೂ 500W ಸೋಲಾರ್ ಪಂಪ್ ಏಕೆ ಚಾಲನೆಯಾಗುತ್ತಿಲ್ಲ?',
        },
        problemStatement: {
          en: 'Inspect Solar Lab panels and Physics House wiring, then clean panels and adjust tilt angles in SolarDemo!',
          hi: 'सौर ऊर्जा लैब के पैनलों की जाँच करें और धूल व सूर्य कोण का प्रभाव परखें।',
          kn: 'ಸೌರ ಲ್ಯಾಬ್ ಫಲಕಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಧೂಳು ಮತ್ತು ಸೂರ್ಯನ ಕೋನದ ಪ್ರಭಾವ ಪರೀಕ್ಷಿಸಿ.',
        },
        npcId: 'npc_engineer_vikram',
        npcName: { en: 'Engineer Vikram', hi: 'इंजीनियर विक्रम', kn: 'ಎಂಜಿನಿಯರ್ ವಿಕ್ರಮ್' },
        npcIntroDialogue: {
          en: 'Our 300W solar water pump keeps stalling even under bright sunshine! Inspect the Solar Array and Physics House to find out why.',
          hi: 'धूप तेज होने के बावजूद हमारा 300W सोलर पंप बार-बार रुक रहा है! सौर पैनल और भौतिकी कक्ष की जाँच करें।',
          kn: 'ಬಿಸಿಲು ಚೆನ್ನಾಗಿದ್ದರೂ 300W ಸೋಲಾರ್ ಪಂಪ್ ನಿಲ್ಲುತ್ತಿದೆ! ಸೌರ ಫಲಕ ಮತ್ತು ಭೌತಶಾಸ್ತ್ರ ಮನೆ ಪರಿಶೀಲಿಸಿ.',
        },
        npcCompletionDialogue: {
          en: 'Power is flowing cleanly again! Washing dust off panels and tilting toward midday sun boosted output past 450W!',
          hi: 'बिजली फिर से पूरी क्षमता से बन रही है! धूल साफ करने से उत्पादन 450W पार कर गया।',
          kn: 'ವಿದ್ಯುತ್ ಮತ್ತೆ ಪೂರ್ಣ ಪ್ರಮಾಣದಲ್ಲಿ ಬರುತ್ತಿದೆ! ಧೂಳು ಸ್ವಚ್ಛಗೊಳಿಸಿದ್ದರಿಂದ ಉತ್ಪಾದನೆ ಹೆಚ್ಚಾಗಿದೆ.',
        },
        mitraIntro: {
          en: 'Inspect the Solar Lab array & Physics House circuit clue, then experiment with dust cleanliness and solar noon angle in Solar Energy Lab!',
          hi: 'सौर पैनल पर धूल व कोण के सुराग खोजें और सोलर लैब में प्रयोग करें!',
          kn: 'ಸೌರ ಫಲಕದ ಸುಳಿವುಗಳನ್ನು ಹುಡುಕಿ ಸೌರ ಲ್ಯಾಬ್‌ನಲ್ಲಿ ಪರೀಕ್ಷಿಸಿ!',
        },
        requiredLocations: ['solar', 'physics_house'],
        minCluesRequired: 2,
        cluePool: [
          {
            id: 'clue_pwr_dust',
            locationId: 'solar',
            locationName: 'Solar Panel Array',
            tileX: 23.0,
            tileY: 37.5,
            icon: '☀️',
            title: { en: 'Inspect Solar Glass Surface', hi: 'सोलर पैनल की सतह जाँचें', kn: 'ಸೌರ ಫಲಕದ ಗಾಜು ಪರಿಶೀಲಿಸಿ' },
            observationText: {
              en: 'Thick harvest dust blocks ~45% of sunlight photons from reaching the silicon solar cells.',
              hi: 'धूल की मोटी परत लगभग 45% सूर्य किरणों को सोलर सेल तक पहुँचने से रोक रही है।',
              kn: 'ದಟ್ಟವಾದ ಧೂಳು ಶೇ.45 ರಷ್ಟು ಸೂರ್ಯನ ಬೆಳಕನ್ನು ತಡೆಯುತ್ತಿದೆ.',
            },
            evidenceLabel: {
              en: 'Clue: Dust attenuation reduces P_out below the 300W pump threshold.',
              hi: 'सुराग: धूल की परत से बिजली 300W पंप की आवश्यकता से कम हो गई है।',
              kn: 'ಸುಳಿವು: ಧೂಳಿನಿಂದ ವಿದ್ಯುತ್ ಉತ್ಪಾದನೆ 300W ಗಿಂತ ಕಡಿಮೆಯಾಗಿದೆ.',
            },
          },
          {
            id: 'clue_pwr_wire',
            locationId: 'physics_house',
            locationName: 'Physics Learning House',
            tileX: 18.0,
            tileY: 28.5,
            icon: '⚡',
            title: { en: 'Inspect Power Meter (P = V × I)', hi: 'विद्युत मीटर (P = V × I) देखें', kn: 'ವಿದ್ಯುತ್ ಮೀಟರ್ (P = V × I) ನೋಡಿ' },
            observationText: {
              en: 'At 24V DC, current dropped from 18A to 10A — yielding only 240W instead of 432W.',
              hi: '24V पर धारा 18A से घटकर 10A रह गई — यानी केवल 240W बिजली बन रही है।',
              kn: '24V ನಲ್ಲಿ ಕರೆಂಟ್ 18A ದಿಂದ 10A ಗೆ ಇಳಿದಿದ್ದು, ಕೇವಲ 240W ಸಿಗುತ್ತಿದೆ.',
            },
            evidenceLabel: {
              en: 'Clue: Current I fell with lower light intensity; P = V × I = 240W (< 300W needed).',
              hi: 'सुराग: कम प्रकाश से धारा I घटने पर शक्ति P = V × I = 240W (< 300W) रह गई।',
              kn: 'ಸುಳಿವು: ಕಡಿಮೆ ಬೆಳಕಿನಿಂದ P = V × I = 240W (< 300W) ಆಗಿದೆ.',
            },
          },
        ],
        targetLabKind: 'core_lab',
        targetLabId: 'solar',
        targetLabLabel: { en: 'Solar Energy Lab', hi: 'सौर ऊर्जा लैब', kn: 'ಸೌರಶಕ್ತಿ ಲ್ಯಾಬ್' },
        ncertCurriculumId: 'NCERT_SCI10_CH11_ELECTRICITY',
        questionVariants: [
          {
            id: 'q_pwr_pvi',
            difficulty: 'explorer',
            format: 'numeric',
            concept: 'electrical_power_pvi',
            prompt: {
              en: 'After cleaning the solar array, voltage is 24 V and current rises to 18 A. Using P = V × I, how many Watts (W) does the panel produce?',
              hi: 'पैनल साफ करने के बाद वोल्टेज 24 V और धारा 18 A हो जाती है। P = V × I से कितने वाट (W) बिजली बनेगी?',
              kn: 'ಫಲಕ ಸ್ವಚ್ಛಗೊಳಿಸಿದ ನಂತರ ವೋಲ್ಟೇಜ್ 24 V ಮತ್ತು ಕರೆಂಟ್ 18 A ಇದೆ. P = V × I ಪ್ರಕಾರ ಎಷ್ಟು ವ್ಯಾಟ್ (W) ಉತ್ಪಾದನೆಯಾಗುತ್ತದೆ?',
            },
            numericAnswer: 432,
            tolerance: 2,
            unit: 'W',
            hint: {
              en: 'Multiply Voltage (24) × Current (18).',
              hi: '24 × 18 गुणा करें।',
              kn: '24 × 18 ಗುಣಿಸಿ.',
            },
            explanation: {
              en: 'P = 24 V × 18 A = 432 W — easily powering the 300 W irrigation pump plus LED lights!',
              hi: '24 × 18 = 432 W! यह 300 W पंप चलाने के लिए पर्याप्त है।',
              kn: '24 × 18 = 432 W! ಇದು 300 W ಪಂಪ್ ನಡೆಸಲು ಸಾಕಾಗುತ್ತದೆ.',
            },
          },
        ],
        decisions: [
          {
            id: 'dec_pwr_clean_add',
            label: {
              en: 'Wash Panels Weekly + Optimise South Tilt + Add Solar Backup',
              hi: 'साप्ताहिक सफाई, सही दक्षिण झुकाव व सोलर बैकअप जोड़ें',
              kn: 'ವಾರಕ್ಕೊಮ್ಮೆ ಸ್ವಚ್ಛತೆ, ದಕ್ಷಿಣ ದಿಕ್ಕಿನ ಕೋನ ಮತ್ತು ಸೌರ ಬ್ಯಾಕಪ್ ಸೇರಿಸಿ',
            },
            scientificReasoning: {
              en: 'Restores full photon transmission and maximises cos(θ) solar incidence.',
              hi: 'अधिकतम प्रकाश अवशोषण और लंबवत सूर्य कोण सुनिश्चित करता है।',
              kn: 'ಗರಿಷ್ಠ ಸೂರ್ಯನ ಬೆಳಕು ಮತ್ತು ಕೋನವನ್ನು ಖಚಿತಪಡಿಸುತ್ತದೆ.',
            },
            outcomeType: 'resolved_optimal',
            outcomeFeedback: {
              en: 'Clean Energy Restored! Output climbed to 432W+ and the irrigation pump runs smoothly.',
              hi: 'स्वच्छ ऊर्जा बहाल! पैनल 432W+ उत्पादन कर रहे हैं।',
              kn: 'ಶುದ್ಧ ಶಕ್ತಿ ಮರಳಿದೆ! ಪಂಪ್ ಸುಗಮವಾಗಿ ನಡೆಯುತ್ತಿದೆ.',
            },
            simulationActionHint: 'solar',
            xpBonus: 40,
          },
        ],
        followupStoryIds: ['story_drying_farm'],
        baseXp: 90,
      },
    ],
  },

  // =========================================================================
  // FAMILY 6: MARKET & BUSINESS
  // =========================================================================
  {
    id: 'story_market_profit',
    family: 'market_business',
    recommendedRoles: ['entrepreneur', 'farmer'],
    minGrade: 6,
    concepts: ['profit_loss_percentage', 'unit_rate_comparison', 'cooperative_budget'],
    variations: [
      {
        variantId: 'falling_crop_price_profit',
        title: {
          en: "The Falling Crop Price & Farmer's Profit Mystery",
          hi: 'गिरते भाव और किसान मुनाफे की पहेली',
          kn: 'ಬೆಲೆ ಕುಸಿತ ಮತ್ತು ರೈತರ ಲಾಭದ ರಹಸ್ಯ',
        },
        subtitle: {
          en: 'Mohan Bhai & Manager Suresh ask how farmers can stay profitable despite market swings.',
          hi: 'बाज़ार में दाम गिरने पर भी किसान व दुकानदार नुकसान से कैसे बचें?',
          kn: 'ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಕುಸಿದರೂ ರೈತರು ಮತ್ತು ವ್ಯಾಪಾರಿಗಳು ನಷ್ಟ ತಪ್ಪಿಸುವುದು ಹೇಗೆ?',
        },
        problemStatement: {
          en: 'Check prices at the Village Marketplace & Cooperative Bank, audit hidden transport fees, and solve Profit/Loss billing challenges!',
          hi: 'बाज़ार व सहकारी बैंक जाकर मूल्य सूची और छिपे परिवहन खर्च की गणना करें।',
          kn: 'ಮಾರುಕಟ್ಟೆ ಮತ್ತು ಬ್ಯಾಂಕ್ ಭೇಟಿ ನೀಡಿ ವೆಚ್ಚ ಮತ್ತು ಲಾಭದ ಲೆಕ್ಕಾಚಾರ ಮಾಡಿ.',
        },
        npcId: 'npc_shopkeeper_mohan',
        npcName: { en: 'Mohan Bhai', hi: 'मोहन भाई', kn: 'ಮೋಹನ್ ಭಾಯಿ' },
        npcIntroDialogue: {
          en: 'Wholesale grain prices fell 25% today, and hidden cart transport costs are eating into profits! Check the Market Price Board & Bank Storage Ledger with me.',
          hi: 'आज मंडी भाव 25% गिर गए हैं और परिवहन खर्च मुनाफा खा रहा है! बाज़ार बोर्ड और बैंक बचत खाते की जाँच करें।',
          kn: 'ಇಂದು ಬೆಲೆ 25% ಕುಸಿದಿದೆ ಮತ್ತು ಸಾಗಣೆ ವೆಚ್ಚ ಲಾಭವನ್ನು ತಿನ್ನುತ್ತಿದೆ! ಮಾರುಕಟ್ಟೆ ಮತ್ತು ಬ್ಯಾಂಕ್ ಪರಿಶೀಲಿಸಿ.',
        },
        npcCompletionDialogue: {
          en: 'Sharp business arithmetic! Direct cooperative billing and short storage prevented panic selling losses.',
          hi: 'शानदार व्यापारिक गणित! सहकारी भंडारण और सही बिलिंग से नुकसान टल गया।',
          kn: 'ಚುರುಕಾದ ವ್ಯಾಪಾರ ಗಣಿತ! ಸಹಕಾರಿ ಗೋದಾಮು ಮತ್ತು ಸರಿಯಾದ ಬಿಲ್ಲಿಂಗ್ ನಷ್ಟ ತಪ್ಪಿಸಿತು.',
        },
        mitraIntro: {
          en: 'Collect pricing & storage clues at the Marketplace and Cooperative Bank, then solve a commercial arithmetic challenge!',
          hi: 'बाज़ार और सहकारी बैंक से मूल्य सुराग खोजें और लाभ-हानि की गणना करें!',
          kn: 'ಮಾರುಕಟ್ಟೆ ಮತ್ತು ಸಹಕಾರಿ ಬ್ಯಾಂಕ್‌ನಲ್ಲಿ ಬೆಲೆ ಸುಳಿವು ಸಂಗ್ರಹಿಸಿ ಲಾಭ-ನಷ್ಟ ಲೆಕ್ಕ ಹಾಕಿ!',
        },
        requiredLocations: ['village_marketplace', 'cooperative_bank'],
        minCluesRequired: 2,
        cluePool: [
          {
            id: 'clue_mkt_board',
            locationId: 'village_marketplace',
            locationName: 'Marketplace Rate Board',
            tileX: 35.5,
            tileY: 46.5,
            icon: '🛍️',
            title: { en: 'Read Wholesale Mandi Prices', hi: 'मंडी भाव व परिवहन शुल्क देखें', kn: 'ಮಾರುಕಟ್ಟೆ ದರ ಪಟ್ಟಿ ಓದಿ' },
            observationText: {
              en: 'Selling immediately at mandi price yields ₹18/kg minus ₹2/kg hidden transport & packaging = ₹16/kg net.',
              hi: 'तुरंत बेचने पर ₹18/kg मिलता है, जिसमें ₹2/kg परिवहन व पैकिंग खर्च कटने से ₹16/kg ही बचता है।',
              kn: 'ತಕ್ಷಣ ಮಾರಾಟ ಮಾಡಿದರೆ ₹18/kg ನಲ್ಲಿ ₹2/kg ಸಾಗಣೆ ವೆಚ್ಚ ಕಳೆದು ₹16/kg ಮಾತ್ರ ಉಳಿಯುತ್ತದೆ.',
            },
            evidenceLabel: {
              en: 'Clue: Hidden transport/middlemen fees cut unit net realisation sharply.',
              hi: 'सुराग: छिपे परिवहन व पैकिंग खर्च प्रति किलो मुनाफे को कम कर देते हैं।',
              kn: 'ಸುಳಿವು: ಸಾಗಣೆ ಮತ್ತು ಪ್ಯಾಕಿಂಗ್ ವೆಚ್ಚಗಳು ಪ್ರತಿ ಕೆಜಿ ಆದಾಯವನ್ನು ಕಡಿಮೆ ಮಾಡುತ್ತವೆ.',
            },
          },
          {
            id: 'clue_mkt_bank',
            locationId: 'cooperative_bank',
            locationName: 'Cooperative Bank Notice',
            tileX: 20.5,
            tileY: 46.5,
            icon: '🏦',
            title: { en: 'Inspect Cooperative Credit & Storage', hi: 'सहकारी बैंक ऋण व भंडारण देखें', kn: 'ಸಹಕಾರಿ ಬ್ಯಾಂಕ್ ಉಳಿತಾಯ ಮತ್ತು ಗೋದಾಮು ನೋಡಿ' },
            observationText: {
              en: 'Cooperative grain store holds produce safely for ₹1/kg until prices rebound to ₹24/kg, and bank loans charge lower 6% cooperative interest.',
              hi: 'सहकारी गोदाम ₹1/kg में सुरक्षित भंडारण देता है और बैंक सस्ते 6% ब्याज पर सहायता करता है।',
              kn: 'ಸಹಕಾರಿ ಗೋದಾಮು ₹1/kg ಗೆ ಧಾನ್ಯ ರಕ್ಷಿಸುತ್ತದೆ ಮತ್ತು ಬ್ಯಾಂಕ್ 6% ಬಡ್ಡಿಯಲ್ಲಿ ಸಾಲ ನೀಡುತ್ತದೆ.',
            },
            evidenceLabel: {
              en: 'Clue: Cooperative storage + mixed pulses diversity protect against sudden crashes.',
              hi: 'सुराग: सहकारी भंडारण और दलहन विविधता किसानों को घाटे से बचाती है।',
              kn: 'ಸುಳಿವು: ಸಹಕಾರಿ ಗೋದಾಮು ಮತ್ತು ಬೆಳೆ ವೈವಿಧ್ಯತೆ ನಷ್ಟದಿಂದ ರಕ್ಷಿಸುತ್ತದೆ.',
            },
          },
        ],
        targetLabKind: 'civic_center',
        targetLabId: 'village_marketplace',
        targetLabLabel: { en: 'Village Marketplace', hi: 'गाँव बाज़ार', kn: 'ಗ್ರಾಮ ಮಾರುಕಟ್ಟೆ' },
        ncertCurriculumId: 'NCERT_MATH8_CH07_COMPARING',
        questionVariants: [
          {
            id: 'q_mkt_pl',
            difficulty: 'explorer',
            format: 'numeric',
            concept: 'profit_loss_percentage',
            prompt: {
              en: 'A farmer spends ₹1,000 growing & transporting 50 kg of pulses and sells all 50 kg directly at ₹28/kg. How much net Profit (₹) does the farmer earn?',
              hi: 'एक किसान ₹1,000 खर्च करके 50 किग्रा दाल उगाता है और ₹28/किग्रा पर बेचता है। कुल शुद्ध लाभ (₹) कितना होगा?',
              kn: 'ರೈತರು ₹1,000 ವೆಚ್ಚದಲ್ಲಿ 50 ಕೆಜಿ ಬೇಳೆ ಬೆಳೆದು ₹28/ಕೆಜಿ ದರದಲ್ಲಿ ಮಾರುತ್ತಾರೆ. ನಿವ್ವಳ ಲಾಭ (₹) ಎಷ್ಟು?',
            },
            numericAnswer: 400,
            tolerance: 5,
            unit: '₹',
            hint: {
              en: 'Revenue = 50 × 28 = ₹1,400. Subtract total cost ₹1,000.',
              hi: 'कुल आय = 50 × 28 = ₹1,400। इसमें से ₹1,000 खर्च घटाएँ।',
              kn: 'ಒಟ್ಟು ಆದಾಯ = 50 × 28 = ₹1,400. ವೆಚ್ಚ ₹1,000 ಕಳೆಯಿರಿ.',
            },
            explanation: {
              en: 'Revenue ₹1,400 − Cost ₹1,000 = ₹400 Net Profit (40% return on cost)!',
              hi: '₹1,400 − ₹1,000 = ₹400 शुद्ध लाभ (40% लाभ)!',
              kn: '₹1,400 − ₹1,000 = ₹400 ನಿವ್ವಳ ಲಾಭ!',
            },
          },
        ],
        decisions: [
          {
            id: 'dec_mkt_coop_div',
            label: {
              en: 'Store in Cooperative Warehouse + Diversify with High-Value Pulses',
              hi: 'सहकारी भंडारण अपनाएँ व अधिक लाभ वाली दालें उगाएँ',
              kn: 'ಸಹಕಾರಿ ಗೋದಾಮು ಬಳಸಿ ಮತ್ತು ಬೇಳೆ ಬೆಳೆ ವೈವಿಧ್ಯೀಕರಿಸಿ',
            },
            scientificReasoning: {
              en: 'Prevents distress selling at depressed prices and spreads income across resilient crops.',
              hi: 'सस्ते दामों पर मजबूरी में बेचने से बचाता है और आय स्थिर रखता है।',
              kn: 'ಕಡಿಮೆ ಬೆಲೆಗೆ ಮಾರಾಟ ಮಾಡುವುದನ್ನು ತಡೆದು ಆದಾಯ ಸ್ಥಿರಗೊಳಿಸುತ್ತದೆ.',
            },
            outcomeType: 'resolved_optimal',
            outcomeFeedback: {
              en: 'Finances Secured! Village farmers turned a potential loss into a healthy +40% net return.',
              hi: 'आर्थिक सफलता! किसानों ने संभावित नुकसान को मुनाफे में बदल दिया।',
              kn: 'ಆರ್ಥಿಕ ಸುರಕ್ಷತೆ! ರೈತರು ಲಾಭವನ್ನು ಕಾಯ್ದುಕೊಂಡರು.',
            },
            simulationActionHint: 'diversify',
            xpBonus: 40,
          },
        ],
        followupStoryIds: ['story_railway_delay'],
        baseXp: 90,
      },
    ],
  },

  // =========================================================================
  // FAMILY 7: NATURE & BIODIVERSITY
  // =========================================================================
  {
    id: 'story_pond_ecosystem',
    family: 'nature_biodiversity',
    recommendedRoles: ['environmentalist', 'scientist'],
    minGrade: 6,
    concepts: ['ecosystems_food_webs', 'pollinators_erosion'],
    variations: [
      {
        variantId: 'missing_pollinators_trees',
        title: {
          en: 'The Changing Pond Ecosystem & Missing Pollinators',
          hi: 'बदलते तालाब व कम होते परागणकों का रहस्य',
          kn: 'ಬದಲಾಗುತ್ತಿರುವ ಕೆರೆ ಪರಿಸರ ಮತ್ತು ಪರಾಗಸ್ಪರ್ಶಕರ ಕೊರತೆ',
        },
        subtitle: {
          en: 'Notice fewer butterflies and bees near Mango & Neem trees — find out why!',
          hi: 'आम और नीम के पेड़ों के पास तितलियाँ और मधुमक्खियाँ कम क्यों दिख रही हैं?',
          kn: 'ಮಾವು ಮತ್ತು ಬೇವಿನ ಮರಗಳ ಬಳಿ ಜೇನುನೊಣಗಳು ಏಕೆ ಕಡಿಮೆಯಾಗಿವೆ?',
        },
        problemStatement: {
          en: 'Inspect village trees (Neem/Mango), Flowering Shrubs, and Biology Learning House to protect pollinators and pond ecology.',
          hi: 'नीम/आम के पेड़ों, फूलों की झाड़ियों और जीव विज्ञान कक्ष का निरीक्षण करें।',
          kn: 'ಮರಗಳು, ಹೂವಿನ ಗಿಡಗಳು ಮತ್ತು ಜೀವಶಾಸ್ತ್ರ ಮನೆಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
        },
        npcId: 'npc_forest_officer_dev',
        npcName: { en: 'Officer Dev', hi: 'वन अधिकारी देव', kn: 'ಅರಣ್ಯಾಧಿಕಾರಿ ದೇವ್' },
        npcIntroDialogue: {
          en: 'Fruit flowers near the orchard aren’t turning into mangoes this spring, and algae is creeping into the pond! Investigate the Neem & Banyan trees and Biology House.',
          hi: 'इस मौसम में आम के बौर कम फल रहे हैं और तालाब में शैवाल बढ़ रहा है! पेड़ों व जीव विज्ञान कक्ष की जाँच करें।',
          kn: 'ಈ ವಸಂತದಲ್ಲಿ ಮಾವಿನ ಹೂವುಗಳು ಕಾಯಾಗುತ್ತಿಲ್ಲ! ಬೇವಿನ ಮರ ಮತ್ತು ಜೀವಶಾಸ್ತ್ರ ಮನೆಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
        },
        npcCompletionDialogue: {
          en: 'Nature’s harmony is back! Flowering native hedges and clean neem bio-pest sprays brought honeybees back to the orchard.',
          hi: 'प्रकृति का संतुलन लौट आया! देसी फूलों और नीम की जैविक सुरक्षा से मधुमक्खियाँ लौट आईं।',
          kn: 'ಪ್ರಕೃತಿಯ ಸಮತೋಲನ ಮರಳಿದೆ! ಜೇನುನೊಣಗಳು ಮತ್ತೆ ತೋಟಕ್ಕೆ ಮರಳಿವೆ.',
        },
        mitraIntro: {
          en: 'Inspect at least 2 nature clues near our Mango/Neem grove and Biology House to uncover how pollinators and trees sustain village harvests!',
          hi: 'पेड़ों और जीव विज्ञान कक्ष के पास सुराग खोजकर परागण व पारिस्थितिकी समझें!',
          kn: 'ಮರಗಳು ಮತ್ತು ಜೀವಶಾಸ್ತ್ರ ಮನೆಯ ಬಳಿ ಪರಿಸರ ಸುಳಿವುಗಳನ್ನು ಸಂಗ್ರಹಿಸಿ!',
        },
        requiredLocations: ['biology_house', 'tree'],
        minCluesRequired: 2,
        cluePool: [
          {
            id: 'clue_eco_neem',
            locationId: 'tree',
            locationName: 'Neem & Mango Grove',
            tileX: 28.0,
            tileY: 14.0,
            icon: '🌳',
            title: { en: 'Observe Tree Canopy & Pollinators', hi: 'पेड़ों व परागणकों की जाँच करें', kn: 'ಮರಗಳು ಮತ್ತು ಕೀಟಗಳನ್ನು ಪರಿಶೀಲಿಸಿ' },
            observationText: {
              en: 'Clearing flowering wild shrubs + harsh chemical sprays scared honeybees away from mango blossoms.',
              hi: 'रासायनिक कीटनाशक और फूलों की झाड़ियाँ हटने से मधुमक्खियाँ बगीचे से दूर चली गईं।',
              kn: 'ರಾಸಾಯನಿಕ ಸಿಂಪಡಣೆ ಮತ್ತು ಹೂವಿನ ಗಿಡಗಳ ನಾಶದಿಂದ ಜೇನುನೊಣಗಳು ದೂರವಾಗಿವೆ.',
            },
            evidenceLabel: {
              en: 'Clue: Without pollinators (bees/butterflies), flowering crops fail to set fruit.',
              hi: 'सुराग: मधुमक्खियों के बिना फूलों में परागण और फल निर्माण नहीं हो पाता।',
              kn: 'ಸುಳಿವು: ಪರಾಗಸ್ಪರ್ಶಕಗಳಿಲ್ಲದೆ ಹೂವುಗಳಿಂದ ಹಣ್ಣುಗಳು ರೂಪುಗೊಳ್ಳುವುದಿಲ್ಲ.',
            },
          },
          {
            id: 'clue_eco_bio',
            locationId: 'biology_house',
            locationName: 'Biology Learning House',
            tileX: 31.5,
            tileY: 9.5,
            icon: '🌿',
            title: { en: 'Examine Food-Web Poster', hi: 'खाद्य जाल (Food Web) देखें', kn: 'ಆಹಾರ ಜಾಲವನ್ನು ಪರಿಶೀಲಿಸಿ' },
            observationText: {
              en: 'Neem leaves contain azadirachtin — a natural bio-pesticide safe for pollinators when sprayed at dusk, while tree roots bind pond embankments.',
              hi: 'नीम पत्तियों का अर्क प्राकृतिक जैव-कीटनाशक है, और पेड़ों की जड़ें तालाब के किनारों का कटाव रोकती हैं।',
              kn: 'ಬೇವು ನೈಸರ್ಗಿಕ ಕೀಟನಾಶಕವಾಗಿದ್ದು, ಮರದ ಬೇರುಗಳು ಮಣ್ಣಿನ ಸವೆತವನ್ನು ತಡೆಯುತ್ತವೆ.',
            },
            evidenceLabel: {
              en: 'Clue: Native trees prevent soil erosion AND support pollinator biodiversity.',
              hi: 'सुराग: देसी पेड़ मिट्टी का कटाव रोकते हैं और जैव-विविधता बढ़ाते हैं।',
              kn: 'ಸುಳಿವು: ದೇಶೀಯ ಮರಗಳು ಮಣ್ಣಿನ ಸವೆತ ತಡೆದು ಜೀವವೈವಿಧ್ಯ ರಕ್ಷಿಸುತ್ತವೆ.',
            },
          },
        ],
        targetLabKind: 'learning_house',
        targetLabId: 'biology_house',
        targetLabLabel: { en: 'Biology Learning House', hi: 'जीव विज्ञान कक्ष', kn: 'ಜೀವಶಾಸ್ತ್ರ ಕಲಿಕಾ ಮನೆ' },
        ncertCurriculumId: 'NCERT_SCI8_CH12_ECOSYSTEM',
        questionVariants: [
          {
            id: 'q_eco_poll',
            difficulty: 'explorer',
            format: 'mcq',
            concept: 'ecosystems_food_webs',
            prompt: {
              en: 'How does planting diverse flowering hedges and protecting Neem/Mango trees boost fruit yields nearby?',
              hi: 'विविध फूलों की बाड़ और नीम-आम के पेड़ बचाने से फलों की उपज कैसे बढ़ती है?',
              kn: 'ವಿವಿಧ ಹೂವಿನ ಗಿಡಗಳು ಮತ್ತು ಮರಗಳನ್ನು ರಕ್ಷಿಸುವುದರಿಂದ ಹಣ್ಣಿನ ಇಳುವರಿ ಹೇಗೆ ಹೆಚ್ಚಾಗುತ್ತದೆ?',
            },
            options: {
              en: [
                'Flowers attract honeybees & butterflies that pollinate blossoms, while deep tree roots reduce soil erosion.',
                'Trees prevent rain clouds from ever forming.',
                'Bees eat all the tree bark immediately.',
                'Trees remove all oxygen from soil water.',
              ],
              hi: [
                'फूल मधुमक्खियों व तितलियों को आकर्षित कर परागण बढ़ाते हैं और जड़ें मिट्टी बचाती हैं।',
                'पेड़ बारिश होने से रोकते हैं।',
                'मधुमक्खियाँ पेड़ की छाल खा जाती हैं।',
                'पेड़ ऑक्सीजन समाप्त कर देते हैं।',
              ],
              kn: [
                'ಹೂವುಗಳು ಜೇನುನೊಣಗಳನ್ನು ಆಕರ್ಷಿಸಿ ಪರಾಗಸ್ಪರ್ಶ ಹೆಚ್ಚಿಸುತ್ತವೆ ಮತ್ತು ಬೇರುಗಳು ಮಣ್ಣನ್ನು ರಕ್ಷಿಸುತ್ತವೆ.',
                'ಮರಗಳು ಮಳೆಯನ್ನು ತಡೆಯುತ್ತವೆ.',
                'ಜೇನುನೊಣಗಳು ಮರವನ್ನು ತಿನ್ನುತ್ತವೆ.',
                'ಮರಗಳು ಆಮ್ಲಜನಕವನ್ನು ಕಡಿಮೆ ಮಾಡುತ್ತವೆ.',
              ],
            },
            correctIndex: 0,
            hint: {
              en: 'Think about insect pollination + soil-binding taproots.',
              hi: 'कीट परागण और जड़ों द्वारा मिट्टी बांधने की भूमिका सोचें।',
              kn: 'ಕೀಟ ಪರಾಗಸ್ಪರ್ಶ ಮತ್ತು ಬೇರುಗಳ ಮಣ್ಣು ಹಿಡಿಯುವ ಶಕ್ತಿಯನ್ನು ಯೋಚಿಸಿ.',
            },
            explanation: {
              en: 'Healthy rural ecosystems depend on pollinators for fruit set and native tree roots to anchor topsoil (NCERT Class 8 Ch. 12).',
              hi: 'परागणक और देसी वृक्ष ग्रामीण पारिस्थितिकी तंत्र व फसल उत्पादन के आधार हैं।',
              kn: 'ಪರಾಗಸ್ಪರ್ಶಕಗಳು ಮತ್ತು ಮರಗಳು ಗ್ರಾಮದ ಪರಿಸರ ಸಮತೋಲನಕ್ಕೆ ಅತ್ಯಗತ್ಯ.',
            },
          },
        ],
        decisions: [
          {
            id: 'dec_eco_reforest',
            label: {
              en: 'Plant Native Pollinator Hedges & Switch to Dusk Neem Spray',
              hi: 'देसी फूलों की बाड़ लगाएँ व शाम को नीम जैव-अर्क उपयोग करें',
              kn: 'ಹೂವಿನ ಗಿಡಗಳನ್ನು ನೆಟ್ಟು ನೈಸರ್ಗಿಕ ಬೇವಿನ ಸಿಂಪಡಣೆ ಬಳಸಿ',
            },
            scientificReasoning: {
              en: 'Restores bee habitat and protects pollinators that rest in hives after sunset.',
              hi: 'मधुमक्खियों का आवास बचाता है और परागण बढ़ाता है।',
              kn: 'ಜೇನುನೊಣಗಳ ಆವಾಸಸ್ಥಾನವನ್ನು ರಕ್ಷಿಸಿ ಪರಾಗಸ್ಪರ್ಶ ಹೆಚ್ಚಿಸುತ್ತದೆ.',
            },
            outcomeType: 'resolved_optimal',
            outcomeFeedback: {
              en: 'Biodiversity Blooming! Bees returned to blossoms and erosion risk fell noticeably.',
              hi: 'जैव-विविधता खिल उठी! बगीचों में मधुमक्खियाँ लौट आईं।',
              kn: 'ಜೀವವೈವಿಧ್ಯ ಅರಳಿದೆ! ತೋಟದಲ್ಲಿ ಜೇನುನೊಣಗಳು ಮರಳಿವೆ.',
            },
            xpBonus: 40,
          },
        ],
        followupStoryIds: ['story_drying_farm'],
        baseXp: 90,
      },
    ],
  },

  // =========================================================================
  // FAMILY 8: RAILWAY & TRANSPORTATION
  // =========================================================================
  {
    id: 'story_railway_delay',
    family: 'railway_transportation',
    recommendedRoles: ['engineer', 'entrepreneur', 'explorer'],
    minGrade: 6,
    concepts: ['speed_distance_time', 'transport_scheduling'],
    variations: [
      {
        variantId: 'delayed_gaon_express',
        title: {
          en: 'The Delayed Gaon Express Timetable Mystery',
          hi: 'लेट चलती गाँव एक्सप्रेस की समय-सारणी पहेली',
          kn: 'ತಡವಾದ ಗಾಂವ್ ಎಕ್ಸ್‌ಪ್ರೆಸ್ ವೇಳಾಪಟ್ಟಿ ರಹಸ್ಯ',
        },
        subtitle: {
          en: 'Station Master Raj needs help computing arrival time so market milk & crops reach town fresh!',
          hi: 'किसानों का दूध व अनाज समय पर पहुँचाने के लिए स्टेशन मास्टर राज की मदद करें।',
          kn: 'ಹಾಲು ಮತ್ತು ಬೆಳೆಗಳು ಸಮಯಕ್ಕೆ ತಲುಪಲು ಸ್ಟೇಷನ್ ಮಾಸ್ಟರ್ ರಾಜ್‌ಗೆ ಸಹಾಯ ಮಾಡಿ.',
        },
        problemStatement: {
          en: 'Inspect the Railway Platform timetable & Express Train crossing, then solve Speed = Distance ÷ Time in Village Railway Station.',
          hi: 'रेलवे प्लेटफॉर्म की समय-सारणी और एक्सप्रेस ट्रेन की जाँच करें, फिर रेलवे लैब में गति-दूरी हल करें।',
          kn: 'ರೈಲ್ವೆ ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ವೇಳಾಪಟ್ಟಿ ಪರಿಶೀಲಿಸಿ ರೈಲ್ವೆ ಲ್ಯಾಬ್‌ನಲ್ಲಿ ವೇಗ-ದೂರ-ಸಮಯ ಲೆಕ್ಕ ಹಾಕಿ.',
        },
        npcId: 'npc_station_master_raj',
        npcName: { en: 'Station Master Raj', hi: 'स्टेशन मास्टर राज', kn: 'ಸ್ಟೇಷನ್ ಮಾಸ್ಟರ್ ರಾಜ್' },
        npcIntroDialogue: {
          en: 'Gaon Express was slowed on an uphill section 120 km away! Inspect the Platform Timetable & Express crossing, then calculate our adjusted arrival.',
          hi: 'गाँव एक्सप्रेस 120 किमी दूर चढ़ाई पर धीमी हो गई है! प्लेटफॉर्म बोर्ड व ट्रेन जाँचकर नया समय निकालें।',
          kn: 'ಗಾಂವ್ ಎಕ್ಸ್‌ಪ್ರೆಸ್ 120 ಕಿ.ಮೀ ದೂರದಲ್ಲಿ ನಿಧಾನವಾಗಿದೆ! ವೇಳಾಪಟ್ಟಿ ಪರಿಶೀಲಿಸಿ ಹೊಸ ಸಮಯವನ್ನು ಲೆಕ್ಕ ಹಾಕಿ.',
        },
        npcCompletionDialogue: {
          en: 'Right on schedule! Calculating exact arrival helped vendors load fresh produce without spoilage.',
          hi: 'सटीक समय-सारणी! व्यापारियों का ताज़ा माल बिना खराब हुए समय पर शहर पहुँच गया।',
          kn: 'ಸರಿಯಾದ ವೇಳಾಪಟ್ಟಿ! ರೈತರ ತಾಜಾ ಉತ್ಪನ್ನಗಳು ಸಮಯಕ್ಕೆ ತಲುಪಿವೆ.',
        },
        mitraIntro: {
          en: 'Inspect the Railway Station Platform & Express Train clue markers, then run the live Train Motion simulation!',
          hi: 'रेलवे प्लेटफॉर्म व एक्सप्रेस ट्रेन से सुराग एकत्र करें और गति = दूरी ÷ समय हल करें!',
          kn: 'ರೈಲ್ವೆ ನಿಲ್ದಾಣ ಮತ್ತು ಎಕ್ಸ್‌ಪ್ರೆಸ್ ರೈಲಿನ ಬಳಿ ಸುಳಿವುಗಳನ್ನು ಸಂಗ್ರಹಿಸಿ!',
        },
        requiredLocations: ['railway_station'],
        minCluesRequired: 2,
        cluePool: [
          {
            id: 'clue_rail_timetable',
            locationId: 'railway_station',
            locationName: 'Station Signal & Timetable',
            tileX: 50.5,
            tileY: 46.8,
            icon: '🚉',
            title: { en: 'Check Remaining Distance Board', hi: 'शेष दूरी व गति बोर्ड देखें', kn: 'ದೂರ ಮತ್ತು ವೇಗದ ಬೋರ್ಡ್ ನೋಡಿ' },
            observationText: {
              en: 'Remaining track distance is 120 km; revised safe cruising speed is 60 km/h due to rain visibility.',
              hi: 'शेष दूरी 120 किमी है और बारिश में सुरक्षित चाल 60 किमी/घंटा निर्धारित की गई है।',
              kn: 'ಬಾಕಿ ಇರುವ ದೂರ 120 ಕಿ.ಮೀ ಮತ್ತು ಸುರಕ್ಷಿತ ವೇಗ ಗಂಟೆಗೆ 60 ಕಿ.ಮೀ ಆಗಿದೆ.',
            },
            evidenceLabel: {
              en: 'Clue: Distance = 120 km, Speed = 60 km/h.',
              hi: 'सुराग: दूरी = 120 किमी, चाल = 60 किमी/घंटा।',
              kn: 'ಸುಳಿವು: ದೂರ = 120 ಕಿ.ಮೀ, ವೇಗ = 60 ಕಿ.ಮೀ/ಗಂಟೆ.',
            },
          },
          {
            id: 'clue_rail_cargo',
            locationId: 'village_marketplace',
            locationName: 'Station Freight Cart',
            tileX: 45.8,
            tileY: 46.5,
            icon: '🥛',
            title: { en: 'Inspect Village Cargo Schedule', hi: 'गाँव माल-ढुलाई समय देखें', kn: 'ಸರಕು ಸಾಗಣೆ ವೇಳಾಪಟ್ಟಿ ನೋಡಿ' },
            observationText: {
              en: 'Coordinating freight dispatch 30 min prior to train arrival saves fuel & prevents dairy spoilage.',
              hi: 'ट्रेन आने से 30 मिनट पहले माल लोड करने से ईंधन बचता है और दूध खराब नहीं होता।',
              kn: 'ರೈಲು ಬರುವ 30 ನಿಮಿಷ ಮುಂಚಿತವಾಗಿ ಸಿದ್ಧತೆ ಮಾಡುವುದರಿಂದ ಹಾಲು ಕೆಡದಂತೆ ಉಳಿಯುತ್ತದೆ.',
            },
            evidenceLabel: {
              en: 'Clue: Accurate arrival ETA reduces idle diesel cart waiting & spoilage.',
              hi: 'सुराग: सटीक आगमन समय जानने से बर्बादी रुकती है।',
              kn: 'ಸುಳಿವು: ನಿಖರ ಆಗಮನದ ಸಮಯವು ನಷ್ಟವನ್ನು ತಪ್ಪಿಸುತ್ತದೆ.',
            },
          },
        ],
        targetLabKind: 'civic_center',
        targetLabId: 'railway_station',
        targetLabLabel: { en: 'Village Railway Station', hi: 'गाँव रेलवे स्टेशन', kn: 'ಗ್ರಾಮ ರೈಲ್ವೆ ನಿಲ್ದಾಣ' },
        ncertCurriculumId: 'NCERT_SCI7_CH08_TIME_MOTION',
        questionVariants: [
          {
            id: 'q_rail_time',
            difficulty: 'explorer',
            format: 'numeric',
            concept: 'speed_distance_time',
            prompt: {
              en: 'Using Time = Distance ÷ Speed, how many hours (h) will Gaon Express take to cover 120 km at 60 km/h?',
              hi: 'समय = दूरी ÷ चाल सूत्र से, 60 किमी/घंटा की चाल से 120 किमी तय करने में कितने घंटे (h) लगेंगे?',
              kn: 'ಸಮಯ = ದೂರ ÷ ವೇಗ ಸೂತ್ರದಂತೆ, 60 ಕಿ.ಮೀ/ಗಂಟೆ ವೇಗದಲ್ಲಿ 120 ಕಿ.ಮೀ ದೂರ ಕ್ರಮಿಸಲು ಎಷ್ಟು ಗಂಟೆ (h) ಬೇಕು?',
            },
            numericAnswer: 2,
            tolerance: 0.1,
            unit: 'hours',
            hint: {
              en: 'Divide 120 km by 60 km/h.',
              hi: '120 को 60 से भाग दें।',
              kn: '120 ಅನ್ನು 60 ರಿಂದ ಭಾಗಿಸಿ.',
            },
            explanation: {
              en: '120 km ÷ 60 km/h = 2 hours! Knowing exact ETA keeps rural farm logistics running cleanly.',
              hi: '120 ÷ 60 = 2 घंटे! सटीक समय से किसान माल सही समय पर पहुँचा सकते हैं।',
              kn: '120 ÷ 60 = 2 ಗಂಟೆಗಳು! ನಿಖರ ಸಮಯದಿಂದ ಸಾಗಣೆ ಸುಲಭವಾಗುತ್ತದೆ.',
            },
          },
        ],
        decisions: [
          {
            id: 'dec_rail_eta',
            label: {
              en: 'Broadcast 2-Hour Revised ETA & Dispatch Cooled Cargo Cart',
              hi: '2 घंटे का संशोधित समय घोषित करें व सुरक्षित माल वाहन भेजें',
              kn: '2 ಗಂಟೆಗಳ ಪರಿಷ್ಕೃತ ಸಮಯ ಪ್ರಕಟಿಸಿ ಮತ್ತು ಸರಕು ರವಾನಿಸಿ',
            },
            scientificReasoning: {
              en: 'Applies T = D/v accurately and aligns perishables dispatch to eliminate waiting losses.',
              hi: 'T = D/v की सटीक गणना से समय व लागत दोनों की बचत होती है।',
              kn: 'T = D/v ಲೆಕ್ಕಾಚಾರದಿಂದ ಸಮಯ ಮತ್ತು ಸರಕು ಎರಡನ್ನೂ ಉಳಿಸುತ್ತದೆ.',
            },
            outcomeType: 'resolved_optimal',
            outcomeFeedback: {
              en: 'Express On Track! Perishable milk & produce boarded smoothly right on arrival.',
              hi: 'ट्रेन व माल समय पर! सारा दूध व उपज सुरक्षित शहर रवाना हुए।',
              kn: 'ರೈಲು ಸಮಯಕ್ಕೆ ಸರಿಯಾಗಿ ತಲುಪಿದೆ! ಹಾಲು ಮತ್ತು ಬೆಳೆಗಳು ಸುರಕ್ಷಿತವಾಗಿ ರವಾನೆಯಾಗಿವೆ.',
            },
            xpBonus: 40,
          },
        ],
        followupStoryIds: ['story_market_profit'],
        baseXp: 90,
      },
    ],
  },
];
