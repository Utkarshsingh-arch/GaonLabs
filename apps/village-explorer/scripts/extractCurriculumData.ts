import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { NCERT_CURRICULUM_REGISTRY, NcertCurriculumEntry } from '../src/learning/curriculum/ncertRegistry';
import {
  ENTITY_CURRICULUM_MAP,
  QUESTION_CONCEPT_CURRICULUM_MAP,
} from '../src/learning/curriculum/curriculumMapper';
import { QUESTION_BANK, ZONE_DEFINITIONS } from '../src/learning/questionBank';
import {
  CurriculumPack,
  CurriculumPackConcept,
  CurriculumPackSchema,
  EntityBinding,
  ExtractedCurriculumCatalog,
  ExtractedCurriculumCatalogSchema,
  PackQuestion,
  QuestDefinition,
  WorldRule,
} from '../src/learning/curriculum/packSchema';
import { ZoneId } from '../src/learning/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_CURRICULUM_DIR = path.resolve(__dirname, '../public/curriculum');
const PACKS_DIR = path.join(PUBLIC_CURRICULUM_DIR, 'packs');
const REPO_ROOT = path.resolve(__dirname, '../../..');

const CORE_LAB_ZONES = new Set<string>(['house', 'well', 'farm', 'tank', 'solar', 'soil']);

function toCanonicalConceptId(entry: NcertCurriculumEntry): string {
  const subjSlug = entry.subject
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const idSlug = entry.curriculumId
    .toLowerCase()
    .replace(/^(ncert|ext)_/, '')
    .replace(/[^a-z0-9]+/g, '.');
  return entry.mappingStatus === 'interdisciplinary_extension'
    ? `ext.${idSlug}`
    : `ncert.g${entry.grade}.${subjSlug}.ch${String(entry.chapterNumber).padStart(2, '0')}.${idSlug}`;
}

function stableHash(payload: unknown): string {
  return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0, 32);
}

function convertNcertEntryToConcept(entry: NcertCurriculumEntry): CurriculumPackConcept {
  return {
    id: toCanonicalConceptId(entry),
    legacyCurriculumId: entry.curriculumId,
    framework: 'ncert',
    grade: entry.grade,
    subject: entry.subject,
    textbook: entry.textbook,
    chapterNumber: entry.chapterNumber,
    chapterTitle: entry.chapterTitle,
    topic: entry.topic,
    subtopic: entry.subtopic,
    learningObjective: entry.learningObjective,
    explanation: entry.explanation,
    activityType: entry.activityType,
    application: entry.application,
    source: entry.source,
    mappingStatus: entry.mappingStatus,
    extensionNote: entry.extensionNote,
    prereqs: [],
    version: 1,
  };
}

function buildDefaultWorldRules(): WorldRule[] {
  return [
    {
      id: 'rule.solar.powers-village',
      when: { flag: 'solar.installed', equals: true },
      then: [
        { effect: 'setEntityState', target: 'village_lights', state: 'powered' },
        { effect: 'setEntityState', target: 'pump_01', state: 'running' },
      ],
    },
  ];
}

