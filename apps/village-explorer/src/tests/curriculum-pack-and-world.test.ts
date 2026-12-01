import fs from 'fs';
import path from 'path';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  CurriculumPackSchema,
  ExtractedCurriculumCatalogSchema,
} from '../learning/curriculum/packSchema';
import {
  clearPackCacheForTesting,
  packLoader,
  saveCachedPack,
} from '../learning/curriculum/packLoader';
import { WorldBinder } from '../learning/curriculum/worldBinder';
import { SessionEngine } from '../learning/sessionEngine';
import { gradeLocalQuestion } from '../learning/localGrader';
import {
  EVALUATOR_REGISTRY,
  evaluateSolarOutput,
  worldStateEngine,
} from '../learning/worldStateEngine';
import { eventBus } from '../game/eventBus';

const CURRICULUM_DIR = path.resolve(__dirname, '../../public/curriculum');
const PACKS_DIR = path.join(CURRICULUM_DIR, 'packs');

describe('Phase 2 & 3 — Data-Driven Curriculum Packs & Reactive World State', () => {
  beforeEach(async () => {
    await clearPackCacheForTesting();
    await worldStateEngine.resetForTesting();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('validates extracted-curriculum.json preserves all 66 concepts, 52 bindings, and 42 questions', () => {
    const raw = JSON.parse(
      fs.readFileSync(path.join(CURRICULUM_DIR, 'extracted-curriculum.json'), 'utf-8')
    );
    const parsed = ExtractedCurriculumCatalogSchema.parse(raw);
    expect(parsed.concepts.length).toBe(66);
    expect(parsed.entityBindings.length).toBe(52);
    expect(parsed.questions.length).toBe(42);

    const conceptIds = new Set(parsed.concepts.map((c) => c.id));
    for (const q of parsed.questions) {
      expect(conceptIds.has(q.conceptId)).toBe(true);
    }
    for (const b of parsed.entityBindings) {
      b.concepts.forEach((cid) => expect(conceptIds.has(cid)).toBe(true));
    }
  });

  it('loads and validates NCERT Class 8 English and KTBS Class 7 Kannada packs', () => {
    const ncertPack = CurriculumPackSchema.parse(
      JSON.parse(fs.readFileSync(path.join(PACKS_DIR, 'ncert-8-en.json'), 'utf-8'))
    );
    const ktbsPack = CurriculumPackSchema.parse(
      JSON.parse(fs.readFileSync(path.join(PACKS_DIR, 'ktbs-7-kn.json'), 'utf-8'))
    );

    expect(ncertPack.framework).toBe('ncert');
    expect(ncertPack.grade).toBe(8);
    expect(ncertPack.questions.length).toBe(42);

    expect(ktbsPack.framework).toBe('ktbs');
    expect(ktbsPack.grade).toBe(7);
    expect(ktbsPack.language).toBe('kn');
    expect(ktbsPack.concepts.length).toBeGreaterThanOrEqual(3);
  });

  it('switches the same building (solar) dynamically between NCERT Class 8 EN and KTBS Class 7 KN via WorldBinder', async () => {
    const ncertPack = CurriculumPackSchema.parse(
      JSON.parse(fs.readFileSync(path.join(PACKS_DIR, 'ncert-8-en.json'), 'utf-8'))
    );
    const ktbsPack = CurriculumPackSchema.parse(
      JSON.parse(fs.readFileSync(path.join(PACKS_DIR, 'ktbs-7-kn.json'), 'utf-8'))
    );

    const ncertBinder = new WorldBinder(ncertPack);
    const ktbsBinder = new WorldBinder(ktbsPack);

    const ncertSolar = ncertBinder.bindEntity('solar', 8);
    const ktbsSolar = ktbsBinder.bindEntity('solar', 7);

    expect(ncertSolar.status).toBe('ACTIVE');
    expect(ncertSolar.primaryConcept?.framework).toBe('ncert');
    expect(ncertSolar.primaryConcept?.textbook).toContain('Curiosity');

    expect(ktbsSolar.status).toBe('ACTIVE');
    expect(ktbsSolar.primaryConcept?.framework).toBe('ktbs');
    expect(ktbsSolar.primaryConcept?.chapterNumber).toBe(14);
    expect(
      typeof ktbsSolar.primaryConcept?.chapterTitle === 'object'
        ? ktbsSolar.primaryConcept?.chapterTitle.kn
        : ktbsSolar.primaryConcept?.chapterTitle
    ).toBe('ವಿದ್ಯುತ್ ಪ್ರವಾಹ ಮತ್ತು ಅದರ ಪರಿಣಾಮಗಳು');

    // Unmapped entities in KTBS pack are explicitly flagged OUT_OF_SYLLABUS
    const ktbsUnmapped = ktbsBinder.bindEntity('cottage_1', 7);
    expect(ktbsUnmapped.status).toBe('OUT_OF_SYLLABUS');

    // SessionEngine respects active pack questions
    const ktbsQuestions = await SessionEngine.getQuestionsForZone('solar', 7, ktbsBinder);
    expect(ktbsQuestions.length).toBeGreaterThan(0);
    const firstQ = ktbsQuestions[0];
    if (firstQ.type === 'mcq' && firstQ.correctIndex !== undefined) {
      const evalRes = gradeLocalQuestion(firstQ, firstQ.correctIndex, 'kn');
      expect(evalRes.correct).toBe(true);
    }
  });

  it('caches valid packs, rejects invalid packs without overwriting cache, and falls back offline', async () => {
    const ktbsPack = CurriculumPackSchema.parse(
      JSON.parse(fs.readFileSync(path.join(PACKS_DIR, 'ktbs-7-kn.json'), 'utf-8'))
    );
    await saveCachedPack(ktbsPack);

    // 1. Server returns invalid malformed JSON -> rejected, valid cache preserved
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ packId: 'broken', framework: 'unknown' }),
      }))
    );

    const invalidAttempt = await packLoader.loadCurriculumPack({
      framework: 'ktbs',
      grade: 7,
      language: 'kn',
    });
    expect(invalidAttempt.rejectedInvalidDownload).toBe(true);
    expect(invalidAttempt.source).toBe('dexie-cache');
    expect(invalidAttempt.pack.contentHash).toBe(ktbsPack.contentHash);

    // 2. Network offline -> loads cached pack seamlessly
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('Network offline');
      })
    );
    const offlineAttempt = await packLoader.loadCurriculumPack({
      framework: 'ktbs',
      grade: 7,
      language: 'kn',
    });
    expect(offlineAttempt.source).toBe('dexie-cache');
    expect(offlineAttempt.pack.packId).toBe('ktbs-7-kn');
  });

  it('triggers Solar -> Village Lights & Water Pump reaction deterministically, persists state, and prevents duplicate effects', async () => {
    const entityEvents: Array<{ target: string; state: string }> = [];
    const onEntityChanged = (p: { target: string; state: string }) => entityEvents.push(p);
    eventBus.on('world:entity-state-changed', onEntityChanged);

    // 1. Insufficient solar power (< 300 W) should NOT activate lights or pump
    const failOutcome = await worldStateEngine.applySolarOutcome({
      timeHour: 7,
      cleanlinessPercent: 50,
    });
    expect(failOutcome.evaluation.passed).toBe(false);
    expect(failOutcome.state.flags['solar.installed']).toBe(false);
    expect(failOutcome.state.entityStates.village_lights).toBe('unlit');
    expect(failOutcome.state.entityStates.pump_01).toBe('idle');

    // 2. Sufficient solar power (>= 300 W) installs solar & activates lights + pump
    const passOutcome = await worldStateEngine.applySolarOutcome({
      timeHour: 12,
      cleanlinessPercent: 90,
    });
    expect(passOutcome.evaluation.passed).toBe(true);
    expect(passOutcome.newlyInstalled).toBe(true);
    expect(passOutcome.state.power).toBe(450);
    expect(passOutcome.state.water).toBe(70);
    expect(passOutcome.state.flags['solar.installed']).toBe(true);
    expect(passOutcome.state.entityStates.village_lights).toBe('powered');
    expect(passOutcome.state.entityStates.pump_01).toBe('running');
    expect(entityEvents).toEqual(
      expect.arrayContaining([
        { target: 'village_lights', state: 'powered' },
        { target: 'pump_01', state: 'running' },
      ])
    );

    // 3. Repeated completion does NOT duplicate water/state effects
    const repeatOutcome = await worldStateEngine.applySolarOutcome({
      timeHour: 12,
      cleanlinessPercent: 90,
    });
    expect(repeatOutcome.newlyInstalled).toBe(false);
    expect(repeatOutcome.state.water).toBe(70);

    // 4. Reload persistence check
    const reloaded = await worldStateEngine.getState();
    expect(reloaded.flags['solar.installed']).toBe(true);
    expect(reloaded.entityStates.village_lights).toBe('powered');
    expect(reloaded.entityStates.pump_01).toBe('running');

    eventBus.off('world:entity-state-changed', onEntityChanged);
  });

  it('evaluates registered quest evaluators cleanly and persists quest progress', async () => {
    const solarEval = evaluateSolarOutput({ timeHour: 12, cleanlinessPercent: 80 }, 300);
    expect(solarEval.powerW).toBe(400);
    expect(EVALUATOR_REGISTRY.solarOutput({ powerW: solarEval.powerW }, { minPowerW: 300 })).toBe(true);
    expect(EVALUATOR_REGISTRY.tankSizing({ standHeightM: 6, waterDepthM: 3 }, { dailyLitres: 600, minPressureKPa: 65 })).toBe(true);

    const questRec = await worldStateEngine.recordQuestResult('q-solar-village-01', true);
    expect(questRec.status).toBe('completed');
    const fetched = await worldStateEngine.getQuestProgress('q-solar-village-01');
    expect(fetched?.status).toBe('completed');
  });
});