function buildDefaultQuests(): QuestDefinition[] {
  return [
    {
      id: 'q-solar-village-01',
      giver: 'npc_engineer_vikram',
      concept: 'ncert.g10.science.ch11.sci10.ch11.electricity',
      lab: 'solar',
      title: {
        en: 'Power the Village Grid with Solar',
        hi: 'सौर ऊर्जा से गाँव को रोशन करें',
        kn: 'ಸೌರಶಕ್ತಿಯಿಂದ ಗ್ರಾಮಕ್ಕೆ ವಿದ್ಯುತ್ ನೀಡಿ',
      },
      objective: {
        en: 'Configure the Solar Array Lab to generate at least 300 W so the village lights and 300 W water pump can run.',
        hi: 'सोलर लैब में पैनल को कम से कम 300 W बिजली उत्पादन के लिए सेट करें ताकि गाँव की बत्तियाँ और 300 W पंप चल सकें।',
        kn: 'ಗ್ರಾಮದ ದೀಪಗಳು ಮತ್ತು 300 W ಪಂಪ್ ಚಾಲನೆಯಾಗಲು ಸೋಲಾರ್ ಲ್ಯಾಬ್‌ನಲ್ಲಿ ಕನಿಷ್ಠ 300 W ವಿದ್ಯುತ್ ಉತ್ಪಾದಿಸಿ.',
      },
      goal: {
        evaluator: 'solarOutput',
        target: { minPowerW: 300 },
      },
      onSuccess: [
        { effect: 'setFlag', flag: 'solar.installed', value: true },
        { effect: 'setEntityState', target: 'village_lights', state: 'powered' },
        { effect: 'setEntityState', target: 'pump_01', state: 'running' },
        { effect: 'spawnEvent', event: 'solar.grid.activated' },
      ],
      onFail: [{ effect: 'spawnEvent', event: 'solar.insufficient.power' }],
    },
    {
      id: 'q-farm-water-01',
      giver: 'npc_farmer_gopal',
      concept: 'ncert.g8.mathematics.ch09.math8.ch09.mensuration',
      lab: 'tank',
      title: {
        en: 'Supply 600 Litres Daily for Village Crops',
        hi: 'फसलों के लिए प्रतिदिन 600 लीटर पानी की व्यवस्था करें',
        kn: 'ಬೆಳೆಗಳಿಗೆ ಪ್ರತಿದಿನ 600 ಲೀಟರ್ ನೀರು ಪೂರೈಸಿ',
      },
      objective: {
        en: 'Adjust the Overhead Water Tank height and water depth to deliver sufficient pressure and daily flow for 600 L irrigation.',
        hi: '600 लीटर सिंचाई के लिए टंकी की ऊँचाई और जल स्तर सेट करके आवश्यक दाब प्राप्त करें।',
        kn: '600 ಲೀಟರ್ ನೀರಾವರಿಗೆ ಅಗತ್ಯವಾದ ಒತ್ತಡ ಪಡೆಯಲು ಟ್ಯಾಂಕ್ ಎತ್ತರ ಮತ್ತು ನೀರಿನ ಆಳವನ್ನು ಹೊಂದಿಸಿ.',
      },
      goal: {
        evaluator: 'tankSizing',
        target: { dailyLitres: 600, minPressureKPa: 65 },
      },
      onSuccess: [
        { effect: 'setFlag', flag: 'tank.full', value: true },
        { effect: 'setEntityState', target: 'farm_irrigation', state: 'active' },
        { effect: 'spawnEvent', event: 'tank.irrigation.ready' },
      ],
      onFail: [{ effect: 'spawnEvent', event: 'tank.low.pressure' }],
    },
  ];
}

function buildKtbsClass7KannadaPack(): CurriculumPack {
  const ktbsSciPath = path.join(
    REPO_ROOT,
    'content/curriculum/karnataka-state-board/2026-27/grade-7/science-kannada.json'
  );
  if (!fs.existsSync(ktbsSciPath)) {
    throw new Error(`Missing verified KTBS manifest: ${ktbsSciPath}`);
  }
  const ktbsSci = JSON.parse(fs.readFileSync(ktbsSciPath, 'utf-8')) as {
    manifest: { titleInLanguage: string; sourceUrl: string; publicationYear: number };
    chapters: Array<{ chapterNumber: number; title: string; officialCode: string; sourceUrl: string }>;
  };

  const chapterByNum = new Map(ktbsSci.chapters.map((c) => [c.chapterNumber, c]));
  const ch4 = chapterByNum.get(4)!;
  const ch5 = chapterByNum.get(5)!;
  const ch14 = chapterByNum.get(14)!;
  const ch16 = chapterByNum.get(16)!;

  const concepts: CurriculumPackConcept[] = [
    {
      id: 'ktbs.g7.sci.ch14.electric-current',
      legacyCurriculumId: ch14.officialCode,
      framework: 'ktbs',
      grade: 7,
      subject: 'Science (ವಿಜ್ಞಾನ)',
      textbook: ktbsSci.manifest.titleInLanguage,
      chapterNumber: ch14.chapterNumber,
      chapterTitle: {
        kn: ch14.title,
        en: 'Electric Current and its Effects',
        hi: 'विद्युत धारा और इसके प्रभाव',
      },
      topic: 'ವಿದ್ಯುತ್ ಪ್ರವಾಹ, ಪರಿಣಾಮಗಳು ಮತ್ತು ಗ್ರಾಮೀಣ ಸೌರ ದೀಪಗಳು',
      subtopic: 'ವಿದ್ಯುತ್ ಮಂಡಲಗಳು, ತಾಪನ ಪರಿಣಾಮ ಮತ್ತು ಸೌರಶಕ್ತಿ ಬಳಕೆ',
      learningObjective:
        'ವಿದ್ಯುತ್ ಮಂಡಲದ ಘಟಕಗಳನ್ನು ಗುರುತಿಸಿ, ವಿದ್ಯುತ್ ಪ್ರವಾಹದ ತಾಪನ ಮತ್ತು ಕಾಂತೀಯ ಪರಿಣಾಮಗಳನ್ನು ಗ್ರಾಮೀಣ ಸೌರ ದೀಪಗಳಿಗೆ ಅನ್ವಯಿಸಿ.',
      explanation:
        'KTBS 7ನೇ ತರಗತಿ ವಿಜ್ಞಾನ ಅಧ್ಯಾಯ 14 ("ವಿದ್ಯುತ್ ಪ್ರವಾಹ ಮತ್ತು ಅದರ ಪರಿಣಾಮಗಳು") ವಿದ್ಯುತ್ ಮಂಡಲಗಳು, ಫ್ಯೂಸ್ ಸುರಕ್ಷತೆ ಮತ್ತು ಬಲ್ಬ್/ಪಂಪ್‌ಗಳ ಕಾರ್ಯವನ್ನು ವಿವರಿಸುತ್ತದೆ.',
      activityType: 'Interactive simulation',
      application: 'ಗ್ರಾಮದ ಸೌರ ದೀಪಗಳು ಮತ್ತು ನೀರಿನ ಪಂಪ್‌ಗಳಿಗೆ ವಿದ್ಯುತ್ ಪೂರೈಕೆ',
      source: {
        publisher: 'KTBS',
        edition: `1st Edition (${ktbsSci.manifest.publicationYear}, KCF 2024)`,
        textbookCode: 'KTBS-G7-SCI-KN',
        url: ch14.sourceUrl,
      },
      mappingStatus: 'verified',
      prereqs: [],
      version: 1,
    },
    {
      id: 'ktbs.g7.sci.ch04.heat',
      legacyCurriculumId: ch4.officialCode,
      framework: 'ktbs',
      grade: 7,
      subject: 'Science (ವಿಜ್ಞಾನ)',
      textbook: ktbsSci.manifest.titleInLanguage,
      chapterNumber: ch4.chapterNumber,
      chapterTitle: {
        kn: ch4.title,
        en: 'Heat',
        hi: 'ऊष्मा',
      },
      topic: 'ಉಷ್ಣ ಮತ್ತು ಉಷ್ಣ ವರ್ಗಾವಣೆ (ವಹನ, ಸಂವಹನ, ವಿಕಿರಣ)',
      subtopic: 'ತಾಪಮಾನ ಮಾಪನ ಮತ್ತು ಬಿಳಿ ಸುಣ್ಣದ ಗೋಡೆಗಳಿಂದ ಉಷ್ಣ ಪ್ರತಿಫಲನ',
      learningObjective:
        'ವಹನ, ಸಂವಹನ ಮತ್ತು ವಿಕಿರಣ ವಿಧಾನಗಳನ್ನು ಅರ್ಥಮಾಡಿಕೊಂಡು ಗ್ರಾಮೀಣ ಮನೆಗಳನ್ನು ತಂಪಾಗಿರಿಸುವ ವಿಧಾನಗಳನ್ನು ವಿವರಿಸಿ.',
      explanation:
        'KTBS 7ನೇ ತರಗತಿ ವಿಜ್ಞಾನ ಅಧ್ಯಾಯ 4 ("ಉಷ್ಣ") ಬೇಸಿಗೆಯಲ್ಲಿ ಬಿಳಿ ಬಣ್ಣದ ಮನೆಗಳು ಸೂರ್ಯನ ಶಾಖವನ್ನು ಹೇಗೆ ಪ್ರತಿಫಲಿಸುತ್ತವೆ ಎಂಬುದನ್ನು ವಿವರಿಸುತ್ತದೆ.',
      activityType: 'Practical experiment',
      application: 'ಗ್ರಾಮದ ಮನೆಗಳ ನೈಸರ್ಗಿಕ ತಂಪಾಗಿಸುವಿಕೆ ಮತ್ತು ವಾತಾವರಣ ವೀಕ್ಷಣೆ',
      source: {
        publisher: 'KTBS',
        edition: `1st Edition (${ktbsSci.manifest.publicationYear}, KCF 2024)`,
        textbookCode: 'KTBS-G7-SCI-KN',
        url: ch4.sourceUrl,
      },
      mappingStatus: 'verified',
      prereqs: [],
      version: 1,
    },
    {
      id: 'ktbs.g7.sci.ch05.acids-bases',
      legacyCurriculumId: ch5.officialCode,
      framework: 'ktbs',
      grade: 7,
      subject: 'Science (ವಿಜ್ಞಾನ)',
      textbook: ktbsSci.manifest.titleInLanguage,
      chapterNumber: ch5.chapterNumber,
      chapterTitle: {
        kn: ch5.title,
        en: 'Acids, Bases and Salts',
        hi: 'अम्ल, क्षारक और लवण',
      },
      topic: 'ಆಮ್ಲಗಳು, ಪ್ರತ್ಯಾಮ್ಲಗಳು ಮತ್ತು ಮಣ್ಣಿನ ತಟಸ್ಥೀಕರಣ',
      subtopic: 'ನೈಸರ್ಗಿಕ ಸೂಚಕಗಳು (ಅರಿಶಿನ, ಲಿಟ್ಮಸ್) ಮತ್ತು ಮಣ್ಣಿನ ಚಿಕಿತ್ಸೆ',
      learningObjective:
        'ಮಣ್ಣು ಆಮ್ಲೀಯವಾಗಿದೆಯೇ ಅಥವಾ ಪ್ರತ್ಯಾಮ್ಲೀಯವಾಗಿದೆಯೇ ಎಂದು ಪರೀಕ್ಷಿಸಿ ಸೂಕ್ತ ತಟಸ್ಥೀಕರಣ ಚಿಕಿತ್ಸೆ ನೀಡಿ.',
      explanation:
        'KTBS 7ನೇ ತರಗತಿ ವಿಜ್ಞಾನ ಅಧ್ಯಾಯ 5 ("ಆಮ್ಲಗಳು, ಪ್ರತ್ಯಾಮ್ಲಗಳು ಮತ್ತು ಲವಣಗಳು") ಕೃಷಿ ಮಣ್ಣಿನ ಆಮ್ಲೀಯತೆ ಸರಿಪಡಿಸಲು ಸುಣ್ಣದ ಬಳಕೆಯನ್ನು ವಿವರಿಸುತ್ತದೆ.',
      activityType: 'Practical experiment',
      application: 'ಮಣ್ಣಿನ pH ಪರೀಕ್ಷೆ ಮತ್ತು ಕೃಷಿ ಸುಧಾರಣೆ',
      source: {
        publisher: 'KTBS',
        edition: `1st Edition (${ktbsSci.manifest.publicationYear}, KCF 2024)`,
        textbookCode: 'KTBS-G7-SCI-KN',
        url: ch5.sourceUrl,
      },
      mappingStatus: 'verified',
      prereqs: [],
      version: 1,
    },
    {
      id: 'ktbs.g7.sci.ch16.water-resource',
      legacyCurriculumId: ch16.officialCode,
      framework: 'ktbs',
      grade: 7,
      subject: 'Science (ವಿಜ್ಞಾನ)',
      textbook: ktbsSci.manifest.titleInLanguage,
      chapterNumber: ch16.chapterNumber,
      chapterTitle: {
        kn: ch16.title,
        en: 'Water: A Precious Resource',
        hi: 'जल: एक बहुमूल्य संसाधन',
      },
      topic: 'ನೀರು, ಅಂತರ್ಜಲ ಮಟ್ಟ ಮತ್ತು ಹನಿ ನೀರಾವರಿ',
      subtopic: 'ಅಂತರ್ಜಲ ಮರುಪೂರಣ ಮತ್ತು ನೀರಿನ ಮಿತವ್ಯಯ',
      learningObjective:
        'ಅಂತರ್ಜಲ ಮಟ್ಟವನ್ನು ರಕ್ಷಿಸಲು ಮಳೆನೀರು ಕೊಯ್ಲು ಮತ್ತು ಹನಿ ನೀರಾವರಿ ವಿಧಾನಗಳ ಮಹತ್ವವನ್ನು ವಿವರಿಸಿ.',
      explanation:
        'KTBS 7ನೇ ತರಗತಿ ವಿಜ್ಞಾನ ಅಧ್ಯಾಯ 16 ("ನೀರು: ಒಂದು ಅಮೂಲ್ಯ ಸಂಪನ್ಮೂಲ") ಗ್ರಾಮೀಣ ಬಾವಿಗಳು, ಟ್ಯಾಂಕ್‌ಗಳು ಮತ್ತು ನೀರಿನ ಸಂರಕ್ಷಣೆಯನ್ನು ವಿವರಿಸುತ್ತದೆ.',
      activityType: 'Observation & discovery',
      application: 'ಸಮುದಾಯ ಬಾವಿ, ಮೇಲ್ಮಟ್ಟದ ಟ್ಯಾಂಕ್ ಮತ್ತು ಕೃಷಿ ನೀರಾವರಿ',
      source: {
        publisher: 'KTBS',
        edition: `1st Edition (${ktbsSci.manifest.publicationYear}, KCF 2024)`,
        textbookCode: 'KTBS-G7-SCI-KN',
        url: ch16.sourceUrl,
      },
      mappingStatus: 'verified',
      prereqs: [],
      version: 1,
    },
  ];

  const entityBindings: EntityBinding[] = [
    {
      entity: 'solar',
      entityType: 'core_lab',
      displayName: 'ಸೌರಶಕ್ತಿ ಪ್ರಯೋಗಾಲಯ (Solar Energy Lab)',
      framework: 'ktbs',
      grade: 7,
      lab: 'solar',
      concepts: ['ktbs.g7.sci.ch14.electric-current'],
      lockedUntil: [],
    },
    {
      entity: 'physics_house',
      entityType: 'learning_house',
      displayName: 'ಭೌತಶಾಸ್ತ್ರ ಕಲಿಕಾ ಮನೆ (Physics House)',
      framework: 'ktbs',
      grade: 7,
      concepts: ['ktbs.g7.sci.ch14.electric-current', 'ktbs.g7.sci.ch04.heat'],
      lockedUntil: [],
    },
    {
      entity: 'house',
      entityType: 'core_lab',
      displayName: 'ಗ್ರಾಮೀಣ ಮನೆ ಪ್ರಯೋಗಾಲಯ (Village House Lab)',
      framework: 'ktbs',
      grade: 7,
      lab: 'house',
      concepts: ['ktbs.g7.sci.ch04.heat'],
      lockedUntil: [],
    },
    {
      entity: 'soil',
      entityType: 'core_lab',
      displayName: 'ಮಣ್ಣಿನ ರಸಾಯನಶಾಸ್ತ್ರ ಪ್ರಯೋಗಾಲಯ (Soil Lab)',
      framework: 'ktbs',
      grade: 7,
      lab: 'soil',
      concepts: ['ktbs.g7.sci.ch05.acids-bases'],
      lockedUntil: [],
    },
    {
      entity: 'chemistry_house',
      entityType: 'learning_house',
      displayName: 'ರಸಾಯನಶಾಸ್ತ್ರ ಕಲಿಕಾ ಮನೆ (Chemistry House)',
      framework: 'ktbs',
      grade: 7,
      concepts: ['ktbs.g7.sci.ch05.acids-bases'],
      lockedUntil: [],
    },
    {
      entity: 'well',
      entityType: 'core_lab',
      displayName: 'ಸಮುದಾಯ ಬಾವಿ ಪ್ರಯೋಗಾಲಯ (Community Well Lab)',
      framework: 'ktbs',
      grade: 7,
      lab: 'well',
      concepts: ['ktbs.g7.sci.ch16.water-resource'],
      lockedUntil: [],
    },
    {
      entity: 'tank',
      entityType: 'core_lab',
      displayName: 'ಮೇಲ್ಮಟ್ಟದ ನೀರಿನ ಟ್ಯಾಂಕ್ (Overhead Water Tank Lab)',
      framework: 'ktbs',
      grade: 7,
      lab: 'tank',
      concepts: ['ktbs.g7.sci.ch16.water-resource'],
      lockedUntil: [],
    },
    {
      entity: 'farm',
      entityType: 'core_lab',
      displayName: 'ಕೃಷಿ ಫಾರ್ಮ್ ಪ್ರಯೋಗಾಲಯ (Farm Lab)',
      framework: 'ktbs',
      grade: 7,
      lab: 'farm',
      concepts: ['ktbs.g7.sci.ch16.water-resource'],
      lockedUntil: [],
    },
  ];

  // Reuse relevant Kannada-translated Grade 7 questions from verified bank, re-tagged with KTBS conceptIds
  const conceptMapForZone: Record<ZoneId, string> = {
    solar: 'ktbs.g7.sci.ch14.electric-current',
    house: 'ktbs.g7.sci.ch04.heat',
    soil: 'ktbs.g7.sci.ch05.acids-bases',
    well: 'ktbs.g7.sci.ch16.water-resource',
    tank: 'ktbs.g7.sci.ch16.water-resource',
    farm: 'ktbs.g7.sci.ch16.water-resource',
  };

  const questions: PackQuestion[] = QUESTION_BANK.filter(
    (q) => q.grade === 7 || q.zone === 'solar'
  )
    .slice(0, 12)
    .map((q) => ({
      ...q,
      conceptId: conceptMapForZone[q.zone],
      curriculumId:
        concepts.find((c) => c.id === conceptMapForZone[q.zone])?.legacyCurriculumId ?? q.curriculumId,
    }));

  const quests = buildDefaultQuests().map((quest) => ({
    ...quest,
    concept:
      quest.lab === 'solar'
        ? 'ktbs.g7.sci.ch14.electric-current'
        : 'ktbs.g7.sci.ch16.water-resource',
  }));

  const base = {
    packId: 'ktbs-7-kn',
    framework: 'ktbs' as const,
    grade: 7,
    language: 'kn' as const,
    version: 1,
    generatedAt: '2026-12-01T00:00:00.000Z',
    concepts,
    entityBindings,
    questions,
    quests,
    worldRules: buildDefaultWorldRules(),
  };

  const pack: CurriculumPack = {
    ...base,
    contentHash: stableHash({
      packId: base.packId,
      version: base.version,
      concepts: base.concepts,
      entityBindings: base.entityBindings,
      questions: base.questions,
      quests: base.quests,
      worldRules: base.worldRules,
    }),
  };

  return CurriculumPackSchema.parse(pack);
}

function main() {
  fs.mkdirSync(PACKS_DIR, { recursive: true });

  // 1. Convert all 66 NCERT_CURRICULUM_REGISTRY entries
  const registryEntries = Object.values(NCERT_CURRICULUM_REGISTRY);
  const concepts = registryEntries.map(convertNcertEntryToConcept);
  const legacyToConceptId = new Map<string, string>();
  concepts.forEach((c) => {
    if (c.legacyCurriculumId) {
      legacyToConceptId.set(c.legacyCurriculumId, c.id);
    }
  });

  // 2. Convert all 55 ENTITY_CURRICULUM_MAP bindings
  const entityBindings: EntityBinding[] = Object.values(ENTITY_CURRICULUM_MAP).map((b) => {
    const resolvedConcepts = b.curriculumIds.map((cid) => {
      const mapped = legacyToConceptId.get(cid);
      if (!mapped) throw new Error(`Entity '${b.entityKey}' references unknown curriculumId '${cid}'`);
      return mapped;
    });
    return {
      entity: b.entityKey,
      entityType: b.entityType,
      displayName: b.displayName,
      framework: 'ncert',
      lab: CORE_LAB_ZONES.has(b.entityKey) ? (b.entityKey as ZoneId) : undefined,
      concepts: resolvedConcepts,
      lockedUntil: [],
    };
  });

  // 3. Extract all 42 QUESTION_BANK questions preserving every field verbatim
  const questions: PackQuestion[] = QUESTION_BANK.map((q) => {
    const legacyCid = QUESTION_CONCEPT_CURRICULUM_MAP[q.concept];
    if (!legacyCid) {
      throw new Error(`Question '${q.id}' concept '${q.concept}' missing from QUESTION_CONCEPT_CURRICULUM_MAP`);
    }
    const conceptId = legacyToConceptId.get(legacyCid);
    if (!conceptId) {
      throw new Error(`Question '${q.id}' legacy curriculumId '${legacyCid}' missing from registry`);
    }
    return {
      ...q,
      conceptId,
      curriculumId: q.curriculumId ?? legacyCid,
    };
  });

  const catalogBase = {
    version: 1,
    concepts,
    entityBindings,
    questions,
    zones: ZONE_DEFINITIONS,
  };
  const catalog: ExtractedCurriculumCatalog = ExtractedCurriculumCatalogSchema.parse({
    ...catalogBase,
    contentHash: stableHash(catalogBase),
  });

  fs.writeFileSync(
    path.join(PUBLIC_CURRICULUM_DIR, 'extracted-curriculum.json'),
    JSON.stringify(catalog, null, 2) + '\n'
  );

  // 4. Build NCERT Class 8 English pack (and Class 7 / 6 aliases)
  for (const grade of [6, 7, 8] as const) {
    for (const language of ['en', 'hi', 'kn'] as const) {
      if (grade !== 8 && language !== 'en') continue;
      const packBase = {
        packId: `ncert-${grade}-${language}`,
        framework: 'ncert' as const,
        grade,
        language,
        version: 1,
        generatedAt: '2026-12-01T00:00:00.000Z',
        concepts,
        entityBindings: entityBindings.map((eb) => ({ ...eb, grade })),
        questions,
        quests: buildDefaultQuests(),
        worldRules: buildDefaultWorldRules(),
      };
      const pack = CurriculumPackSchema.parse({
        ...packBase,
        contentHash: stableHash({
          packId: packBase.packId,
          version: packBase.version,
          concepts: packBase.concepts,
          entityBindings: packBase.entityBindings,
          questions: packBase.questions,
          quests: packBase.quests,
          worldRules: packBase.worldRules,
        }),
      });
      fs.writeFileSync(
        path.join(PACKS_DIR, `ncert-${grade}-${language}.json`),
        JSON.stringify(pack, null, 2) + '\n'
      );
    }
  }

  // 5. Build verified KTBS Class 7 Kannada pack
  const ktbsPack = buildKtbsClass7KannadaPack();
  fs.writeFileSync(
    path.join(PACKS_DIR, 'ktbs-7-kn.json'),
    JSON.stringify(ktbsPack, null, 2) + '\n'
  );

  console.log(`✅ Extracted ${concepts.length} concepts, ${entityBindings.length} entity bindings, ${questions.length} questions.`);
  console.log(`📦 Wrote packs to ${PACKS_DIR}: ncert-8-en.json, ncert-7-en.json, ncert-6-en.json, ktbs-7-kn.json`);
}

main();
